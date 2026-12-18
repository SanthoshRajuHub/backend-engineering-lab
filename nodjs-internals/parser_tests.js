const test = require("node:test");
const assert = require("node:assert/strict");


const HTTPParser = require("./parser.js");

const getRequest =
"GET /users HTTP/1.1\r\n" +
"Host: localhost\r\n\r\n";

test("Parse complete GET request", () => {

const parser = new HTTPParser();

const requests = parser.push(
Buffer.from(getRequest)
);

assert.equal(requests.length, 1);
assert.equal(requests[0].method, "GET");
assert.equal(requests[0].path, "/users");
assert.equal(requests[0].body.length, 0);
});

test("Parse fragmented headers", () => {

const parser = new HTTPParser();

assert.equal(
parser.push(
Buffer.from("GET /users HTTP/1.1\r\n")
).length,
0
);

const requests = parser.push(
Buffer.from("Host: localhost\r\n\r\n")
);

assert.equal(requests.length, 1);
});

test("Parse fragmented body", () => {

const parser = new HTTPParser();

const first = Buffer.from(
"POST /users HTTP/1.1\r\n" +
"Host: localhost\r\n" +
"Content-Length: 19\r\n\r\n" +
'{"name":'
);

assert.equal(parser.push(first).length, 0);

const requests = parser.push(
Buffer.from('"Santhosh"}')
);

assert.equal(requests.length, 1);

assert.equal(
requests[0].body.toString(),
'{"name":"Santhosh"}'
);
});

test("Parse multiple combined requests", () => {

const parser = new HTTPParser();

const requests = parser.push(
Buffer.from(getRequest + getRequest)
);

assert.equal(requests.length, 2);
});

test("Preserve incomplete next request", () => {

const parser = new HTTPParser();

const first = parser.push(
Buffer.from(getRequest + "GET /tickets")
);

assert.equal(first.length, 1);

const second = parser.push(
Buffer.from(
" HTTP/1.1\r\nHost: localhost\r\n\r\n"
)
);

assert.equal(second.length, 1);
assert.equal(second[0].path, "/tickets");
});

test("Handle UTF-8 body correctly", () => {

const parser = new HTTPParser();

const body = Buffer.from("Hello 😀");

const headers = Buffer.from(
"POST /users HTTP/1.1\r\n" +
"Host: localhost\r\n" +
`Content-Length: ${body.byteLength}\r\n\r\n`
);

const raw = Buffer.concat([headers, body]);

// Split inside the multibyte emoji.
const first = parser.push(
raw.subarray(0, raw.length - 2)
);

assert.equal(first.length, 0);

const requests = parser.push(
raw.subarray(raw.length - 2)
);

assert.equal(requests.length, 1);
assert.equal(requests[0].body.length, 10);

assert.equal(
requests[0].body.toString(),
"Hello 😀"
);
});

test("Reject negative Content-Length", () => {

const parser = new HTTPParser();

assert.throws(() => {
parser.push(Buffer.from(
"POST / HTTP/1.1\r\n" +
"Host: localhost\r\n" +
"Content-Length: -5\r\n\r\n"
));
}, /Invalid Content-Length/);
});

test("Reject duplicate Content-Length", () => {

const parser = new HTTPParser();

assert.throws(() => {
parser.push(Buffer.from(
"POST / HTTP/1.1\r\n" +
"Host: localhost\r\n" +
"Content-Length: 10\r\n" +
"Content-Length: 20\r\n\r\n"
));
}, /Duplicate header/);
});

test("Reject unsupported transfer encoding", () => {

const parser = new HTTPParser();

assert.throws(() => {
parser.push(Buffer.from(
"POST / HTTP/1.1\r\n" +
"Host: localhost\r\n" +
"Transfer-Encoding: chunked\r\n\r\n"
));
}, /Unsupported Transfer-Encoding/);
});

test("Reject oversized body", () => {

const parser = new HTTPParser();

assert.throws(() => {
parser.push(Buffer.from(
"POST / HTTP/1.1\r\n" +
"Host: localhost\r\n" +
"Content-Length: 99999999\r\n\r\n"
));
}, /Body too large/);
});

test("Reject oversized incomplete headers", () => {

const parser = new HTTPParser();

assert.throws(() => {
parser.push(Buffer.alloc(20 * 1024, 65));
}, /Headers too large/);
});

test("Parse request split at every byte boundary", () => {

const raw = Buffer.from(getRequest);

for (let i = 1; i < raw.length; i++) {

const parser = new HTTPParser();

const first = parser.push(
raw.subarray(0, i)
);

const second = parser.push(
raw.subarray(i)
);

assert.equal(
first.length + second.length,
1
);
}
});