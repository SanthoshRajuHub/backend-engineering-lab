
const { performance } = require("node:perf_hooks");

function benchmark(name,allocate){
    const start = performance.now()

    for(let i=0;i<1000_000;i++){
        allocate()
    }

    console.log(
        name,
        (performance.now()-start).toFixed(2),
        "ms"
    )
}

benchmark("alloc",()=>{
    Buffer.alloc(8192)
})

benchmark("unsafe Alloc:",()=>{
    Buffer.allocUnsafe(8192)
})


