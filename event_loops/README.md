# Experiment 01 — Synchronous Execution and Timer Scheduling (exp.js)

## Objective

To understand how Node.js handles synchronous JavaScript execution, asynchronous timer scheduling, and event-driven callbacks using the EventEmitter module.

##  `exp.js`

## Running the Experiment

Using the locally compiled Node.js binary:

```bash
./out/Release/node node_exp/event_loops/exp.js
```

## Observed Output

```text
Main Script Completed
200000
101.874 ms
```

## Execution Flow

```text
Main JavaScript Thread
        |
        v
Register Event Listener
        |
        v
Schedule Timer (100 ms)
        |
        v
Print "Main Script Completed"
        |
        v
Execute 100,000 Iterations
        |
        v
Print 200000
        |
        v
Top-Level Execution Finishes
        |
        v
Event Loop Processes Eligible Timer
        |
        v
Execute Timer Callback
        |
        v
Emit Custom "exit" Event
        |
        v
Execute Event Listener
        |
        v
Print 101.874 ms
```

## Observations

### 1. Non-blocking Timer Scheduling

The `setTimeout()` function schedules a callback without blocking subsequent JavaScript execution.

The synchronous loop continues executing immediately after the timer is registered.

### 2. Synchronous Execution

The loop executes entirely on the main JavaScript thread.

Even if the timer becomes eligible during synchronous execution, its callback cannot interrupt the currently executing JavaScript code.

### 3. Timer Threshold

The timer was configured with a delay of 100 milliseconds.

The measured elapsed time was 101.874 milliseconds.

| Metric | Value |
|---|---:|
| Configured delay | 100 ms |
| Observed elapsed time | 101.874 ms |
| Difference | 1.874 ms |
| Loop iterations | 100,000 |
| Final counter | 200,000 |

The configured timer delay represents a minimum scheduling threshold rather than a guaranteed execution time.

The measured elapsed time includes event listener registration, timer scheduling, synchronous execution, and callback dispatch.

### 4. EventEmitter Execution

Although the timer callback is asynchronous, the `EventEmitter.emit()` method invokes registered listeners synchronously.

When the timer callback executes:

```javascript
process.emit('exit');
```

The registered event listener executes immediately within that callback.

Note: `process` in this experiment is a custom EventEmitter instance that shadows the global Node.js process object. The custom `exit` event does not terminate the actual Node.js process.

## Key Learnings

- Synchronous JavaScript executes before pending asynchronous callbacks can run.
- Timer scheduling does not block the main JavaScript thread.
- Timer delays are scheduling thresholds, not exact execution guarantees.
- CPU-intensive synchronous operations can delay asynchronous callbacks.
- EventEmitter listeners execute synchronously when an event is emitted.

## Practical Implications

CPU-intensive operations on the main thread can increase response latency in Node.js backend applications.

Even when asynchronous operations are scheduled correctly, blocking the main thread prevents their callbacks from executing on time.

## Conclusion

This experiment demonstrates the relationship between synchronous JavaScript execution, asynchronous timer scheduling, and synchronous event dispatch.

The event loop processes the timer callback only after the current JavaScript execution has completed and the timer has become eligible.

# Experiment 02 — Timer and Immediate Callback Ordering (timer_immdediate.js)

## Objective

To investigate the execution order of `setTimeout()` and `setImmediate()` when both are scheduled from the top-level JavaScript execution context.

## Implementation

## Observed Output

```text
Main
Main
Main
Main
Main
Main
Main
Main
Main
Main
Timeout
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
SetImmediate
Timeout
Timeout
Timeout
Timeout
Timeout
Timeout
Timeout
Timeout
Timeout
```

## Execution Summary

| Callback | Execution context | Count |
|---|---|---:|
| `console.log("Main")` | Synchronous execution | 10 |
| `setTimeout()` | Timers processing | 10 |
| `setImmediate()` | Check phase | 10 |

The observed execution sequence was:

```text
Main × 10
    |
    v
Timeout × 1
    |
    v
SetImmediate × 10
    |
    v
Timeout × 9
```

## Understanding the Execution Order

### 1. Synchronous Execution

All ten `Main` statements execute before any asynchronous callback.

The main script registers ten timer callbacks and ten immediate callbacks during synchronous execution.

### 2. Timer Scheduling

```javascript
setTimeout(callback, 0);
```

In Node.js, a timer delay of zero is normalized to one millisecond.

The timer callback becomes eligible for execution after its scheduling threshold has been reached.

It does not execute immediately.

### 3. Immediate Scheduling

```javascript
setImmediate(callback);
```

Immediate callbacks are scheduled for execution during the check phase of the event loop.

They do not require a timer delay to expire.

### 4. Non-deterministic Ordering at the Top Level

When `setTimeout()` and `setImmediate()` are scheduled from the top-level execution context, their relative execution order is not guaranteed.

The ordering depends on:

- Timer eligibility
- Time spent executing the main script
- Event loop initialization
- Event loop phase progression
- Runtime scheduling conditions

In this experiment, one timer callback executed before the immediate callbacks, while the remaining nine timer callbacks executed afterward.

This is consistent with one timer becoming eligible during an earlier timer-processing opportunity.

The exact reason for this particular ordering would require additional runtime instrumentation.

## Execution Model

```text
Main Script
     |
     +---------------------+
     |                     |
     v                     v
Schedule Timers       Schedule Immediates
     |                     |
     v                     v
Timer Eligibility     Immediate Queue
     |                     |
     v                     v
Timers Processing      Check Phase
     |                     |
     +----------+----------+
                |
                v
      Main JavaScript Thread
```

Although timers and immediates are scheduled through different mechanisms, their JavaScript callbacks execute on the same event loop thread.

They do not execute in parallel or compete independently for CPU execution.

## Key Learnings

- `setTimeout(callback, 0)` does not mean immediate execution.
- `setImmediate()` callbacks execute during the check phase.
- Top-level timer and immediate callback ordering is not guaranteed.
- Asynchronous scheduling does not necessarily imply parallel execution.
- Event loop phase progression determines when eligible callbacks execute.

## Practical Implications

Backend applications should not depend on a specific execution order between top-level `setTimeout()` and `setImmediate()` callbacks.

When execution order is important, explicit control-flow mechanisms should be used.

## Conclusion

This experiment demonstrates that `setTimeout()` and `setImmediate()` use different scheduling mechanisms within the Node.js runtime.

Their relative execution order at the top level depends on event loop progression and timer eligibility rather than the order in which they appear in the source code.

# Experiment 03 — I/O Callbacks and libuv Event Loop Internals (fs.js)

## Objective

To investigate the execution order of `setTimeout()` and `setImmediate()` when scheduled inside an asynchronous I/O callback and understand the behavior by inspecting the libuv source code.




## Observed Output

The terminal output displayed callbacks grouped in the following order:

```text
File Log
File Log
...
setImmediate
setImmediate
...
Timeout
Timeout
...
```

Unlike the previous top-level experiment, the immediate callbacks executed before the corresponding timer callbacks.

## Understanding Asynchronous File I/O

Node.js uses libuv to handle asynchronous file system operations.

File system operations such as `fs.readFile()` generally use the libuv thread pool to perform underlying blocking file system operations without blocking the main JavaScript thread.

Once the operation completes, its completion is communicated back to the event loop.

The JavaScript callback executes on the main JavaScript thread.

```text
Main JavaScript Thread
         |
         v
     fs.readFile()
         |
         v
    Node.js Bindings
         |
         v
        libuv
         |
         v
   libuv Thread Pool
         |
         v
 File System Operation
         |
         v
 Completion Notification
         |
         v
      Event Loop
         |
         v
 Execute JavaScript Callback
```

## Event Loop Phase Ordering

When `setTimeout()` and `setImmediate()` are scheduled inside an I/O callback, the event loop proceeds toward the check phase.

The check phase processes immediate callbacks before the subsequent timer processing.

```text
I/O Callback
     |
     v
Schedule Timer
     |
     v
Schedule Immediate
     |
     v
Print "File Log"
     |
     v
I/O Callback Returns
     |
     v
Check Phase
     |
     v
Print "setImmediate"
     |
     v
Timers Processing
     |
     v
Print "Timeout"
```

This explains why the immediate callback executes before the corresponding timer callback.

## Inspecting the libuv Source Code

The event loop implementation for Unix-based operating systems can be inspected in the Node.js source repository.

### Source File

```text
deps/uv/src/unix/core.c
```

### Function

```c
int uv_run(uv_loop_t* loop, uv_run_mode mode);
```

This function controls the execution of the libuv event loop.

## Simplified Event Loop Implementation

The following is a simplified representation of the relevant operations inside the event loop.

```c
uv__io_poll(loop, timeout);

// Additional pending callback processing

uv__run_check(loop);

uv__run_closing_handles(loop);

uv__update_time(loop);

uv__run_timers(loop);
```

### Internal Functions

| Function | Responsibility |
|---|---|
| `uv__io_poll()` | Polls for I/O events and processes associated native callbacks. |
| `uv__run_check()` | Executes registered check handles, which Node.js uses for immediate callback processing. |
| `uv__run_closing_handles()` | Processes closing handles and associated callbacks. |
| `uv__update_time()` | Updates the event loop's cached monotonic time. |
| `uv__run_timers()` | Processes eligible timer handles. |

## Initial Timer Processing

Modern libuv also performs an initial timer-processing operation before entering the main event loop.

The relevant logic is:

```c
if (mode == UV_RUN_DEFAULT &&
    r != 0 &&
    loop->stop_flag == 0) {

    uv__update_time(loop);
    uv__run_timers(loop);
}
```

This initial timer processing is retained for backward compatibility.

It occurs only when the event loop is invoked using `UV_RUN_DEFAULT` and the other conditions are satisfied.

## Event Loop Execution Modes

| Mode | Behavior |
|---|---|
| `UV_RUN_DEFAULT` | Runs until there are no active referenced handles or requests, or the loop is stopped. |
| `UV_RUN_ONCE` | Performs one event loop iteration and may block while polling for I/O. |
| `UV_RUN_NOWAIT` | Performs one event loop iteration without blocking while polling for I/O. |

The initial timer-processing block does not execute for `UV_RUN_ONCE` or `UV_RUN_NOWAIT`.

## Simplified libuv Execution Flow

```text
             uv_run()
                 |
                 v
       Check Execution Mode
                 |
                 v
    Initial Timer Processing
       (UV_RUN_DEFAULT)
                 |
                 v
    +-------------------------+
    |      Main Loop          |
    |                         |
    |   Pending Callbacks     |
    |           |             |
    |           v             |
    |   Idle / Prepare        |
    |           |             |
    |           v             |
    |   I/O Polling           |
    |           |             |
    |           v             |
    |   Pending Processing    |
    |           |             |
    |           v             |
    |   Check Handles         |
    |           |             |
    |           v             |
    |   Closing Handles       |
    |           |             |
    |           v             |
    |   Update Time           |
    |           |             |
    |           v             |
    |   Run Timers            |
    |                         |
    +-------------------------+
                 |
                 v
       Continue or Exit
```

This is a simplified representation. Additional conditions, timeout calculations, callback limits, and bookkeeping are present in the actual implementation.

## Why Timer Processing Occurs After Polling

Starting with libuv 1.45.0, timer processing within the main loop occurs after polling rather than both before and after polling as in earlier versions.

This change affects the interaction between timers and immediate callbacks.

The initial timer-processing operation outside the loop is retained for compatibility with previous behavior.

The source code explains the ordering observed in this experiment:

```c
uv__io_poll(loop, timeout);

uv__run_check(loop);

// ...

uv__run_timers(loop);
```

The check phase occurs before the subsequent timer processing.

## Comparison with Experiment 02

| Scheduling context | Relative execution order |
|---|---|
| Top-level JavaScript | Not guaranteed |
| Inside an I/O callback | Immediate before corresponding timer |

The scheduling context is an important factor in determining callback execution order.

However, the grouping of all file callbacks, all immediate callbacks, and all timer callbacks is not guaranteed across every execution.

Different file operations may complete during different event loop iterations.

## Experiment Limitations

The original experiment does not check the error argument returned by `fs.readFile()`.

Additionally, the relative file path is resolved from the current working directory, not necessarily from the directory containing the script.

For reliable file I/O testing, the file path and error handling should be verified.

A more reliable implementation would use:

```javascript
fs.readFile(__filename, (err) => {
    if (err) {
        console.error(err);
        return;
    }

    setTimeout(() => {
        console.log("Timeout");
    }, 0);

    setImmediate(() => {
        console.log("setImmediate");
    });

    console.log("File Log");
});
```

## Key Learnings

- Asynchronous file system operations generally use the libuv thread pool.
- JavaScript I/O callbacks execute on the main JavaScript thread.
- `setImmediate()` is associated with the check phase.
- Timer callbacks execute when their scheduling thresholds are satisfied.
- Scheduling callbacks inside an I/O callback provides a predictable relative ordering between immediates and timers.
- libuv controls native event loop progression.
- The `uv_run()` implementation explains the observed callback ordering.
- Initial timer processing is retained for backward compatibility.

## Conclusion

This experiment connects high-level Node.js asynchronous APIs with their underlying libuv implementation.

By inspecting the `uv_run()` function, we can understand why immediate callbacks execute before corresponding timer callbacks when scheduled inside an I/O callback.

The experiment demonstrates that asynchronous callback ordering is governed by runtime scheduling mechanisms and event loop phases rather than JavaScript source-code ordering alone.
