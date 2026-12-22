const { error } = require('node:console')
const { performance } = require('node:perf_hooks')


async function sendRequest(id){

    const start = performance.now()

    const response = await fetch(
        "http://localhost:8080/tickets/123",
        {
            headers:{
                Authorization: "Bearer secret-token"
            }
        }
    )

    await response.arrayBuffer()

    const latencyMs = performance.now()-start

    // if(latencyMs>200){
    //     console.warn({
    //         message:"Request Timed out",
    //         status:504,
    //         requestId:id,
    //         latency:latencyMs
    //     })
    // }

    return {
        request:id,
        status:response.status,
        latencyMs:(performance.now()-start).toFixed(2)
    }

}

async function benchmark(concurrency){

    try{

        await sendRequest(0)

    const start = performance.now()


    const requests = [] 

    for(let i=0;i<concurrency;i++){

        requests.push(sendRequest(i+1))
    }

    const results = await Promise.all(requests)


    const total = (performance.now()-start).toFixed(2)

    console.table(results)

    const average = (results.reduce(
        (sum,result)=>sum+Number(result.latencyMs),0
    )/results.length);

    console.log({
        concurrency:concurrency,
        totalMs:total,
        averageLatencyMs:average,
        requestsPerSecond:(concurrency/(total/1000)).toFixed(2)

    })
    } catch(error){
        const err = new Error(error.message)
        err = error.id
        err.status = 504 
        throw err 
    }
}

benchmark(Number(process.argv[2]??10)).catch(console.error)