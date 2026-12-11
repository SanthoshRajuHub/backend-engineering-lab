const { Writable } = require('node:stream')
const { once } = require('node:events')
const printMemory = require('../memory/memory.cjs')

const slowWrite = new Writable({

    highWaterMark:64*1024,

    write(chunck,endcoding,callback){
        setTimeout(callback,10)
    }

})

async  function produce(){

    for(let i=0;i<2000;i++){

    const canContinue = slowWrite.write(Buffer.alloc(64*1024,1))

    if(!canContinue){
        await  once(slowWrite,"drain")
    }

    if(i%200==0) printMemory(`Iteration ${i}`)

    }

    slowWrite.end()
 }

 produce().catch(console.error)