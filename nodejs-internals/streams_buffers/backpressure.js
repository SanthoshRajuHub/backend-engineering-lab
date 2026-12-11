const { Writable } = require('node:stream')
const printMemory = require('../memory/memory.cjs')

printMemory("Before Writing")

const slowWriter = new Writable({

    highWaterMark:64*1024,

    write(chunck,endocding,callback){
        setTimeout(callback,10)
    }
})

for(let i=0;i<2000;i++){
    slowWriter.write(Buffer.alloc(64*1024,1))
}

console.log(
    "Buffered Bytes:",
    (slowWriter.writableLength/(1024*1024)),"mb"
)

printMemory("After Writing")

slowWriter.end()
