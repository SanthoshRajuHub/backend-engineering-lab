const net = require("node:net");
const HTTPParser = require("./parser.js");

const server = net.createServer((socket) => {

    const parser = new HTTPParser();

    let responded = false;

    // Absolute deadline for this initial request.
    const deadline = setTimeout(() => {
        socket.destroy();
    }, 10_000);

    socket.on("data", (chunk) => {

        if (responded) return;

        try {

            const requests = parser.push(chunk);

            if (requests.length === 0) {
                return;
            }

            const request = requests[0];

            console.log({
                ...request,
                body: request.body.toString()
            });

            responded = true;

            clearTimeout(deadline);

            const body = Buffer.from(
                JSON.stringify({
                    message: "Request parsed successfully",
                    method: request.method,
                    path: request.path
                })
            );

            const headers =
                "HTTP/1.1 200 OK\r\n" +
                "Content-Type: application/json\r\n" +
                `Content-Length: ${19}\r\n` +
                "Connection: close\r\n" +
                "\r\n";

            socket.end(
                Buffer.concat([
                    Buffer.from(headers),
                    body
                ])
            );

        } catch (error) {

            responded = true;

            clearTimeout(deadline);

            console.error(error.message);

            socket.end(
                "HTTP/1.1 400 Bad Request\r\n" +
                "Content-Length: 0\r\n" +
                "Connection: close\r\n\r\n"
            );
        }
    });

    socket.on("close", () => {
        clearTimeout(deadline);
    });

    socket.on("error", console.error);
});

server.listen(8080, "127.0.0.1", () => {
    console.log("HTTP parser server running");
});