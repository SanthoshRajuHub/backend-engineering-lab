const fs = require('node:fs')

for (let i=0;i<10;i++){
    fs.readFile('./timer_immediate.js',()=>{
    
    setTimeout(()=>{
        console.log("Timeout")
    },0)

    setImmediate(()=>{
        console.log("setImmediate")
    })

    console.log("File Log")
})
}
