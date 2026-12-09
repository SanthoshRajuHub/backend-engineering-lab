const printMemory = require("./memory.cjs");

const buffers = [];

printMemory("Before Allocation")

for(let i=1;i<10;i++){
    buffers.push(
        Buffer.alloc(5*1024*1024,1)
    )
}

printMemory("After Allocation")