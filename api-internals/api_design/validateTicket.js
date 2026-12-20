import { APIError } from "./responseParse.js";

function validateTicket(data, partial = false) {

    if (
        data === null ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        throw new APIError(
            422,
            "INVALID_TICKET",
            "Expected a JSON object"
        );
    }

    const validators = {
        title: value =>
            typeof value === "string" &&
            value.trim().length > 0 &&
            value.length <= 200,

        description: value =>
            typeof value === "string" &&
            value.length <= 5000,

        status: value =>
            ["OPEN", "INPROGRESS", "CLOSED"]
                .includes(value),

        priority: value =>
            ["HIGH", "MEDIUM", "LOW"]
                .includes(value)
    };

    for (const key of Object.keys(data)) {

        if (!Object.hasOwn(validators, key)) {
            throw new APIError(
                422,
                "UNKNOWN_FIELD",
                `Unknown field: ${key}`
            );
        }
    }

    for (const [key, validate] of
        Object.entries(validators)) {

        if (partial && !Object.hasOwn(data, key)) {
            continue;
        }

        if (!validate(data[key])) {
            throw new APIError(
                422,
                "INVALID_FIELD",
                `Invalid field: ${key}`
            );
        }
    }
}

export default validateTicket