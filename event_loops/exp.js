const eventEmitter = require('node:events')
const { performance } = require("node:perf_hooks");

const process = new eventEmitter()

const start = performance.now()


process.on('exit',()=>{
    const end = performance.now()
    console.log(`${(end-start).toFixed(3)} ms`)
})

setTimeout(()=>{
    process.emit('exit')
},100)

console.log("Main Script Completed")

let cnt=0;

for(let i=0;i<1_00_000;i++) cnt+=2;

console.log(cnt);



