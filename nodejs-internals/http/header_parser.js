
function HeaderParser(headerLines){

    const headers = Object.create(null)

    for(const line of headerLines){

        const colonIndex = line.indexOf(":");


        if(colonIndex<=0) throw new Error("Invalid Header")

        const name = line.slice(0,colonIndex).toLowerCase()

        const value = line.slice(colonIndex+1).trim()

        headers[name]= value 
    }

    return headers 
}

console.log(HeaderParser([
  "Host: localhost:8080",
  "Content-Type: application/json",
  "Content-Length: 19",
]))