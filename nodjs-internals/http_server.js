const net = require('node:net')

const server = net.createServer((socket)=>{

    console.log("Clinet Connected")

    socket.on('data',(chunk)=>{

        socket.write("Hello From Server")

        console.log("Raw Buffer:")
        console.log(chunk)

        console.log("Decoded Buffer")
        console.log(chunk.toString())

        console.log("Escaped representation:")
        console.log(JSON.stringify(chunk.toString()))

        console.log("Bytes Received:",chunk.length)
    })

    socket.setTimeout(5000,()=>{
        socket.destroy()
    })

    socket.on('error',console.error)
})

server.listen(8080,"127.0.0.1",()=>{
    console.log("TCP server Running")
})