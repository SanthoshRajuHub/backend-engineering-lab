# Node.js Memory Management and Garbage Collection

## Objective

The purpose of these experiments is to understand how Node.js manages memory, how V8 reclaims unused memory, how buffers are allocated outside the JavaScript heap, and how retaining unnecessary references can cause memory leaks in backend applications.

## What is Garbage Collection?

Garbage collection is the automatic reclamation of memory occupied by objects that are no longer reachable.

## What exactly is a Memory Leak?

A memory leak occurs when your application continues retaining memory that it no longer needs.

## 1. `memory.cjs` — Memory Monitoring

This file contains a reusable utility function that uses `process.memoryUsage()` to monitor the memory consumption of a Node.js process.

| Property | Description |
|---|---|
| `rss` | Total resident memory occupied by the process. |
| `heapTotal` | Total memory allocated to the V8 heap. |
| `heapUsed` | Memory currently used within the V8 heap. |
| `external` | Memory associated with native objects bound to JavaScript objects. |
| `arrayBuffers` | Memory allocated for ArrayBuffers, including Node.js Buffers. |

The `arrayBuffers` value is also included in `external`, so these values should not be added together.

This utility is reused across the remaining experiments to observe memory allocation, garbage collection and memory growth.

## 2. `buffer.cjs` — Buffer Memory Allocation

In this experiment, I allocated nine buffers of 5 MB each and stored them inside an array to understand how buffer allocation affects process memory.

### Run

```bash
./out/Release/node node_exp/memory/buffer.cjs
```

### Observed Results

| Memory | Before Allocation | After Allocation |
|---|---:|---:|
| RSS | 50.94 MB | 98.42 MB |
| Heap Total | 5.14 MB | 5.39 MB |
| Heap Used | 3.92 MB | 4.30 MB |
| External | 1.71 MB | 46.84 MB |
| Array Buffers | 0.13 MB | 45.13 MB |

### What I Learned

Although I allocated 45 MB of buffers, the JavaScript heap usage increased by only 0.38 MB.

The `arrayBuffers` memory increased by exactly 45 MB.

This demonstrates that the underlying buffer data is allocated outside the V8 JavaScript heap, while the JavaScript Buffer objects themselves are managed by V8.

Monitoring only `heapUsed` is therefore insufficient when working with buffers, streams and binary data.

## 3. `gc.cjs` — Garbage Collection

In this experiment, I created an object containing an array of five million elements and monitored memory consumption before and after allocation.

I then removed the reference to the object:

```javascript
user = null;
```

Finally, I explicitly requested garbage collection:

```javascript
global.gc();
```

### Run

```bash
./out/Release/node --expose-gc node_exp/memory/gc.cjs
```

### Observed Results

| Stage | Heap Used | RSS |
|---|---:|---:|
| Initial | 3.92 MB | 51.89 MB |
| After Allocation | 42.43 MB | 91.45 MB |
| After Dereference | 42.91 MB | 91.47 MB |
| Final Measurement | 42.92 MB | 91.48 MB |

### What I Learned

Removing a reference does not immediately release the memory occupied by an object. It makes the object eligible for garbage collection, provided no other reachable references exist.

In the recorded output, heap usage did not decrease after the final measurement. Therefore, successful memory reclamation was not demonstrated in this run.

The experiment should be repeated with the `--expose-gc` flag to verify the effect of explicitly triggering garbage collection.

Even after garbage collection, RSS and heapTotal may remain high because V8 can retain allocated memory for future use.

## 4. `leak.cjs` — Retained References and Memory Leaks

In this experiment, I created an array called `retained` and continuously inserted objects containing large arrays.

```javascript
retained.push({
    id: iteration,
    data: new Array(500_000).fill(iteration)
});
```

A new object is inserted every 500 milliseconds.

Even when garbage collection is requested, the previously allocated objects remain reachable through the `retained` array.

### Run

```bash
./out/Release/node --expose-gc node_exp/memory/leak.cjs
```

### Observed Results

| Iteration | Heap Used | RSS |
|---:|---:|---:|
| 1 | 7.74 MB | 55.88 MB |
| 2 | 11.75 MB | 61.69 MB |
| 3 | 15.62 MB | 65.81 MB |
| 4 | 19.44 MB | 69.66 MB |
| 5 | 23.24 MB | 73.53 MB |

Heap usage continuously increases by approximately 3.8 MB per iteration.

### Preventing Unnecessary Memory Retention

Instead of continuously pushing new objects into the array, I experimented with replacing the existing object.

```javascript
retained[0] = {
    id: iteration,
    data: new Array(500_000).fill(iteration)
};
```

In this case, the previous object loses its reference from the array and becomes eligible for garbage collection if no other references exist.

### What I Learned

Garbage collection cannot reclaim objects that are still reachable, even when the application no longer needs them.

Continuously retaining objects causes memory consumption to grow.

Replacing or removing unnecessary references allows the garbage collector to reclaim unused memory.

## 5. `server.cjs` — Memory Leaks in Backend Applications

To understand how memory leaks occur in real backend applications, I created a simple HTTP server that stores information about every incoming request.

Each request creates an object containing:

- Request URL
- Request timestamp
- An array of one million elements

Every object is stored inside a global array.

```javascript
requestedHistory.push(
    new RequestedRecord(req.url)
);
```

### Run

```bash
./out/Release/node node_exp/memory/server.cjs
```

Send multiple requests to the server:

```bash
for i in {1..20}; do
    curl http://localhost:3000
done
```

### What I Learned

Every incoming request increases the memory occupied by the application because the request records are continuously retained.

Even after the HTTP response is completed, the allocated objects remain reachable through the `requestedHistory` array.

The garbage collector cannot reclaim these objects because the application still holds their references.

In a long-running backend application, this pattern can eventually lead to excessive memory consumption, increased garbage collection overhead and out-of-memory errors.

Possible solutions include limiting the history size, removing unnecessary records, using bounded caches or storing persistent request history in an external storage system.

## Conclusion

Through these experiments, I understood that memory management in Node.js involves more than just the V8 heap.

Garbage collection automatically reclaims unreachable objects, but it cannot determine whether a reachable object is still useful to the application.
