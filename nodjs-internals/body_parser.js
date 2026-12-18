function bodyParser(raw, content_length) {

    const index = raw.indexOf('\r\n\r\n');

    const bodyStart = index + 4;

    const requestEnd = bodyStart + content_length;

    console.log(requestEnd);

    const body = raw.subarray(bodyStart, requestEnd);

    console.log(body);

    return body.toString();
}

console.log(bodyParser(Buffer.from(
    "POST /users HTTP/1.1\r\n" +
    "Host: localhost:8080\r\n" +
    "Content-Length: 19\r\n" +
    "\r\n" +
    '{"name":"Santhosh"}' +
    "POST /users HTTP/1.1\r\n" +
    "Host: localhost:8080\r\n" +
    "Content-Length: 19\r\n"
), 19));