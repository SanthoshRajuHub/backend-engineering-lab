# Node.js TCP Internals and Network Backpressure

## Objective

The purpose of these experiments is to understand how Node.js handles TCP connections, socket communication, network I/O, event loop responsiveness and backpressure without using Express or other external frameworks.

I wanted to understand how the concepts I previously studied — the event loop, libuv thread pool, buffers and streams — work together in network applications.

## Fundamental Concepts

| Concept | Description |
|---|---|
| TCP | Transmission Control Protocol, a reliable, ordered, bidirectional byte-stream transport protocol. |
| Socket | A communication endpoint. In a TCP server's connection callback, the socket represents the connection between the server and that particular client. |
| Port | A number used to identify a transport endpoint on a host. |
| Network I/O | Sending and receiving data through network connections. |
| Non-blocking I/O | I/O that does not require the calling thread to wait until the operation can complete. |
| Backpressure | A mechanism that regulates production when the consumer cannot keep up. |
| Duplex stream | A stream that supports both reading and writing. A TCP socket is a duplex stream. |

## Project Structure

```text
tcp_http/
├── server(1).cjs
├── client.cjs
├── threadpool.js
├── bad-server.js
├── good-server.js
├── slow-client.js
└── README.md
```

The basic server filename reflects the uploaded file; use your actual repository filename if different.

## 1. `server(1).cjs` — Basic TCP Server

I created a TCP server using the built-in `node:net` module, listening on `127.0.0.1:8080`.

```javascript
const server = net.createServer((socket) => {
    socket.on('data', (chunk) => {
        console.log('Received:', chunk);
        console.log('Decoded:', chunk.toString());
        socket.write('Message Received\n');
    });
});
```

The socket represents the connection between the server and that particular client. Each accepted connection has its own socket object, while the server continues listening for new connections.

| Property or event | Purpose |
|---|---|
| `remoteAddress` | IP address of the connected peer. |
| `remotePort` | Port of the connected peer. |
| `data` | Incoming bytes are available as a chunk. |
| `end` | The peer has ended its writable side. |
| `close` | The socket has fully closed. |
| `error` | An error occurred on the socket. |
| `socket.write()` | Sends or queues outgoing data. |

### What I learned

A TCP connection is bidirectional. The server can receive and send data through the same socket, independently of other connected clients.

## 2. `client.cjs` — TCP Byte Streams

I created a TCP client using `net.createConnection()` and sent three separate writes after connecting.

```javascript
client.write('Hello');
client.write('World');
client.write('Node.js');
```

The server may receive these bytes together as `HelloWorldNode.js`, separately, or split across other chunk boundaries.

**TCP preserves the order of bytes, but individual write calls do not correspond to individual data events.**

TCP does not preserve application message boundaries. A chunk is simply a portion of the byte stream delivered to the application, not necessarily a TCP packet or a complete message.

### What I learned

Applications must implement message framing when they need distinct messages. Common approaches include delimiters, fixed-length messages and length-prefixed messages. This experiment does not implement framing, so the server responds per received chunk rather than per logical message.

## 3. `threadpool.js` — TCP I/O vs libuv Thread Pool

I compared asynchronous and synchronous cryptographic workloads while handling a TCP connection, reading a file and scheduling a timer.

The experiment uses four PBKDF2 operations, each with 1,000,000 iterations, SHA-512 and a 64-byte derived key. It also reads `data.bin`, writes a TCP response and schedules a 10 ms timer.

The uploaded version uses `crypto.pbkdf2Sync()`. The asynchronous benchmark corresponds to the earlier variant using `crypto.pbkdf2()` with completion callbacks.

### Observed results

All times are in milliseconds, relative to the experiment's start.

| Metric | Async crypto | Sync crypto |
|---|---:|---:|
| TCP write completion | 8.69 | 1300.17 |
| File reading completion | 345.00 | 1305.00 |
| Timer completion | 13.18 | 1310.35 |
| Last crypto completion | 363.38 | 1299.09 |

Synchronous crypto increased the observed TCP write completion time by approximately 149.62x.

### How network I/O works

```text
TCP socket <--> OS socket buffers / TCP stack
                         |
                 Readiness notification
                         |
                    libuv event loop
                         |
                  JavaScript callbacks

Async PBKDF2 / file I/O --> Shared libuv worker pool
                                      |
                              Completion notification
                                      |
                                 Event loop
```

TCP socket I/O generally uses non-blocking sockets and OS readiness notification rather than assigning a dedicated libuv worker to each connection.

This is a fundamental reason Node.js can handle thousands of concurrent network connections.

On macOS, libuv uses mechanisms such as kqueue for readiness notification; Linux commonly uses epoll. These mechanisms allow the event loop to monitor many sockets without dedicating a worker thread to each connection.

### What I learned

Asynchronous PBKDF2 uses the shared libuv thread pool. The file operation can be delayed by worker contention, while TCP and timers can remain responsive. The observed results are consistent with thread pool saturation, although the pool size and worker assignments were not directly measured in this benchmark.

Synchronous PBKDF2 executes on the calling JavaScript thread and prevents the event loop from processing other callbacks. In the uploaded implementation, the file read, TCP write and timer are also submitted only after the synchronous crypto loop finishes. Thus, the reported times include delayed submission, not just callback latency.

A TCP write callback indicates local write completion; it does not prove that the remote application has received or processed the data.

## 4. `bad-server.js` — Ignoring TCP Backpressure

I created a server that writes 2,000 chunks of 64 KiB each to a slow client, producing a total of 125 MiB of data per connection.

```javascript
for (let i = 0; i < TOTAL_CHUNK_SIZE; i++) {
    const chunk = Buffer.alloc(CHUNK_SIZE, 1);
    const result = socket.write(chunk);
    if (!result) falseCount++;
}
```

The server counts how often `socket.write()` returns `false`, but continues producing data regardless.

### Observed results

| Metric | Result |
|---|---:|
| Writes returning false | 1,987 |
| Pending writes after loop | 130,220,032 bytes (124.19 MiB) |
| RSS after loop | 171.09 MiB |
| External memory after loop | 125.79 MiB |
| Highest visible RSS sample | 173.75 MiB |
| Highest visible external memory sample | 125.81 MiB |
| Time until peer end event | 17,156.65 ms |

### What I learned

When a server produces data faster than a client consumes it, outgoing data can accumulate in Node.js writable buffers. The operating system also maintains its own socket buffers.

`socket.writableLength` measures bytes buffered by the Node.js writable stream, not all bytes in the kernel's TCP buffers or in flight on the network.

Ignoring backpressure causes excessive memory consumption. This is not necessarily a permanent memory leak, but it can create severe memory pressure when many slow clients connect simultaneously.

## 5. `good-server.js` — Handling TCP Backpressure

I modified the previous server to pause production whenever the socket indicates that its writable buffer is under pressure.

```javascript
const canContinue = socket.write(chunk);

if (!canContinue) {
    falseCount++;
    await once(socket, 'drain', {
        signal: controller.signal
    });
}
```

### Important concepts

| Concept | Description |
|---|---|
| `highWaterMark` | A buffering threshold used to signal backpressure, not a strict memory limit. |
| `write()` returning `false` | The chunk has been accepted, but the producer should pause further writes. |
| `drain` | Signals that the writable stream is ready for production to resume after backpressure. |
| `once()` | Returns a Promise that resolves when the specified event occurs. |
| `AbortController` | Provides a cancellation signal; here it cancels the drain wait when the socket closes. |
| `socket.destroyed` | Indicates whether the socket has been destroyed. |

```text
Produce chunk --> socket.write()
                       |
               Can continue?
                /          \
              Yes           No
               |             |
          Next chunk    Wait for drain
                             |
                       Resume production
```

The server also tracks peak writable queue size, handles errors, checks for destroyed sockets and clears its monitoring interval in a `finally` block.

### Observed results

| Metric | Result |
|---|---:|
| Writes returning false | 223 |
| Peak writable queue | 0.06 MiB (rounded) |
| Highest visible RSS sample | 84.33 MiB |
| Highest visible external memory sample | 27.24 MiB |
| Time until production loop completes | 17,018.79 ms |

### What I learned

Backpressure creates communication between the producer and consumer. Rather than generating all data immediately, the server produces data at a rate that the writable stream can accommodate.

Waiting for `drain` does not block the JavaScript thread. Other connections and callbacks can continue being processed while the producer waits.

## 6. `slow-client.js` — Simulating a Slow Consumer

To reproduce backpressure, I created a client that temporarily pauses reading after every incoming data event.

```javascript
client.on('data', (chunk) => {
    received += chunk.length;
    client.pause();
    setTimeout(() => {
        client.resume();
    }, 10);
});
```

`pause()` stops flowing-mode data delivery to the application, and `resume()` allows it to continue. It does not instantly stop all network traffic: data may still accumulate in socket buffers.

As the receiver falls behind, TCP flow control can eventually limit the sender. Node.js writable backpressure then helps the application avoid excessive user-space buffering.

TCP flow control regulates sending based on receiver capacity; TCP congestion control regulates sending based on network conditions. Application-level backpressure complements these mechanisms rather than replacing them.

The client counts received bytes and reports the total on `end`. The expected total for a complete transfer is 125 MiB; no client-side completion screenshot was supplied.

## Backpressure Benchmark Comparison

| Metric | Bad server | Good server |
|---|---:|---:|
| Data submitted (configured) | 125 MiB | 125 MiB |
| Writes returning false | 1,987 | 223 |
| Writable queue (observed) | 124.19 MiB | 0.06 MiB |
| Highest visible RSS sample | 173.75 MiB | 84.33 MiB |
| Highest visible external memory sample | 125.81 MiB | 27.24 MiB |
| Reported elapsed time | 17,156.65 ms | 17,018.79 ms |

The highest visible RSS sample decreased by approximately 51.46%, and the highest visible external memory sample decreased by approximately 78.35%.

The writable queue was dramatically smaller with backpressure. Both reported durations were around 17 seconds, suggesting that controlling production did not impose a large time penalty in this run.

However, the timing endpoints differ: the bad server measures the peer's `end` event, whereas the good server measures the end of its production loop before calling `socket.end()`. These are not directly comparable end-to-end transfer times. The bad server's queue value is measured after its write loop; the good server reports a tracked peak. Memory samples are not guaranteed process-wide peaks.

## Running the Experiments

From the `tcp_http` directory, start the basic server in one terminal:

```bash
node 'server(1).cjs'
```

In another terminal:

```bash
node client.cjs
```

Stop the client and server before starting the next experiment. The basic client does not explicitly close its connection.

For the thread pool experiment, run from the Node.js repository root, with `node_exp/tcp_http/data.bin` present:

```bash
./out/Release/node node_exp/tcp_http/threadpool.js
```

Run the TCP client separately. To reproduce both configurations, use asynchronous PBKDF2 with a completion callback in one variant and synchronous PBKDF2 in the other. The uploaded file contains only the synchronous variant.

For backpressure testing, return to the `tcp_http` directory and run one server at a time:

```bash
node bad-server.js
# Or, after stopping the bad server:
node good-server.js
```

In another terminal for each run:

```bash
node slow-client.js
```

All servers use port 8080, so they cannot listen on the same address and port simultaneously.

## Conclusion

Through these experiments, I understood that TCP provides an ordered byte stream, while applications are responsible for defining message boundaries.

I also understood why TCP network I/O does not generally require a dedicated libuv worker for each connection, how synchronous computation can block network callbacks, and how ignoring backpressure can cause unnecessary memory consumption.

Handling backpressure allowed the server to keep its writable queue small while transferring data to a slow client. These concepts are important for building scalable TCP servers, HTTP services, streaming applications and other network-intensive backend systems.

## References

- [Node.js Net API](https://nodejs.org/api/net.html)
- [Node.js Stream API](https://nodejs.org/api/stream.html)
- [libuv Design Overview](https://docs.libuv.org/en/v1.x/design.html)
- [Node.js Crypto API](https://nodejs.org/api/crypto.html)
