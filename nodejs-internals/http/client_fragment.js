const net = require("node:net");

const client = net.createConnection({
    host: "127.0.0.1",
    port: 8080
});

client.on("connect", () => {

    client.write(
        "POST /users HTTP/1.1\r\n"
    );

    setTimeout(() => {
        client.write(
            "Host: localhost\r\n" +
            "Content-Length: 19\r\n\r\n"
        );
    }, 500);

    setTimeout(() => {
        client.write('{"name":');
    }, 1000);

    setTimeout(() => {
        client.write('"Santhosh"}');
    }, 1500);
});

client.on("data", (chunk) => {
    console.log(chunk.toString());
});

client.on("error", console.error);