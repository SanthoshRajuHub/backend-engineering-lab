
const http = require("node:http");
const { performance } = require("node:perf_hooks");

const {
    createTrace,
    measure
} = require("./instrumentation.js");

const {
    authenticate,
    validateRequest
} = require("./middleware.js");

const {
    ticketController
} = require("./controller.js");

const server = http.createServer(async (req, res) => {

    const trace = createTrace();

    let responseStartedAt = null;
    let logged = false;

    res.setHeader("X-Request-ID", trace.requestId);

    function logTrace(outcome) {

        if (logged) return;
        logged = true;

        const end = performance.now();

        console.log({
            requestId: trace.requestId,
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            outcome,

            totalMs: Number(
                (end - trace.startedAt).toFixed(3)
            ),

            responseMs: responseStartedAt === null
                ? null
                : Number(
                    (end - responseStartedAt).toFixed(3)
                )
        });

        console.table(
            trace.stages.map(stage => ({
                name: stage.name,
                startMs: stage.startMs.toFixed(3),
                durationMs: stage.durationMs.toFixed(3),
                status: stage.status
            }))
        );

        const controller = trace.stages.find(
            stage => stage.name === "controller"
        )

        const service = trace.stages.find(
            stage => stage.name === 'service'
        )

        const database = trace.stages.find(
            stage => stage.name === 'database'
        )

        const controllerExclusive = (controller?.durationMs ?? 0)-(service?.durationMs??0)

        const serviceExclusive = (service?.durationMs??0)-(database?.durationMs??0)

        console.log({
            requestId:trace.requestId,
            controllerExclusiveMs:controllerExclusive.toFixed(2),
            serviceExclusiveMs:serviceExclusive.toFixed(2)
        })
    }

    res.once("finish", () => {
        logTrace("finished");
    });

    res.once("close", () => {

        if (!res.writableFinished) {
            logTrace("aborted");
        }
    });

    async function respond(statusCode, data) {

        const body = await measure(
            trace,
            "serialization",
            () => Buffer.from(JSON.stringify(data))
        );

        if (res.destroyed) return;

        responseStartedAt = performance.now();

        res.writeHead(statusCode, {
            "Content-Type": "application/json",
            "Content-Length": body.length
        });

        res.end(body);
    }

    try {

        // Stage 1: Authentication middleware

        await measure(
            trace,
            "authentication",
            () => authenticate(req)
        );

        // Stage 2: Routing

        const id = await measure(
            trace,
            "routing",
            () => {

                const url = new URL(
                    req.url,
                    "http://localhost"
                );

                const match =
                    url.pathname.match(
                        /^\/tickets\/([^/]+)$/
                    );

                if (!match || req.method !== "GET") {

                    const error = new Error("Route not found");

                    error.statusCode = 404;

                    throw error;
                }

                return match[1];
            }
        );

        // Stage 3: Validation middleware

        await measure(
            trace,
            "validation",
            () => validateRequest(id)
        );

        // Stage 4: Controller

        const result = await measure(
            trace,
            "controller",
            () => ticketController(id, trace)
        );

        // Stage 5: Response

        await respond(200, result);

    } catch (error) {

        if (res.destroyed) return;

        if (res.headersSent) {
            res.destroy();
            return;
        }

        await respond(
            error.statusCode ?? 500,
            {
                error: error.statusCode
                    ? error.message
                    : "Internal server error"
            }
        );
    }
});

server.listen(8080, "127.0.0.1", () => {
    console.log("Instrumented API running on port 8080");
});
