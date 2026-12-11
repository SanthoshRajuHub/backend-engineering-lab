# Node.js Streams and Buffers

## Objective

The purpose of these experiments is to understand how Node.js handles binary data, buffer allocation, memory sharing, large file transfers, backpressure and stream transformations.

## 1. `buffers.js` — Buffer Allocation Benchmark

In this experiment, I compared the performance of `Buffer.alloc()` and `Buffer.allocUnsafe()` by allocating an 8 KB buffer one million times.

### Observed Results

| Allocation Method | Execution Time |
|---|---:|
| `Buffer.alloc()` | 928.92 ms |
| `Buffer.allocUnsafe()` | 173.28 ms |

`Buffer.allocUnsafe()` was approximately 5.36 times faster in this experiment.

### What I Learned

`Buffer.alloc()` initializes every byte with zero by default, whereas `Buffer.allocUnsafe()` does not guarantee memory initialization.

Avoiding initialization can reduce allocation overhead.

However, `Buffer.allocUnsafe()` may contain previously used memory. It should only be used when every byte is overwritten before the buffer is read, returned or transmitted.

The performance improvement depends on allocation size, workload and runtime conditions.

## 2. `memory_share.js` — Shared Buffer Memory

In this experiment, I created an `ArrayBuffer`, accessed it using a `Uint8Array`, and created a Node.js Buffer from the same underlying memory.

```javascript
const arrayBuffer = new ArrayBuffer(3);
const view = new Uint8Array(arrayBuffer);

view[0] = 65;
view[1] = 66;
view[2] = 67;

const buffer = Buffer.from(arrayBuffer);

buffer[0] = 67;
```

### Expected Output

```text
Uint8Array(3) [67, 66, 67]
CBC
```

### What I Learned

Both the Buffer and Uint8Array share the same underlying memory.

Changing the contents through one view is reflected in the other.

This allows applications to access binary data without unnecessarily copying memory.

However, shared memory should be handled carefully because modifying one view can affect other views accessing the same memory.

## 3. `buffer_memory.js` — Buffer References and Memory Retention

In this experiment, I allocated a 50 MB buffer and created a small view containing only 10 bytes.

```javascript
let large = Buffer.alloc(50 * 1024 * 1024, 1);

let small = large.subarray(0, 10);

large = null;

global.gc();
```

Even after removing the reference to the large buffer, its underlying memory remained reachable through the small view.

I then created an independent copy:

```javascript
small = Buffer.from(small);

global.gc();
```

### Observed Results

| Memory Metric | Small View Retained | Independent Copy |
|---|---:|---:|
| RSS | 104.31 MB | 105.92 MB |
| Heap Total | 4.89 MB | 5.39 MB |
| Heap Used | 3.73 MB | 3.94 MB |
| External | 51.71 MB | 51.84 MB |
| Array Buffers | 50.13 MB | 0.13 MB |
| Small Buffer Length | 10 bytes | 10 bytes |

### What I Learned

A small buffer view can keep a much larger underlying memory allocation alive.

Setting the original buffer to `null` is not sufficient if another reachable view still references its backing memory.

Creating an independent copy using `Buffer.from(small)` allows the original backing memory to become eligible for garbage collection.

The `arrayBuffers` metric decreased by 50 MB after creating the independent copy.

RSS and external memory did not immediately decrease in this experiment. Memory accounting and the release of memory back to the operating system do not necessarily happen at the same time.

This is particularly important when processing large network packets, binary files and uploaded data.

## 4. `transfer_file.js` — Traditional File Transfer

In this experiment, I copied a large binary file using `fs.readFile()` and `fs.writeFile()`.

```javascript
const data = await fs.readFile(
    "./node_exp/streams_buffers/large_file.bin"
);

await fs.writeFile(
    "./node_exp/streams_buffers/normal_copy.bin",
    data
);
```

### What I Learned

`fs.readFile()` loads the entire file into a Buffer before the writing operation begins.

The underlying Buffer data occupies external memory rather than being stored entirely inside the V8 JavaScript heap.

For large files, this approach can significantly increase process memory consumption.

When multiple large files are processed concurrently, memory consumption can increase further.

This approach is convenient for small files but may not be suitable for memory-sensitive applications handling large files.

## 5. `stream.js` — Stream-Based File Transfer

In this experiment, I copied the same binary file using readable and writable streams.

```javascript
await pipeline(
    fs.createReadStream(
        './node_exp/streams_buffers/large_file.bin'
    ),
    fs.createWriteStream(
        './node_exp/streams_buffers/stream_file.bin'
    )
);
```

I also monitored memory consumption every 50 milliseconds during the transfer.

### Execution Flow

```text
Source File
     |
     v
Readable Stream
     |
     v
Small Chunks of Data
     |
     v
Writable Stream
     |
     v
Destination File
```

### What I Learned

Instead of loading the entire file into memory, streams process data incrementally in smaller chunks.

This allows large files to be transferred without requiring memory proportional to the entire file size.

The `pipeline()` function also handles backpressure, propagates stream errors and manages stream completion.

Streams are particularly useful for file uploads, downloads, video streaming, large data processing and network communication.

Streams reduce memory consumption when used correctly, but they do not automatically prevent every type of memory leak.

## 6. `backpressure.js` — Ignoring Backpressure

In this experiment, I created a custom Writable stream that simulates a slow consumer.

```javascript
const slowWriter = new Writable({
    highWaterMark: 64 * 1024,

    write(chunk, encoding, callback) {
        setTimeout(callback, 10);
    }
});
```

I then submitted 2,000 chunks of 64 KB each without checking whether the writable stream was ready to accept more data.

```javascript
for (let i = 0; i < 2000; i++) {
    slowWriter.write(Buffer.alloc(64 * 1024, 1));
}
```

The total amount of submitted data was 125 MB (MiB).

### What I Learned

When the producer generates data faster than the consumer processes it, pending chunks accumulate in the internal writable buffer.

```text
Fast Producer
      |
      v
Growing Internal Buffer
      |
      v
Slow Consumer
```

Ignoring backpressure can result in excessive memory consumption.

The `highWaterMark` is a buffering threshold, not a strict memory limit. The writable stream can continue accepting data beyond this threshold if the producer ignores its return value.

I used `writableLength` and `process.memoryUsage()` to observe buffered data and memory consumption.

## 7. `Include_BackPressure.js` — Handling Backpressure

In this experiment, I modified the previous implementation to respect the consumer's processing capacity.

```javascript
const canContinue = slowWrite.write(
    Buffer.alloc(64 * 1024, 1)
);

if (!canContinue) {
    await once(slowWrite, "drain");
}
```

### Understanding Backpressure

Backpressure is a mechanism that regulates the rate of data production when the consumer cannot process data as quickly as the producer generates it.

### Execution Flow

```text
Producer
    |
    v
Write Chunk
    |
    v
Check write() Return Value
    |
    +-- true  --> Continue Producing
    |
    +-- false --> Pause Production
                       |
                       v
                 Wait for drain
                       |
                       v
                 Resume Production
```

### What I Learned

When the buffered data reaches or exceeds the `highWaterMark`, `write()` returns `false`, indicating that the producer should temporarily stop writing.

The current chunk has already been accepted by the stream.

The `drain` event indicates that it is appropriate to resume writing.

Using `once()` from the EventEmitter module allows the producer to asynchronously wait for this event.

This creates communication between the producer and consumer, preventing unnecessary accumulation of data in memory.

Backpressure is especially important when dealing with slow network connections, large file transfers and high-throughput backend systems.

## 8. `zip.js` — Transform Streams and Compression

In this experiment, I compressed a large binary file using a readable stream, a Gzip transform stream and a writable stream.

```javascript
await pipeline(
    fs.createReadStream(
        './node_exp/streams_buffers/large_file.bin'
    ),
    zlib.createGzip(),
    fs.createWriteStream(
        './node_exp/streams_buffers/compressed.gz'
    )
);
```

### Execution Flow

```text
Source File
     |
     v
Readable Stream
     |
     v
Gzip Transform Stream
     |
     v
Compressed Chunks
     |
     v
Writable Stream
     |
     v
compressed.gz
```

### What I Learned

A Transform stream receives data, processes or modifies it, and produces transformed output.

In this experiment, `zlib.createGzip()` receives chunks from the readable stream, compresses them and passes the compressed data to the writable stream.

The entire file does not need to be loaded into memory before compression begins.

The `pipeline()` function manages data flow and backpressure between all three streams.

Asynchronous compression also uses the libuv thread pool, connecting this experiment with my previous experiments on native asynchronous operations.

## Key Learnings

- Buffer allocation and initialization overhead.
- Safe usage of `Buffer.allocUnsafe()`.
- Shared memory between Buffers and TypedArrays.
- Memory retention through buffer views.
- Independent copies versus shared references.
- Full-file buffering versus incremental streaming.
- Readable, Writable and Transform streams.
- Producer and consumer communication through backpressure.
- The role of `highWaterMark` and the `drain` event.
- Stream-based file compression.
- Automatic backpressure and error handling using `pipeline()`.

## Conclusion

Through these experiments, I understood how Node.js processes binary data and large workloads efficiently.

Buffers provide direct access to binary data, while streams allow applications to process data incrementally without loading everything into memory.

I also understood that using streams alone is not enough. Respecting backpressure is essential to prevent producers from overwhelming consumers and causing excessive memory consumption.

These concepts are important for building scalable and memory-efficient backend applications.
