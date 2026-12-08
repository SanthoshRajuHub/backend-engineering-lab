const { performance } = require("node:perf_hooks");
const crypto = require('node:crypto')
const fs = require('node:fs')




const start = performance.now();

function log(message) {
    console.log(
        message,
        (performance.now() - start).toFixed(2),
        "ms"
    );
}

for (let i = 0; i < 4; i++) {
    crypto.pbkdf2(
        "password",
        "salt",
        1000000,
        64,
        "sha512",
        () => {
            log(`Crypto ${i} completed`);
        }
    );
}

fs.readFile('./benchmark.js', () => {
    log("File reading completed");
});

setTimeout(() => {
    log("Timer completed");
}, 10);

log("Main completed");
