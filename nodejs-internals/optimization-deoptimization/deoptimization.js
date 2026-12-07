function add(a, b) {
    return a + b;
}

let result = 0;

// Warm up with integers
for (let i = 0; i < 1_000_000; i++) {
    result += add(i & 255, 2);
}

console.log("Integer result:", result);

// Introduce different input types
console.log("Float:", add(1.5, 2.5));

console.log("String:", add("Hello", "World"));

console.log("Mixed:", add(10, "20"));

console.log("Boolean:", add(true, false));
