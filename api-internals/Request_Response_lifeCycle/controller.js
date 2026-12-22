const { getTicket } = require('./service.cjs')
const { measure } = require('./instrumentation.js')

async function ticketController(id,trace){

    const ticket = await measure(
        trace,
        "service",
        ()=>getTicket(id,trace)
    )

   

    return {
        data:ticket
    }
}

module.exports = {
    ticketController
}
