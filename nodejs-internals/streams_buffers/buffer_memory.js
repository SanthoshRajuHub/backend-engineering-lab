const printMemory = require('../memory/memory.cjs')

let large =  Buffer.alloc(50*1024*1024,1)

let small = large.subarray(0,10)

large = null 

global.gc()

printMemory("small view retained")

console.log(small.length)

small = Buffer.from(small)

global.gc()

printMemory("Independent copy")

console.log(small.length)