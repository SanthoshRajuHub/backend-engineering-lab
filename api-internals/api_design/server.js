import { sendJSON , sendError} from "./responseParse.js"
import readJSON from "./requestParse.js"
import validateTicket from "./validateTicket.js";
import { APIError } from "./responseParse.js";
import http from 'node:http'
import { randomUUID } from 'node:crypto'
const tickets = new Map();

async function handleRequest(req, res) {

    const url = new URL(
        req.url,
        "http://localhost"
    );

    const method = req.method;
    const path = url.pathname;
    const status = url.searchParams.get("status")

    // Collection resource
    if (path === "/tickets") {

        if (method === "GET") {

          let   data = [...tickets.values()]
            
           if(status==="OPEN"){

            data = data.filter(ticket => ticket.status===status)

           }

            return sendJSON(res, 200, {
                data
            });
        }

        if (method === "POST") {

            const data = await readJSON(req);

            validateTicket(data);

            const now = new Date().toISOString();

            const ticket = {
                id: randomUUID(),
                title: data.title,
                description: data.description,
                status: data.status,
                priority: data.priority,
                createdAt: now,
                updatedAt: now
            };

            tickets.set(ticket.id, ticket);

            return sendJSON(
                res,
                201,
                { data: ticket },
                {
                    Location: `/tickets/${ticket.id}`
                }
            );
        }

        res.setHeader("Allow", "GET, POST");

        return sendError(
            res,
            405,
            "METHOD_NOT_ALLOWED",
            "Method not supported"
        );
    }

    // Individual resource
    const match = path.match(/^\/tickets\/([^/]+)$/);

    if (match) {

        const id = match[1];

        if (!["GET", "PUT", "PATCH", "DELETE"]
            .includes(method)) {

            res.setHeader(
                "Allow",
                "GET, PUT, PATCH, DELETE"
            );

            return sendError(
                res,
                405,
                "METHOD_NOT_ALLOWED",
                "Method not supported"
            );
        } 

        if (method === "GET") {

            const ticket = tickets.get(id);

            if (!ticket) {
                return sendError(
                    res,
                    404,
                    "TICKET_NOT_FOUND",
                    "Ticket does not exist"
                );
            }

            return sendJSON(res, 200, {
                data: ticket
            });
        }

        if (method === "PUT" || method === "PATCH") {

            const data = await readJSON(req);

            validateTicket(data, method === "PATCH");

            // Read current state after the await.
            const ticket = tickets.get(id);

            if (!ticket) {
                return sendError(
                    res,
                    404,
                    "TICKET_NOT_FOUND",
                    "Ticket does not exist"
                );
            }

            if(ticket.status === "CLOSED" && data.status === "OPEN"){
                return sendError(
                    res,
                    409,
                    "CONFLICT",
                    "Conflict With Current Changes (This Transition Not Allowed"
                )
            }

            const updatedTicket = {
                ...ticket,
                ...data,
                updatedAt: new Date().toISOString()
            };

            tickets.set(id, updatedTicket);

            return sendJSON(res, 200, {
                data: updatedTicket
            });
        }

        if (method === "DELETE") {

            if (!tickets.delete(id)) {
                return sendError(
                    res,
                    404,
                    "TICKET_NOT_FOUND",
                    "Ticket does not exist"
                );
            }

            res.writeHead(204);

            return res.end();
        }
    }

    return sendError(
        res,
        404,
        "ROUTE_NOT_FOUND",
        "Endpoint does not exist"
    );
}

const server = http.createServer(async (req, res) => {

    try {

        await handleRequest(req, res);

    } catch (error) {

        if (res.headersSent) {
            res.destroy();
            return;
        }

        res.setHeader("Connection", "close");

        if (error instanceof APIError) {

            return sendError(
                res,
                error.status,
                error.code,
                error.message
            );
        }

        console.error(error);

        return sendError(
            res,
            500,
            "INTERNAL_SERVER_ERROR",
            "An unexpected error occurred"
        );
    }
});

server.requestTimeout = 30_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;

server.listen(8080, "127.0.0.1", () => {
    console.log("REST API running on port 8080");
});
