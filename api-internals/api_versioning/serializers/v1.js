function SerializeV1Tickets(tickets){

    return tickets.map(ticket=>({
        id:ticket.id,
        title:ticket.title,
        status:ticket.status,
        reporterName:ticket.reporterName,
        priority:ticket.priority
    }))
}

module.exports = {
    SerializeV1Tickets
}