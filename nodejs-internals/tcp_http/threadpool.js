const net = require("node:net");
const crypto = require("node:crypto");
const fs = require("node:fs");
const { performance } = require("node:perf_hooks");

const server = net.createServer((socket) => {

    socket.on("data", (chunk) => {

        const start = performance.now();

        const log = (message) => {
            console.log(
                message,
                (performance.now() - start).toFixed(2),
                "ms"
            );
        };

        for (let i = 0; i < 4; i++) {

            crypto.pbkdf2Sync(
    "password",
    "salt",
    1_000_000,
    64,
    "sha512"
);

log(`Crypto ${i} completed`);
        }

        fs.readFile("./node_exp/tcp_http/data.bin", (err) => {

            if (err) {
                console.error(err);
                return;
            }

            log("File reading completed");
        });

        socket.write("TCP response\n", () => {
            log("TCP write completed");
        });

        setTimeout(() => {
            log("Timer completed");
        }, 10);

        log("Main completed");
    });

    socket.on("error", console.error);
});

server.listen(8080, "127.0.0.1");