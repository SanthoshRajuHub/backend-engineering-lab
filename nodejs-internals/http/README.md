# HTTP Internals and Request Parser from Scratch

## Objective

The purpose of these experiments is to understand how HTTP works on top of TCP, how browsers communicate with servers, and how raw TCP data is converted into structured HTTP requests.

I implemented a basic HTTP/1.1 request parser using Node.js without using the built-in HTTP module or Express.

## HTTP Fundamentals

HTTP (Hypertext Transfer Protocol) is an application-layer protocol used for communication between clients and servers.

**HTTP statelessness** means that the protocol does not inherently maintain application session state between requests.

HTTP/1.1 uses TCP as its underlying transport protocol. TCP provides an ordered stream of bytes, while HTTP defines how those bytes should be interpreted as requests and responses.

## 1. `http_server.js` — Understanding Raw HTTP Requests

I created a TCP server using the `node:net` module and inspected the raw data received from the browser.

I observed the raw Buffer, decoded string, escaped representation and number of bytes received.

This helped me understand that an HTTP request is ultimately transmitted as bytes over a TCP connection.

The server itself does not understand HTTP unless the incoming data is parsed according to the HTTP protocol.

## 2. `response_http_server.js` — Constructing HTTP Responses

In this experiment, I manually constructed an HTTP response containing a status line, headers and a response body.

```http
HTTP/1.1 200 OK
Content-Type: text/plain
Content-Length: 5
Connection: close

Hello World!
```

**Content-Length** specifies the size of the HTTP message body in bytes.

When I intentionally limited `Content-Length` to 5 while sending a larger response body, I understood how the browser's built-in HTTP parser interprets the incoming data based on the declared length.

The browser treats the first five bytes (`Hello`) as the declared response body. The remaining bytes are unexpected data and may be discarded or cause a protocol error.

This helped me understand HTTP message framing and the importance of providing the correct body length.

```javascript
Buffer.byteLength(body)
```

## 3. `request_parser.js` — Parsing the Request Line

I implemented a simple parser to extract the HTTP method, path and protocol version from the request line.

```http
POST /users HTTP/1.1
```

The request line contains three components:

- Method: `POST`
- Path: `/users`
- Version: `HTTP/1.1`

I also added basic validation to reject incorrectly formatted request lines.

## 4. `header_parser.js` — Parsing HTTP Headers

HTTP headers provide additional information about the request or response.

```http
Host: localhost:8080
Content-Type: application/json
Content-Length: 19
```

I implemented a header parser that separates header names and values using the first colon.

Header names are converted to lowercase because HTTP header names are case-insensitive.

I also used `Object.create(null)` to create a header object without inherited prototype properties.

## 5. `body_parser.js` — Parsing the Request Body

The HTTP headers and body are separated by the sequence:

```javascript
"\r\n\r\n"
```

I used this delimiter to identify where the request body begins and used `Content-Length` to determine where it ends.

```javascript
const bodyStart = index + 4;
const requestEnd = bodyStart + contentLength;

const body = raw.subarray(bodyStart, requestEnd);
```

This helped me understand how an HTTP parser identifies message boundaries even when multiple requests are present in the same TCP byte stream.

Content-Length represents bytes, not the number of JavaScript string characters.

## 6. `parser.js` — HTTP Parser Using a Finite-State Machine

A finite-state machine is a computational model in which a system has a defined set of states and transitions between those states based on input.

I implemented an HTTP parser using two states:

| State | Responsibility |
|---|---|
| `HEADERS` | Wait for complete headers and parse the request line and headers. |
| `BODY` | Wait until the required number of body bytes is available. |

### Parser Flow

```text
Incoming TCP Chunk
        |
        v
 Append to Buffer
        |
        v
     HEADERS
        |
  Complete Headers
        |
        v
       BODY
        |
  Complete Body
        |
        v
  Emit Parsed Request
        |
        v
  Return to HEADERS
```

TCP does not preserve application-level message boundaries. A single HTTP request may arrive across multiple chunks, or multiple HTTP requests may arrive in a single chunk.

The parser maintains its internal buffer and state between incoming chunks to handle these situations.

### Validations Implemented

- Invalid request lines and headers.
- Missing Host header.
- Duplicate headers.
- Invalid Content-Length.
- Unsupported Transfer-Encoding and Expect headers.
- Maximum header size of 16 KiB.
- Maximum body size of 1 MiB.
- Preventing parser reuse after a parsing failure.

I also used independent Buffer copies to avoid unnecessarily retaining larger underlying memory allocations.

## 7. `client_fragment.js` — Fragmented HTTP Requests

I created a TCP client that sends a single HTTP request in multiple parts with different time intervals.

The request line, headers and body are sent separately.

This experiment helped me understand why a server cannot assume that every `data` event contains a complete HTTP request.

The parser must preserve incomplete data and wait for the remaining bytes before producing a complete request.

## 8. `combined_client.js` — Multiple Requests in a Single Buffer

In this experiment, I combined two HTTP requests into a single Buffer and passed it directly to the parser.

```text
GET /users HTTP/1.1
        +
GET /tickets HTTP/1.1
        |
        v
   Single Buffer
        |
        v
    HTTP Parser
        |
        v
 Two Parsed Requests
```

The parser is designed to extract complete requests and preserve any remaining incomplete data for subsequent parsing.

This demonstrates why HTTP message boundaries must be determined by the protocol rather than TCP chunk boundaries.

## 9. `server_parser.js` — Integrating the Parser with a TCP Server

I integrated my custom HTTP parser with a TCP server using `net.createServer()`.

Each client connection receives its own parser instance to maintain independent parsing state.

The server waits for a complete request, processes it and constructs an HTTP response manually.

It also implements:

- A 10-second absolute request deadline.
- `200 OK` responses for successfully parsed requests.
- `400 Bad Request` responses for parsing errors.
- Connection cleanup and error handling.

The server currently responds to the first parsed request and closes the connection.

I also experimented with manually changing the response Content-Length to understand how HTTP clients interpret response bodies.

## 10. `parser_tests.js` — Testing the HTTP Parser

I used the built-in `node:test` and `node:assert/strict` modules to write automated tests for the parser.

The test cases cover:

- Complete GET requests.
- Fragmented headers and bodies.
- Multiple combined requests.
- Incomplete subsequent requests.
- UTF-8 and multibyte characters.
- Negative and duplicate Content-Length headers.
- Unsupported Transfer-Encoding.
- Oversized headers and bodies.
- Requests split at every possible byte boundary.


## Conclusion
 I understood how HTTP communication works internally and how a server converts raw TCP bytes into structured HTTP requests.

Implementing the parser from scratch helped me understand the responsibilities that Node.js's built-in HTTP module normally handles for us.