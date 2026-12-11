const arrayBuffer = new ArrayBuffer(3);
const view = new Uint8Array(arrayBuffer)


view[0]=65;
view[1]=66;
view[2]=67;

const buffer = Buffer.from(arrayBuffer)

buffer[0]=67;

console.log(view)

console.log(buffer.toString())