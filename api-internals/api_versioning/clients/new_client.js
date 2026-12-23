async function main(){

    const response = await fetch('http://localhost:8080/api/v2/tickets')

    if(!response.ok){
        throw new Error(`HTTP:${response.status}`)
    }

    const result = await response.json();

    console.log("Total Tickets:",result.meta.total)

    result.data.forEach(ticket=>{
       
        console.log({
            title:ticket.title,
            reporter:ticket.reporter.name,
            priority:ticket.priority
        })

    })
}

main().catch(error=>{
    console.error(error)
})