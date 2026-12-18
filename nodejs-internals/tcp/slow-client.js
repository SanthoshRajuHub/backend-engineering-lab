const net = require('node:net')

let received = 0 ;

const client = net.createConnection({
    host:"127.0.0.1",
    port:8080
})

client.on('connect',()=>{
    console.log("Connected")
})

client.on("data",(chunck)=>{

      received += chunck.length

      client.pause()

      setTimeout(()=>{
        client.resume()
      },10)


})

client.on('end',()=>{
    console.log("Total Received:",received/1024/1024,"MB")
})

client.on('error',console.error)