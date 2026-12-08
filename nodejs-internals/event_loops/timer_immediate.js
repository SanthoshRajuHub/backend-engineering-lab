
for(let i =0;i<10;i++){
    setTimeout(()=>{
   console.log("Timeout")
},0)

setImmediate(()=>{
    console.log("SetImmediate")
})

console.log("Main")
}
