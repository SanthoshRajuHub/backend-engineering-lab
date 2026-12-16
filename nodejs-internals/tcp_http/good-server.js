const net = require("node:net");
const { once } = require("node:events");
const { performance } = require('perf_hooks')

const CHUNK_SIZE = 64 * 1024;
const TOTAL_CHUNKS = 2000;

const mb = bytes =>
    (bytes / 1024 / 1024).toFixed(2);

const server = net.createServer(async (socket) => {

    let falseCount = 0;
    let peakQueue = 0;

    const start = performance.now()

    console.log("Client connected");

    const controller = new AbortController();

    socket.on("close", () => {
        controller.abort();
    });

    socket.on("error", console.error);

    const monitor = setInterval(() => {

        console.log({
            pendingWrites: mb(socket.writableLength),
            rss: mb(process.memoryUsage().rss),
            external: mb(process.memoryUsage().external)
        });

    }, 1000);

    try {

        for (let i = 0; i < TOTAL_CHUNKS; i++) {

            if (socket.destroyed) break;

            const chunk = Buffer.alloc(CHUNK_SIZE, 1);

            const canContinue = socket.write(chunk);

            peakQueue = Math.max(
                peakQueue,
                socket.writableLength
            );

            if (!canContinue) {

                falseCount++;

                await once(socket, "drain", {
                    signal: controller.signal
                });
            }
        }

        console.log({
            falseCount,
            peakQueue: mb(peakQueue) + " MiB",
            total_time:(performance.now()-start).toFixed(2)
        });

        if (!socket.destroyed) {
            socket.end();
        }

    } catch (err) {

        console.error(err.message);
        socket.destroy();

    } finally {

        clearInterval(monitor);
    }
});

server.listen(8080, "127.0.0.1");