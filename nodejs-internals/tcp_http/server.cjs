const net = require('node:net')

const server = net.createServer((socket)=>{

    console.log("Client Connected")

    console.log({
        address:socket.remoteAddress,
        port:socket.remotePort
    })


    socket.on('data',(chunck)=>{

        console.log("Received:",chunck)
        console.log("Decoded:",chunck.toString())

        socket.write("Message Received\n")
    })

    socket.on('end',()=>{
        console.log("Client Ended Connection")
    })

    socket.on('close',()=>{
        console.log("Socket Closed")
    })

    socket.on('error',(err)=>{
        console.log(err.message)
    })

})

 server.on('error',console.error)

 server.listen(8080,"127.0.0.1",()=>{
    console.log("TCP server listening on PORT 8080")
 })

