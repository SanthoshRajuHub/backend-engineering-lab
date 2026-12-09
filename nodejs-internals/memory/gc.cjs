const printMemory = require('./memory.cjs')

printMemory("Initial")

let user = {
    name:"Santhosh",
    arr: new Array(5_000_000).fill(1)
}

printMemory("After Allocation")

user = null;

printMemory("After Dereference")

global.gc()

printMemory("After Garbage Collection")