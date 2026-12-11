const fs = require('node:fs')
const zlib = require('node:zlib')
const { pipeline } = require('node:stream/promises')
const { performance } = require('node:perf_hooks')
const printMemory = require('../memory/memory.cjs')

async function main(){

    const start = performance.now()

    await pipeline(
        fs.createReadStream('./node_exp/streams_buffers/large_file.bin'),
        zlib.createGzip(),
        fs.createWriteStream('./node_exp/streams_buffers/compressed.gz')
    )

    console.log("Compression Completed",(performance.now()-start).toFixed(2),"ms")
    printMemory("After Creatiion of Zip")

}

main().catch(console.error)