# REST API Design — Node.js

## Objective

The purpose of this implementation is to understand REST API design, HTTP methods, status codes, request-response handling and validation using the native Node.js HTTP module without relying on Express or other frameworks.

## 1. `server.js` — REST API Implementation

I implemented a ticket management REST API using `node:http` and an in-memory Map for storing tickets.

The API follows resource-oriented routing.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/tickets` | Retrieve all tickets |
| POST | `/tickets` | Create a ticket |
| GET | `/tickets/:id` | Retrieve a specific ticket |
| PUT | `/tickets/:id` | Update all editable fields |
| PATCH | `/tickets/:id` | Partially update a ticket |
| DELETE | `/tickets/:id` | Delete a ticket |

I also implemented centralized exception handling, request timeouts, resource validation and status transition restrictions.

### Idempotency

An operation is idempotent when performing it multiple times has the same intended effect as performing it once.

**Idempotency does not mean identical responses. It means identical intended effects on server state.**

For example, deleting a ticket for the first time may return `204 No Content`, while deleting the same ticket again may return `404 Not Found`. However, the intended server state remains the same.

GET, PUT and DELETE are defined as idempotent HTTP methods, whereas POST and PATCH are not inherently idempotent.

## 2. `requestParse.js` — Request Body Parsing

I implemented a reusable function to read and parse incoming JSON request bodies.

The incoming HTTP request is a readable stream. Instead of assuming that the entire body arrives at once, I collect incoming chunks using asynchronous iteration.

```javascript
for await (const chunk of req.iterator({
    destroyOnReturn: false
})) {
    receivedBytes += chunk.length;
    chunks.push(chunk);
}
```

**`for await` suspends the execution of the surrounding async function while waiting for data, not the JavaScript main thread.**


## 3. `responseParse.js` — Standardized API Responses

I implemented reusable functions for sending JSON responses and structured error responses.

- `sendJSON()` — Sends JSON data with the appropriate HTTP status code and headers.
- `sendError()` — Maintains a consistent error response structure.
- `APIError` — A custom error class containing an HTTP status code, application-specific error code and message.

super() - Helps to Intialize The Original Class ( Used In Derived Class)

This separates response construction from business logic and makes centralized error handling easier.

## 4. `validateTicket.js` — Request Validation

I implemented a reusable validation function to validate incoming ticket data before modifying server state.

The validation includes:

- Data types and required fields.
- Title and description length restrictions.
- Allowed status and priority values.
- Rejection of unknown fields.
- Partial validation for PATCH requests.

PUT requires all editable fields, whereas PATCH validates only the supplied fields.

## HTTP Status Codes

| Status | When to use |
| --- | --- |
| 200 OK | Successful retrieval or update |
| 201 Created | Resource successfully created |
| 202 Accepted | Accepted for processing, but not completed |
| 204 No Content | Successful operation without response content |
| 400 Bad Request | Malformed request |
| 401 Unauthorized | Missing or invalid authentication |
| 403 Forbidden | Server refuses the requested operation |
| 404 Not Found | Resource does not exist or is not disclosed |
| 405 Method Not Allowed | Resource does not support the requested method |
| 409 Conflict | Conflict with current resource state |
| 413 Content Too Large | Request exceeds the permitted size |
| 415 Unsupported Media Type | Unsupported request content format |
| 422 Unprocessable Content | Syntactically valid but semantically invalid content |
| 429 Too Many Requests | Rate limit exceeded |
| 500 Internal Server Error | Unexpected server failure |
| 503 Service Unavailable | Server temporarily unable to handle requests |


## Conclusion

Implementing a REST API using the native Node.js HTTP module helped me understand the responsibilities that frameworks such as Express normally handle internally.

This implementation uses in-memory storage and is intended for learning API engineering fundamentals rather than production deployment.