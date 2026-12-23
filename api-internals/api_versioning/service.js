const { getAllTickets } = require('./database.js')

async function getTickets(){

    const tickets = await getAllTickets()

    // Business Logic here 

    return tickets;
}

module.exports = {
    getTickets
}