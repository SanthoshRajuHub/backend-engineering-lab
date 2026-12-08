# libuv Thread Pool — Performance Benchmark

## Objective

The objective of this experiment is to understand how the libuv thread pool handles asynchronous CPU-intensive operations and how changing the thread pool size affects task completion latency.

Using `crypto.pbkdf2()`, eight computationally intensive tasks are submitted asynchronously while varying `UV_THREADPOOL_SIZE` from 1 to 8.


## Implementating — `benchmark.js`



## Running the Experiment

Execute the benchmark using different thread pool configurations.

```bash
UV_THREADPOOL_SIZE=1 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=2 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=3 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=4 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=5 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=6 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=7 ./out/Release/node node_exp/thread_pool/benchmark.js

UV_THREADPOOL_SIZE=8 ./out/Release/node node_exp/thread_pool/benchmark.js
```

## Benchmark Results

| Task | 1 Thread | 2 Threads | 3 Threads | 4 Threads | 5 Threads | 6 Threads | 7 Threads | 8 Threads |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Task 0 | 158.06 | 168.31 | 172.38 | 165.63 | 178.11 | 188.66 | 178.65 | 170.37 |
| Task 1 | 318.90 | 158.22 | 162.19 | 161.19 | 171.73 | 180.19 | 174.70 | 189.85 |
| Task 2 | 476.02 | 313.94 | 172.19 | 164.90 | 186.35 | 180.24 | 178.52 | 166.47 |
| Task 3 | 637.81 | 320.41 | 322.34 | 164.94 | 168.28 | 176.01 | 179.79 | 164.89 |
| Task 4 | 796.80 | 475.05 | 325.56 | 326.54 | 162.87 | 180.04 | 198.19 | 165.02 |
| Task 5 | 957.01 | 481.91 | 325.93 | 322.58 | 324.57 | 182.94 | 179.02 | 160.30 |
| Task 6 | 1117.65 | 633.72 | 483.49 | 323.76 | 330.52 | 337.69 | 166.49 | 164.96 |
| Task 7 | 1276.53 | 642.17 | 490.36 | 347.06 | 333.59 | 337.52 | 332.71 | 164.91 |

## Overall Performance Comparison

The maximum reported task latency is used as an approximation of workload completion time.

| Thread Pool Size | Maximum Task Latency | Idealized Execution Waves | Speedup |
|---:|---:|---:|---:|
| 1 | 1276.53 ms | 8 | 1.00x |
| 2 | 642.17 ms | 4 | 1.99x |
| 3 | 490.36 ms | 3 | 2.60x |
| 4 | 347.06 ms | 2 | 3.68x |
| 5 | 333.59 ms | 2 | 3.83x |
| 6 | 337.69 ms | 2 | 3.78x |
| 7 | 332.71 ms | 2 | 3.84x |
| 8 | 189.85 ms | 1 | 6.72x |

## Internal Execution Flow

```text
Main JavaScript Thread
          |
          v
    crypto.pbkdf2()
          |
          v
    Node.js Native Bindings
          |
          v
      libuv Work Queue
          |
          v
    +---------------------+
    |     Thread Pool     |
    |                     |
    | Worker 1 -> Task 0  |
    | Worker 2 -> Task 1  |
    | Worker 3 -> Task 2  |
    | Worker 4 -> Task 3  |
    +---------------------+
          |
          v
    Native Computation
          |
          v
    Completion Notification
          |
          v
       Event Loop
          |
          v
    JavaScript Callback
```

The computational work executes on native worker threads, while the JavaScript completion callbacks execute on the main JavaScript thread.

## Observations

### 1. Single Worker Thread

With `UV_THREADPOOL_SIZE=1`, tasks execute sequentially on a single worker.

```text
Worker 1:

T0 -> T1 -> T2 -> T3 -> T4 -> T5 -> T6 -> T7
```

Each task takes approximately 160 milliseconds of additional elapsed time.

The final task reports a latency of 1276.53 milliseconds because it must wait for the preceding tasks to complete.

### 2. Two Worker Threads

With `UV_THREADPOOL_SIZE=2`, two tasks can execute concurrently.

```text
Worker 1: T0 -> T2 -> T4 -> T6
Worker 2: T1 -> T3 -> T5 -> T7
```

This is an illustrative assignment rather than a measured mapping of tasks to worker threads.

The maximum task latency decreases to 642.17 milliseconds, approximately half the single-thread configuration.

### 3. Four Worker Threads

With `UV_THREADPOOL_SIZE=4`, four tasks can initially execute concurrently while the remaining four wait for available workers.

Observed output:

```text
Task 1: 161.19 ms
Task 2: 164.90 ms
Task 3: 164.94 ms
Task 0: 165.63 ms

Task 5: 322.58 ms
Task 6: 323.76 ms
Task 4: 326.54 ms
Task 7: 347.06 ms
```

The first four tasks complete at approximately 160–166 milliseconds.

The remaining tasks complete at approximately 322–347 milliseconds.

This demonstrates thread pool saturation and task queuing.

### 4. Non-deterministic Completion Order

Although tasks are submitted sequentially from Task 0 to Task 7, they do not necessarily complete in that order.

For example, with four worker threads:

```text
Submission order:

0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7

Observed completion order:

1 -> 2 -> 3 -> 0 -> 5 -> 6 -> 4 -> 7
```

Native worker threads are scheduled by the operating system.

Differences in scheduling, CPU availability, execution duration and callback dispatch can affect completion order.

Submission order does not guarantee completion order.

### 5. Thread Pool Saturation

When the number of submitted tasks exceeds the number of available worker threads, additional tasks must wait in the work queue.

For eight tasks and four worker threads:

```text
Initially executing: 4
Initially waiting:   4
```

When a worker completes its current task, it can retrieve another task from the queue.

Workers do not wait for all other workers to finish before accepting additional work.

### 6. Diminishing Returns

Increasing the thread pool size from four to seven produces relatively small improvements in this experiment.

| Threads | Maximum Task Latency |
|---:|---:|
| 4 | 347.06 ms |
| 5 | 333.59 ms |
| 6 | 337.69 ms |
| 7 | 332.71 ms |

All four configurations require some tasks to wait for workers.

Increasing the thread pool size does not necessarily produce proportional performance improvements.

CPU availability, scheduling overhead and resource contention can influence performance.

### 7. Eight Worker Threads

With `UV_THREADPOOL_SIZE=8`, all eight tasks can be assigned to workers without waiting for a previous task to finish.

```text
Worker 1 -> Task 0
Worker 2 -> Task 1
Worker 3 -> Task 2
Worker 4 -> Task 3
Worker 5 -> Task 4
Worker 6 -> Task 5
Worker 7 -> Task 6
Worker 8 -> Task 7
```

All tasks report completion times between 160.30 and 189.85 milliseconds.

Compared with the single-thread configuration:

- Maximum task latency decreased from 1276.53 ms to 189.85 ms.
- Observed speedup: approximately 6.72x.
- Latency reduction: approximately 85.13%.

Eight available workers do not necessarily imply eight physical CPU cores or simultaneous execution on eight cores.

## Theoretical Performance Model

For a workload containing equally expensive tasks, an idealized completion-time model is:

```text
Execution waves = ceil(Number of tasks / Thread pool size)

Estimated completion time =
    Execution waves × Individual task duration
```

For eight tasks, assuming approximately 160 milliseconds per task:

| Threads | Execution Waves | Estimated Time | Observed Time |
|---:|---:|---:|---:|
| 1 | 8 | 1280 ms | 1276.53 ms |
| 2 | 4 | 640 ms | 642.17 ms |
| 3 | 3 | 480 ms | 490.36 ms |
| 4 | 2 | 320 ms | 347.06 ms |
| 5 | 2 | 320 ms | 333.59 ms |
| 6 | 2 | 320 ms | 337.69 ms |
| 7 | 2 | 320 ms | 332.71 ms |
| 8 | 1 | 160 ms | 189.85 ms |

This model approximates the observed behavior but does not account for resource contention, scheduling overhead or differences in task duration.

## Understanding Task Latency

The benchmark measures elapsed time between task submission and execution of its JavaScript completion callback.

```text
Observed task latency =
    Queue waiting time
    + Native computation time
    + Completion and callback dispatch overhead
```

Therefore, the reported latency should not be interpreted as the isolated computation time of PBKDF2.

## Practical Implications for Backend Applications

The libuv thread pool is shared by several Node.js APIs, including:

- Asynchronous file system operations
- `crypto.pbkdf2()`
- `crypto.scrypt()`
- `dns.lookup()`
- Asynchronous compression operations

A large number of expensive cryptographic operations can saturate the thread pool and increase the latency of unrelated operations that depend on the same pool.

For example, an authentication service performing many concurrent password verification operations may delay asynchronous file system requests.

Increasing the thread pool size may reduce queue waiting time, but excessive worker counts can introduce CPU contention and additional resource consumption.

Thread pool size should be selected through workload-specific benchmarking rather than assuming that more threads always produce better performance.

## Benchmark Limitations

- Measurements represent individual task latency rather than precisely measured total workload duration.
- Only eight tasks were submitted per configuration.
- Results represent individual benchmark runs rather than statistical averages.
- CPU utilization and worker-to-core assignments were not measured.
- The benchmark does not check the error argument of the PBKDF2 callback.
- Hardware characteristics, Node.js version and system load may affect results.
- Fixed password and salt values are used for benchmarking only, not as a production password storage implementation.

## Conclusion

This experiment demonstrates how Node.js achieves parallel native computation through the libuv thread pool while maintaining JavaScript execution on the main event loop thread.

Increasing the thread pool size reduced queue waiting time and improved workload completion latency.

The eight-thread configuration achieved approximately a 6.72x speedup compared with the single-thread configuration for this specific workload.

The experiment also demonstrates that task completion order is non-deterministic and that increasing the number of worker threads does not guarantee linear performance improvements.


# libuv Thread Pool Saturation and Starvation (starvation.js)

## Objective

The objective of this experiment is to understand how CPU-intensive asynchronous operations can saturate the libuv thread pool and increase the latency of unrelated asynchronous operations without directly blocking the main JavaScript thread.

The experiment also investigates the difference between thread pool saturation and event loop blocking.

## Running the Experiment

### Configuration 1 — Four Worker Threads

```bash
UV_THREADPOOL_SIZE=4 ./out/Release/node node_exp/thread_pool/starvation.js
```

### Configuration 2 — Five Worker Threads

```bash
UV_THREADPOOL_SIZE=5 ./out/Release/node node_exp/thread_pool/starvation.js
```

## Observed Results

### Four Worker Threads

```text
Main completed 1.32 ms
Timer completed 11.47 ms
Crypto 2 completed 345.99 ms
File reading completed 348.35 ms
Crypto 1 completed 364.97 ms
Crypto 3 completed 373.79 ms
Crypto 0 completed 380.15 ms
```

### Five Worker Threads

```text
Main completed 1.41 ms
File reading completed 7.64 ms
Timer completed 12.29 ms
Crypto 0 completed 348.21 ms
Crypto 2 completed 355.50 ms
Crypto 3 completed 365.59 ms
Crypto 1 completed 390.78 ms
```

## Performance Comparison

| Operation | 4 Threads | 5 Threads |
|---|---:|---:|
| Main script | 1.32 ms | 1.41 ms |
| Timer | 11.47 ms | 12.29 ms |
| File callback | 348.35 ms | 7.64 ms |
| Crypto 0 | 380.15 ms | 348.21 ms |
| Crypto 1 | 364.97 ms | 390.78 ms |
| Crypto 2 | 345.99 ms | 355.50 ms |
| Crypto 3 | 373.79 ms | 365.59 ms |
| Last completion | 380.15 ms | 390.78 ms |

## Shared Thread Pool Architecture

Node.js uses the libuv thread pool for several asynchronous operations, including cryptographic computations and many file system operations.

These operations share the same worker pool rather than having independent pools for each API.

```text
            Main JavaScript Thread
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
       PBKDF2      readFile    setTimeout
          |           |           |
          v           v           |
      Native Bindings             |
          |           |           |
          +-----+-----+           |
                |                 |
                v                 |
        libuv Work Queue          |
                |                 |
                v                 |
          Thread Pool             |
                |                 |
                v                 |
      Completion Notification     |
                |                 |
                +--------+--------+
                         |
                         v
                     Event Loop
                         |
                         v
                JavaScript Callbacks
```

Timer scheduling does not require a thread pool worker.

## Experiment 1 — Thread Pool Saturation

With `UV_THREADPOOL_SIZE=4`, the four cryptographic operations can occupy all available worker threads.

```text
Worker 1 -> Crypto 0
Worker 2 -> Crypto 1
Worker 3 -> Crypto 2
Worker 4 -> Crypto 3

Pending Work Queue:
    File system operation
```

The file system operation must wait until a worker becomes available.

The first cryptographic completion was observed at:

```text
Crypto 2 completed 345.99 ms
```

Shortly afterward:

```text
File reading completed 348.35 ms
```

The difference between these completion timestamps is approximately 2.36 milliseconds.

This behavior is consistent with the file system operation waiting for an available worker.

However, the exact queue waiting time and worker assignment were not directly measured.

## Experiment 2 — Additional Worker Availability

With `UV_THREADPOOL_SIZE=5`, an additional worker is available for file system work.

```text
Worker 1 -> Crypto 0
Worker 2 -> Crypto 1
Worker 3 -> Crypto 2
Worker 4 -> Crypto 3
Worker 5 -> File system work
```

The file callback executes at 7.64 milliseconds, before any cryptographic task completes.

This demonstrates that additional worker availability can substantially reduce queue waiting time for unrelated operations.

The worker assignments above are conceptual representations.

## File Callback Latency Improvement

```text
Speedup = 348.35 / 7.64
        = 45.60x
```

```text
Latency reduction =
    ((348.35 - 7.64) / 348.35) × 100

    = 97.81%
```

Increasing the thread pool size from four to five resulted in approximately:

- 45.60x improvement in observed file callback latency.
- 97.81% reduction in observed file callback latency.

The improvement is primarily consistent with reduced thread pool queue waiting time rather than an improvement in the underlying file system's processing speed.

## Timer Independence

The timer was configured with a delay of 10 milliseconds.

| Thread Pool Size | Timer Completion |
|---:|---:|
| 4 | 11.47 ms |
| 5 | 12.29 ms |

Despite the thread pool being saturated in the four-thread configuration, the timer callback executed close to its configured delay.

This is because `setTimeout()` does not depend on the libuv thread pool for callback scheduling.

The main JavaScript thread and event loop remain available while native worker threads perform cryptographic computations.

## Thread Pool Saturation vs Event Loop Blocking

| Characteristic | Thread Pool Saturation | Event Loop Blocking |
|---|---|---|
| Primary affected resource | Native worker threads | Main JavaScript thread |
| Main thread responsiveness | Can remain responsive | Reduced |
| Timer callbacks | Can continue executing | Delayed |
| File system operations | May wait for workers | Callback execution delayed |
| Cryptographic operations | May wait for workers | Callback execution delayed |
| Example | Multiple asynchronous PBKDF2 calls | Long synchronous JavaScript loop |

Thread pool saturation delays operations that require native worker threads.

Event loop blocking prevents the main JavaScript thread from processing callbacks regardless of whether their underlying operations have completed.

## Latency vs Overall Completion Time

An important observation is that increasing the thread pool size did not improve the final completion time of the entire experiment.

| Metric | 4 Threads | 5 Threads |
|---|---:|---:|
| File callback | 348.35 ms | 7.64 ms |
| Last completion | 380.15 ms | 390.78 ms |

Although file callback latency improved significantly, the last completion occurred slightly later with five workers.

This demonstrates that improving the latency of an individual operation does not necessarily improve the overall workload completion time.

## Thread Pool Saturation in Production

Consider a Node.js authentication service handling multiple concurrent password verification requests.

If expensive cryptographic operations occupy all available libuv workers, unrelated file system operations and other thread-pool-dependent requests may experience increased latency.

```text
Concurrent Authentication Requests
                 |
                 v
       Password Verification
                 |
                 v
       libuv Thread Pool Saturation
                 |
                 v
       Increased Queue Waiting Time
                 |
                 v
       Delayed Unrelated Operations
```

This can occur even when the event loop remains responsive.

Potential mitigation strategies include:

- Limiting concurrency for expensive operations.
- Implementing backpressure.
- Applying workload-specific rate limiting.
- Benchmarking appropriate thread pool sizes.
- Isolating computationally expensive workloads.
- Monitoring operation latency and event loop responsiveness.

Increasing the thread pool size is not a universal solution because excessive worker counts can introduce CPU contention and resource overhead.

## Key Learnings

- The libuv thread pool is a shared runtime resource.
- Asynchronous operations can experience queue waiting time.
- CPU-intensive native operations can delay unrelated file system operations.
- Thread pool saturation does not necessarily block the event loop.
- Timers do not require thread pool workers.
- Increasing worker availability can reduce individual operation latency.
- Improved individual latency does not guarantee improved overall workload completion time.
- Thread pool saturation and event loop blocking require different mitigation strategies.

## Experiment Limitations

- Results represent individual benchmark runs.
- CPU utilization and actual worker assignments were not measured.
- The benchmark does not directly measure queue waiting time.
- The file system callback does not check its error argument.
- The relative file path depends on the current working directory.
- The observed file callback does not independently prove that the file was read successfully.
- This experiment demonstrates temporary resource saturation and delayed execution, rather than indefinite task starvation.

For reliable file system testing, use `__filename` or an absolute file path and check the callback error.

## Conclusion

This experiment demonstrates how saturation of the shared libuv thread pool can significantly increase the latency of unrelated asynchronous operations.

Increasing the thread pool size from four to five reduced the observed file callback latency from 348.35 milliseconds to 7.64 milliseconds, an improvement of approximately 45.60x.

Meanwhile, timer callbacks continued executing close to their configured delay in both configurations.

The experiment demonstrates that a responsive event loop does not necessarily imply that all asynchronous subsystems are performing efficiently.

Understanding shared resource contention is essential for designing scalable and predictable Node.js backend applications.


