
function sendJSON(res, status, data, headers = {}) {

    const body = Buffer.from(JSON.stringify(data));

    res.writeHead(status, {
        "Content-Type": "application/json",
        "Content-Length": body.length,
        ...headers
    });

    res.end(body);
}

function sendError(res, status, code, message) {

    sendJSON(res, status, {
        error: {
            code,
            message
        }
    });
}

class APIError extends Error {

    constructor(status, code, message) {

        super(message);

        this.status = status;
        this.code = code;
    }
}

export { sendJSON , sendError , APIError }