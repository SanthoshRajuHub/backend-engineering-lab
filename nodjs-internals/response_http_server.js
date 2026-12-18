const net = require("node:net");

const server = net.createServer((socket) => {

    socket.once("data", (chunk) => {

        console.log(chunk.toString());

        const body = "Hello World!";

        const response = 
        "HTTP/1.1 200 OK\r\n"+
        "Content-Type: text/plain\r\n"+
        `Content-length:${5}\r\n`+
        "Connection:close \r\n"+
        "\r\n"+
        body;


        socket.end(response);
    });

    socket.setTimeout(5000, () => {
        socket.destroy();
    });

    socket.on("error", console.error);
});

server.on('error',console.error)

server.listen(8080, "127.0.0.1");