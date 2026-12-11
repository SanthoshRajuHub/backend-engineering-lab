const printMemory = require('../memory/memory.cjs')
const { performance } = require("node:perf_hooks");
const fs = require('node:fs/promises')


async function main(){
    const start = performance.now()

    printMemory("Before")

    const data =await  fs.readFile("./node_exp/streams_buffers/large_file.bin")

    printMemory("After Reading")

    await fs.writeFile("./node_exp/streams_buffers/normal_copy.bin",data)

    console.log(
        "Time:",
        (performance.now()-start).toFixed(2),"ms"
    )
}

main().catch(console.error)