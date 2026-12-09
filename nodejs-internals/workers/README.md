# Node.js Worker Threads — Custom Worker Pool

## Objective

To understand how Node.js Worker Threads can offload CPU-intensive JavaScript operations from the main thread, allowing the event loop to remain responsive and handle other incoming requests.

This experiment implements a custom worker pool using the `worker_threads` module.

## Project Structure

```text
workers/
├── main.js
├── worker.js
└── README.md
```

## Features

- Reusable worker threads
- Configurable worker pool size
- FIFO task queue
- Dynamic task assignment
- Promise-based task execution
- Worker replacement on error
- Event listener cleanup
- Worker termination after task completion

## Architecture

```text
         Main JavaScript Thread
                   |
                   v
            Task Submission
                   |
                   v
          Custom Worker Pool
                   |
         +---------+---------+
         |                   |
         v                   v
   Available Worker     Task Queue
         |                   |
         v                   |
    Execute Task             |
         |                   |
         v                   |
    Return Result            |
         |                   |
         +---- Pick Next ----+
                   |
                   v
          Resolve Promise
```

## Implementation

## Running the Experiment

```bash
./out/Release/node node_exp/workers/main.js
```

## Observed Output

```text
Task 2 result 4
Task 3 result 6
Task 4 result 8
Task 1 result 2
All workers terminated
```

## Observations

- Four tasks were submitted to a pool containing two workers.
- Additional tasks were queued when both workers were busy.
- Workers were reused instead of creating a new thread for every task.
- Task completion order differed from submission order.
- All tasks settled before worker termination.

## Worker Threads vs libuv Thread Pool

| Feature | Worker Threads | libuv Thread Pool |
|---|---|---|
| Primary purpose | Parallel JavaScript execution | Native asynchronous operations |
| Task management | Application-controlled | Runtime-controlled |
| Communication | Message passing | Completion callbacks |
| V8 isolate | Separate isolate per worker | No dedicated JavaScript isolate per worker |
| Common use cases | CPU-intensive JavaScript | File I/O, cryptography, compression |

## Conclusion

This experiment demonstrates how a reusable worker pool can distribute JavaScript computations across multiple threads without executing those computations on the main event loop thread.

Worker pools help reduce repeated worker creation overhead, manage concurrent workloads, and maintain main-thread responsiveness during CPU-intensive operations.
