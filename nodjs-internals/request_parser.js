
function ParserRequestLine(requestLine){

    const parts = requestLine.split(" ")

    if(parts.length !=3) throw new Error("Invalid Request Line")

    const [method , path , version ] = parts ;

    if(!method || !path || version !=="HTTP/1.1") throw new Error("Invalid HTTP Request")

    return {
        method,
        path,
        version
    }
    
}

console.log(ParserRequestLine("POST /users HTTP/1.1"))