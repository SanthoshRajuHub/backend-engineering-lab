const MAX_HEADER_SIZE = 16 * 1024 ; 
const MAX_BODY_SIZE   = 1024 * 1024 ; 

const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

class HTTPParser {

    constructor(){

        this.buffer = Buffer.alloc(0)

        this.state  = "HEADERS"
        
        this.currentRequest = null;

        this.contentLength  = 0 ;

        this.failed = false;
    }

    parseHeaders(headerText){

        const lines = headerText.split("\r\n");

        const requestLine = lines.shift();

        const parts = requestLine.split(" ");

        if(parts.length !==3 ) throw new Error("Invalid request Line")

        const [method , path , version ] = parts 

        if(
            !TOKEN.test(method) || 
            !path.startsWith("/") || 
            /[\x00-\x20\x7f]/.test(path) || 
            version !== "HTTP/1.1"
        ) {
            throw new Error("Invalid HTTP Request") 
        }

        const headers = Object.create(null)

        for(const line of lines ) { 

            const colonIndex = line.indexOf(":")

            if(colonIndex<=0) {
                throw new Error("invalid header")
            }

            const name = line.slice(0,colonIndex).toLowerCase()

            const rawValue = line.slice(colonIndex+1)

            if(
                !TOKEN.test(name) || 
                /[\x00-\x08\x0a-\x1f\x7f]/.test(rawValue)
            ) {
                throw new Error("Invalid Header")
            }

            const value = rawValue.replace(
                /^[ \t]+|[ \t]+$/g,""
            );

            if(Object.hasOwn(headers,name)) throw new Error("Duplicate Header")

            headers[name] = value ; 
        }

        if(!headers.host) {
            throw new Error("Missing Host header")
        }

        if(Object.hasOwn(headers,"transfer-encoding")) {
            throw new Error("Unsupported Transfer-Encoding")
        }

        if(Object.hasOwn(headers,"except")){
            throw new Error("Unsupported Expect header")
        }

        let contentLength = 0 ;

        if(Object.hasOwn(headers,"content-length")){
            const value = headers["content-length"];

            if(!/^[0-9]+$/.test(value)){
                throw new Error("Invalid Content-Length")
            }

            contentLength = Number(value) 

            if(
                !Number.isSafeInteger(contentLength) || 
                contentLength >MAX_BODY_SIZE
            ) { 
                throw new Error("Body too large")
            }
        }

        return {
            method,
            path,
            version,
            headers,
            contentLength
        }

    }

    push(chunk){

        if(this.failed) throw new Error("Parser has falied")

        try {
            return this.consume(chunk)
        } catch(error){

            this.failed = true;
            this.buffer = Buffer.alloc(0);
            this.currentRequest = null;

            throw error;
        }
    }

    consume(chunk){

        this.buffer = Buffer.concat([
            this.buffer,
            chunk
        ]);

        const requests = [];

        while(true){

            if(this.state === "HEADERS") {

                const headerEnd = this.buffer.indexOf('\r\n\r\n')

                if(headerEnd === -1 ) {
                    if(this.buffer.length >MAX_HEADER_SIZE) {
                        throw new Error("Headers too large")
                    }

                    break;
                }

                if(headerEnd +4 >MAX_HEADER_SIZE){
                    throw new Error ("Headers too large")
                }

                const headerText = this.buffer.subarray(0,headerEnd).toString("latin1")

                const parsed = this.parseHeaders(headerText)

                this.contentLength = parsed.contentLength 

                this.currentRequest = {
                    method:parsed.method,
                    path:parsed.path,
                    version:parsed.version,
                    headers:parsed.headers
                }

                this.buffer = this.buffer.subarray(headerEnd+4)

                this.state = "BODY"
            }

            if(this.state === "BODY") {

                if(
                    this.buffer.length < this.contentLength 
                ) {
                    break;
                }

                const body = Buffer.from(this.buffer.subarray(0,this.contentLength));

                requests.push({
                    ...this.currentRequest,
                    body
                })

                this.buffer = this.buffer.subarray(this.contentLength)

                this.currentRequest = null

                this.contentLength = 0 

                this.state = 'HEADERS'

                if(this.buffer.length ===0) break;
            }
        }
        this.buffer = this.buffer.length?Buffer.from(this.buffer):Buffer.alloc(0)

        return requests;
    } 

}

module.exports = HTTPParser 