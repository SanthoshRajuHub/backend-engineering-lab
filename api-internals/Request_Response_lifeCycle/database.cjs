const { setTimeout: sleep } = require('node:timers/promises')

const { performance } = require("node:perf_hooks");

function blockCPU(ms) {

    const start = performance.now();

    while (performance.now() - start < ms) {
        // Intentionally occupy the main thread.
    }
}

const tickets = new Map([
    ["123",{
        id:"123",
        title:"Payment Failed",
        status:"OPEN",
        priority:"HIGH"
    }]
])

async function getTicketById(id){

    const delay = Number(process.env.DB_DELAY ?? 1000)

    // blockCPU(delay);
     await sleep(delay)

    return tickets.get(id)?? null
}

module.exports = {
    getTicketById
}