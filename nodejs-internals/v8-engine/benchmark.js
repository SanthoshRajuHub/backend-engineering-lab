const { performance } = require("node:perf_hooks");

function add(a, b) {
    return a + b;
}

function benchmark(iterations) {
    let result = 0;

    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
        result += add(i & 255, (i + 1) & 255);
    }

    const end = performance.now();

    console.log({
        iterations,
        result,
        time: `${(end - start).toFixed(3)} ms`
    });
}

benchmark(1_000);
benchmark(10_000);
benchmark(100_000);
benchmark(1_000_000);
benchmark(10_000_000); 
