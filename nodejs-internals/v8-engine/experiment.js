function add(a, b) {
    return a + b;
}

let result = 0;

for (let i = 0; i < 1_000_000; i++) {
    result += add(i, i + 1);
}

console.log(result);
