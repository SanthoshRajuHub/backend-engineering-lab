const HTTPParser = require("./parser.js");

const parser = new HTTPParser();

const request1 =
    "GET /users HTTP/1.1\r\n" +
    "Host: localhost\r\n\r\n";

const request2 =
    "GET /tickets HTTP/1.1\r\n" +
    "Host: localhost\r\n\r\n";

const combined = Buffer.from(
    request1 + request2
);

const requests = parser.push(combined);

console.log(requests);
console.log("Total requests:", requests.length);