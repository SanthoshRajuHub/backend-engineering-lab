const { performance } = require('node:perf_hooks')
const fs = require('node:fs')
const {pipeline} = require('node:stream/promises')
const printMemory = require('../memory/memory.cjs')

async function main(){
    const start = performance.now()

    printMemory("Before")

    const monitor = setInterval(() => {
        printMemory("During streaming");
    }, 50);

    try {
        await pipeline(
            fs.createReadStream('./node_exp/streams_buffers/large_file.bin'),
            fs.createWriteStream('./node_exp/streams_buffers/stream_file.bin')
        );
    } finally{
        clearInterval(monitor)
    }
    printMemory("After Streaming")
    console.log(
        "Time:",
        (performance.now()-start),
        "ms",
    )
}

main().catch(console.error)