const { getTicketById } = require('./database.cjs')
const { measure } = require('./instrumentation.js')

async function getTicket(id,trace){

    const ticket = await measure(
        trace,
        "database",
        ()=> getTicketById(id)
        
    )

    if(!ticket){
        
        const error = new Error("Ticket Not Found")

        error.statusCode = 404 

        throw error 
    }

    return ticket 
}

module.exports = {
    getTicket
}