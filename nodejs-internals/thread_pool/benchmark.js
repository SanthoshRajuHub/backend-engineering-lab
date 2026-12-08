const crypto = require("node:crypto");
const { performance } = require("node:perf_hooks");



for (let i = 0; i < 50 ; i++) {
    const start = performance.now();
    crypto.pbkdf2(
        "password",
        "salt",
        500000,
        64,
        "sha512",
        () => {
            console.log(
                `Task ${i}:`,
                (performance.now() - start).toFixed(2),
                "ms"
            );
        }
    );
}
