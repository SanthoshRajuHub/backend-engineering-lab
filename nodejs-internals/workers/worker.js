const {parentPort} = require('worker_threads')

parentPort.on('message',(number)=>{
    const result = number*2;            // High Computation
    parentPort.postMessage(result);
})