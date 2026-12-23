function SerializeV2Tickets(tickets){

    return {
        data: tickets.map(ticket =>({
            id:ticket.id,
            title:ticket.title,
            status:ticket.status,

            reporter:{
                name:ticket.reporterName
            },
            priority:ticket.priority
        })),
        
        meta:{
            total:tickets.length
        }
    }
}

module.exports ={
    SerializeV2Tickets
}