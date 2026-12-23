const tickets = [
    {
        id:"123",
        title:"Payment Failed",
        status:"OPEN",
        reporterName:"Santhosh",
        priority:"HIGH"
    },
    {
        id:"124",
        title:"Money Not Added",
        status:"OPEN",
        reporterName:"Raju",
        priority:"MEDIUM"
    }
]

function getAllTickets(){
    return tickets
}

module.exports = {
    getAllTickets
}