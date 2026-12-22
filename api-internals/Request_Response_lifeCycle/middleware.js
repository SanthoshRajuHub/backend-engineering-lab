const { setTimeout : sleep } = require('node:timers/promises')

async function authenticate(req){

    await sleep(1000)

    if(req.headers.authorization !== "Bearer secret-token") {

        const error = new Error('Unauthorized')

        error.statusCode = 401;

        throw error
    }

    return {
        id:"123",
        role:"OWNER"
    }

}

 function validateRequest(id){

    if(!id || !/^\d+$/.test(id)) {

        const error = new Error("Invalid Ticket Id")

        error.statusCode = 400 ;

        throw error 
    }

}

module.exports = {
    authenticate,
    validateRequest
}