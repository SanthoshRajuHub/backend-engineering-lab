function printMemory(label = "") {
    const memory = process.memoryUsage();

    const mb = bytes =>
        (bytes / 1024 / 1024).toFixed(2) + " MB";

    console.log(label, {
        rss: mb(memory.rss),
        heapTotal: mb(memory.heapTotal),
        heapUsed: mb(memory.heapUsed),
        external: mb(memory.external),
        arrayBuffers: mb(memory.arrayBuffers)
    });
}

module.exports = printMemory;