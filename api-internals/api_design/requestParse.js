import { APIError } from "./responseParse.js";

export default async function readJSON(req) {

    const contentType = req.headers["content-type"]
        ?.split(";")[0].trim().toLowerCase();

    if (contentType !== "application/json") {
        throw new APIError(
            415,
            "UNSUPPORTED_MEDIA_TYPE",
            "Expected application/json"
        );
    }

    const chunks = [];
    let receivedBytes = 0;

    const MAX_BODY_SIZE = 64 * 1024;

    for await (const chunk of req.iterator({
        destroyOnReturn: false
    })) {

        receivedBytes += chunk.length;

        if (receivedBytes > MAX_BODY_SIZE) {
            throw new APIError(
                413,
                "BODY_TOO_LARGE",
                "Maximum body size is 64 KiB"
            );
        }

        chunks.push(chunk);
    }

    const body = Buffer.concat(
        chunks,
        receivedBytes
    );

    try {
        return JSON.parse(body.toString("utf8"));
    } catch {
        throw new APIError(
            400,
            "INVALID_JSON",
            "Request body contains invalid JSON"
        );
    }
}