const net = require('node:net')
const { performance } = require('perf_hooks')

const CHUNK_SIZE = 64*1024 
const TOTAL_CHUNK_SIZE = 2000 

const mb = bytes => (bytes/1024/1024).toFixed(2)

const server = net.createServer((socket)=>{

    let falseCount = 0 ;

    const start = performance.now()

    for( let i =0;i<TOTAL_CHUNK_SIZE ; i++){

        

        const chunk = Buffer.alloc(CHUNK_SIZE,1)

        const   result = socket.write(chunk)

        if(!result) falseCount++

    }

    console.log({
        falseCount,
        pendingWrites:socket.writableLength,
        rss:mb(process.memoryUsage().rss)+"MB",
        external:mb(process.memoryUsage().external)+"MB"
    })

    const monitor = setInterval(()=>{
        console.log({
            pendingWrites:socket.writableLength,
            rss:mb(process.memoryUsage().rss)+"MB",
            external:mb(process.memoryUsage().external)+"MB"
        })
    },1000)

    socket.on('close',()=>{
        clearInterval(monitor)
    })

    socket.on('end',()=>{
        console.log((performance.now()-start).toFixed(2))
        console.log("Socket Closed")
    })

    socket.on('error',console.error)

    socket.end()
})

server.on('error',console.error)

server.listen(8080,"127.0.0.1")
