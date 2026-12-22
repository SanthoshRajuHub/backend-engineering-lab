# Request and Response Lifecycle — Node.js

## Objective

The purpose of this experiment is to understand the complete lifecycle of an HTTP request, measure the time spent at each stage, identify performance bottlenecks and observe how CPU-bound and I/O-bound operations affect concurrent requests.

I implemented an instrumented REST API using the native Node.js HTTP module without relying on external frameworks.

## Request Lifecycle

```text
Incoming HTTP Request
         |
         v
    Create Trace
         |
         v
    Authentication
         |
         v
       Routing
         |
         v
      Validation
         |
         v
      Controller
         |
         v
       Service
         |
         v
      Database
         |
         v
  Response Serialization
         |
         v
    HTTP Response
         |
         v
    Log Request Trace
```

## 1. `instrumentation.js` — Request Instrumentation

Instrumentation is the process of adding measurement and monitoring mechanisms to an application to understand its runtime behavior.

I implemented two reusable functions:

- `createTrace()` — Generates a unique request ID using `randomUUID()` and initializes the request trace.
- `measure()` — Measures the execution duration of an operation using `performance.now()`.

Each stage records its name, starting time, execution duration and completion status.

I used a `finally` block to record the execution duration even when an operation fails.

This helps identify which stage contributes most to the overall request latency.

## 2. `middleware.js` — Authentication and Validation

I implemented authentication and request validation middleware.

Authentication includes a simulated asynchronous delay of 1000 ms.

If authentication fails, the server returns `401 Unauthorized`. If the ticket ID is invalid, the server returns `400 Bad Request`.

When a stage fails, the remaining unnecessary operations are skipped and an error response is returned.

This is called **short-circuiting the request lifecycle**.

```text
Incoming Request
       |
 Authentication
       |
       +-- Failed --> 401 Unauthorized
       |
       v
   Validation
       |
       +-- Failed --> 400 Bad Request
       |
       v
 Controller -> Service -> Database
```

Short-circuiting avoids unnecessary database operations and business logic execution when a request is already invalid.

## 3. `controller.js` — Controller Layer

The controller coordinates the incoming request with the service layer and prepares the response data.

I instrumented the service operation inside the controller to measure its contribution to the controller's total execution time.

## 4. `service.cjs` — Service Layer

The service layer contains application-specific business logic and communicates with the database layer.

In this implementation, it retrieves a ticket from the database and throws a `404 Not Found` error if the ticket does not exist.

Separating the controller, service and database layers makes the application easier to maintain, test and instrument.

## 5. `database.cjs` — Simulated Database Operations

I used an in-memory Map to store tickets and simulated database latency using two different approaches.

### Asynchronous I/O Simulation

```javascript
await sleep(delay);
```

This simulates waiting for an external database operation without blocking the JavaScript main thread.

### CPU-Blocking Simulation

```javascript
function blockCPU(ms) {
    const start = performance.now();

    while (performance.now() - start < ms) {
        // Intentionally block the main thread.
    }
}
```

This intentionally occupies the main thread and prevents other JavaScript callbacks from executing until the operation completes.

The delay is configurable using the `DB_DELAY` environment variable.

### Experiment 1 — Database Latency

I increased the simulated database delay and measured its impact on controller execution time and total request latency.

All measurements are in milliseconds.

| DB Delay | DB Measured | Controller | Total Latency | DB Contribution |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 10.044 | 10.110 | 1014.501 | 0.99% |
| 100 | 100.072 | 100.168 | 1105.191 | 9.05% |
| 500 | 500.075 | 500.164 | 1505.220 | 33.22% |
| 1000 | 1000.081 | 1000.185 | 2003.962 | 49.91% |

### Observations

As the database delay increased, the controller execution time and total request latency also increased.

The request lifecycle already contains approximately 1000 ms of authentication delay.

The database contribution increased from 0.99% to 49.91% of the total request latency.

This helped me understand how instrumentation can identify the actual source of latency instead of assuming that the controller itself is slow.

## 6. `server.cjs` — Request Lifecycle and Trace Logging

The server coordinates the complete request lifecycle using the native `node:http` module.

For every incoming request, it creates a trace, executes the required stages and returns a JSON response.

The request ID is also included in the response through the `X-Request-ID` header.

I used the `finish` and `close` events to distinguish between completed and prematurely terminated responses.

The `finish` event indicates that the response has been handed over to the underlying system for transmission. It does not guarantee that the client has received the entire response.

### Inclusive and Exclusive Execution Time

**Inclusive time:** Time spent in a function, including its nested operations.

**Exclusive time:** Time attributed to the function itself, excluding nested operations.

Since the controller calls the service and the service calls the database, their execution durations are nested.

```text
Controller (Inclusive Time)
    |
    +-- Controller's own operations
    |
    +-- Service (Inclusive Time)
            |
            +-- Service's own operations
            |
            +-- Database Operation
```

A controller taking 1000 ms does not necessarily mean that the controller's own logic takes 1000 ms. Most of that time could be spent waiting for the database.

### Calculating Exclusive Time

```javascript
const controller = trace.stages.find(
    stage => stage.name === "controller"
);

const service = trace.stages.find(
    stage => stage.name === "service"
);

const database = trace.stages.find(
    stage => stage.name === "database"
);

const controllerExclusive =
    (controller?.durationMs ?? 0) -
    (service?.durationMs ?? 0);

const serviceExclusive =
    (service?.durationMs ?? 0) -
    (database?.durationMs ?? 0);

console.log({
    requestId: trace.requestId,
    controllerExclusiveMs: controllerExclusive.toFixed(2),
    serviceExclusiveMs: serviceExclusive.toFixed(2)
});
```

### Observed Output

```text
{
  requestId: '1563abdc-f604-401f-9be0-b0c9e5f4e4ee',
  controllerExclusiveMs: '0.02',
  serviceExclusiveMs: '0.01'
}
```

The recorded controller-exclusive time was approximately 0.03 ms.

The service-exclusive time was reported as 0.00 ms.

This illustrates how little time the application layers may spend outside their nested operations.

However, exclusive elapsed time is not necessarily CPU execution time. It can also include asynchronous scheduling overhead.

The subtraction approach works for this implementation because the measured operations are sequentially nested. Overlapping asynchronous operations require more careful calculation.

Inclusive durations should not be added together when calculating total request latency because nested operations would be counted multiple times.

## 7. `benchmark.cjs` — Concurrency Benchmark

I implemented a benchmark using `fetch()` and `Promise.all()` to send multiple concurrent requests to the server.

The benchmark performs a warm-up request before measuring the batch.

It records individual request latency, total batch completion time, average latency and requests per second.

### Experiment 2 — CPU-Bound vs I/O-Bound Latency

**CPU-bound latency** occurs when an operation spends most of its time performing computations on the CPU.

**I/O-bound latency** occurs when an operation spends most of its time waiting for external resources such as databases, files or network responses.

Asynchronous I/O allows Node.js to process other requests while waiting for an operation to complete.

CPU-intensive synchronous operations block the JavaScript main thread, preventing other requests from making progress.

### Observed Results

| Concurrent Requests | Async I/O (ms) | CPU Blocking (ms) | Async Speedup |
| ---: | ---: | ---: | ---: |
| 1 | 2008.36 | 2004.76 | 1.00x |
| 5 | 2011.34 | 6011.62 | 2.99x |
| 10 | 2018.71 | 11015.30 | 5.46x |
| 50 | 2034.95 | 51050.70 | 25.09x |

### Observations

For a single request, both implementations took approximately two seconds.

However, when concurrency increased, the asynchronous implementation continued completing the entire batch in approximately two seconds.

The CPU-blocking implementation took approximately 51 seconds to complete 50 concurrent requests.

In the asynchronous implementation, authentication and simulated database waiting periods can overlap across requests.

In the CPU-blocking implementation, database computations execute sequentially on the main JavaScript thread.

This demonstrates that asynchronous programming does not necessarily reduce the latency of an individual operation, but it can significantly improve concurrency and throughput for I/O-bound workloads.

Real database performance also depends on connection pools, query execution time and database capacity. This experiment isolates the behavior using simulated delays.

## 8. Measuring Client-Side Request Latency

I used `curl` to measure the request lifecycle from the client's perspective.

```bash
curl -s -o /dev/null \
  -H "Authorization: Bearer secret-token" \
  -w "\nDNS: %{time_namelookup}s\nTCP connected: %{time_connect}s\nTTFB: %{time_starttransfer}s\nTotal: %{time_total}s\n" \
  http://127.0.0.1:8080/tickets/123
```

### Understanding curl Timing Metrics

| Metric | Description |
| --- | --- |
| `time_namelookup` | Time until DNS resolution completes |
| `time_connect` | Time until the TCP connection is established |
| `time_starttransfer` | Time until the first response byte arrives (TTFB) |
| `time_total` | Time until the complete transfer finishes |

These measurements are cumulative from the beginning of the request, rather than independent stage durations.

### Observed Output

```text
DNS: 0.000124s
TCP connected: 0.000924s
TTFB: 2.003568s
Total: 2.003638s
```

### Observations

Most of the request latency occurred before the first response byte arrived.

The difference between TTFB and total transfer time was approximately 0.07 ms.

Since the server was running locally and the response was small, network connection and response transfer overhead were minimal.

The majority of the latency came from server-side processing and simulated delays.

Because the request used a direct IP address, no external DNS lookup was required.


## Conclusion

Through these experiments, I understood how a request travels through different application layers and how instrumentation helps identify performance bottlenecks.

I also observed that measuring only the total request duration is insufficient to understand where the latency originates.

The concurrency experiment demonstrated why avoiding main-thread blocking is essential for building scalable Node.js backend applications.