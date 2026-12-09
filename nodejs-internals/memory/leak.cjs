const printMemory = require("./memory.cjs");

const retained = [];

let iteration = 0;

const timer = setInterval(() => {

    retained.push({
        id: iteration,
        data: new Array(500_000).fill(iteration)
    });

    iteration++;

    global.gc();

    printMemory(`Iteration ${iteration}`);

    if (iteration === 20) {
        clearInterval(timer);
    }

}, 500);