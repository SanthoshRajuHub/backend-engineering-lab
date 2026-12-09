const http = require('http');
const printMemory = require('./memory.cjs')

class RequestedRecord {

    constructor(url){
        this.url=url;
        this.timestamp= Date.now();
        this.array = new Array(1_000_000).fill(1);
    }

}

const requestedHistory = [] 

let cnt=1;

const server = http.createServer((req,res)=>{

    requestedHistory.push(new RequestedRecord(req.url))

    printMemory(`${cnt}`)

    cnt++;

    res.end("Request Completed")

})

server.listen(3000,()=>{
    console.log("Server is listening on Port:3000")
})