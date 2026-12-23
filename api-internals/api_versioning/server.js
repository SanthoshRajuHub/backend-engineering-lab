const http = require('node:http')
const { getTickets } = require('./service.js')
const { SerializeV1Tickets } = require('./serializers/v1.js')
const { SerializeV2Tickets } = require('./serializers/v2.js')

function sendJSON(res,statuscode,data){

    const body = Buffer.from(JSON.stringify(data))

    res.writeHead(statuscode,{
        "Content-Type":"application/json",
        "Content-Length":body.length
    })

    res.end(body)
}

const server = http.createServer(async (req,res)=>{

    try {
        const url = new URL(
            req.url,
            "http://localhost"
        )
        if(req.method==='GET' && url.pathname==='/api/v1/tickets'){

            const tickets = await getTickets()

          return   sendJSON(res,200,SerializeV1Tickets(tickets))
        }

        if(req.method ==='GET' && url.pathname==='/api/v2/tickets'){

            const tickets = await getTickets()

            return sendJSON(res,200,SerializeV2Tickets(tickets))
        }

        return sendJSON(res,404,{
            error:"Route Not Found"
        })

    } catch(error){

        console.error(error)
        
        return sendJSON(res,500,{
            error:"Internal Server Error"
        })
    }
})

server.listen(8080,"127.0.0.1",()=>{
    console.log("Server Listening On Port 8080")
})