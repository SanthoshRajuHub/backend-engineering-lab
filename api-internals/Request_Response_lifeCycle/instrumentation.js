const { performance } = require('node:perf_hooks')
const { randomUUID } = require('node:crypto')

function createTrace(){

    return {
        requestId:randomUUID(),
        startedAt:performance.now(),
        stages:[]
    }
}

async function measure(trace,name,operation){

    const start = performance.now()

    const  stage = {
            name,
            startMs:start - trace.startedAt,
            durationMs:0,
            status:'running'
        }

    trace.stages.push(stage)

    try {
       const result =  await operation();

       stage.status = "success"

       return result 
    } catch(err){

        stage.status="error"

        throw err
    }

    finally{
        stage.durationMs = performance.now()-start
    }
}

module.exports = {
    measure,
    createTrace
}