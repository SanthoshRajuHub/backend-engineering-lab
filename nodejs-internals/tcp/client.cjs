const net = require('node:net')

const client = net.createConnection({
    host:"127.0.0.1",
    port:8080
})

client.on('connect',()=>{

    console.log("Connected To Server")

    client.write("Hello");
    client.write("World");
    client.write("Node.js");

})

client.on('data',(chunk)=>{
    
    console.log("Sever:",chunk.toString())

})

client.on('close',()=>{
    console.log("Connection Clsoed")
})

client.on("error", console.error);