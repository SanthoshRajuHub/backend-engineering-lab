# V8 Execution Pipeline — Performance Benchmark. (BenchMark.js)

## Objective

The objective of this experiment is to understand how different execution tiers of the V8 JavaScript engine affect JavaScript execution performance.

Using `benchmark.js`, we measure execution time across different iteration counts while enabling or restricting V8's compilation tiers.

## V8 Execution Tiers

| Execution tier | Description |
|---|---|
| Ignition | Interpreter that executes JavaScript bytecode. |
| Sparkplug | Baseline compiler that generates machine code from bytecode with minimal optimization. |
| Maglev | Mid-tier optimizing compiler that balances compilation cost and execution performance. |
| TurboFan | High-tier optimizing compiler designed to generate highly optimized machine code. |

The simplified V8 execution pipeline:

```text
JavaScript Source Code
         |
         v
       Parser
         |
         v
      Bytecode
         |
         v
      Ignition
         |
         v
      Sparkplug
         |
         v
       Maglev
         |
         v
      TurboFan
```

Not every function necessarily passes through every execution tier. V8 dynamically makes tiering decisions based on runtime feedback and execution patterns.

## Run with Different V8 Configurations

| Configuration | Command |
|---|---|
| Ignition — No JIT | `node --jitless benchmark.js` |
| Up to Sparkplug | `node --max-opt=1 benchmark.js` |
| Up to Maglev | `node --maglev --max-opt=2 benchmark.js` |
| Full tiering with Maglev enabled | `node --maglev benchmark.js` |
| Default configuration using locally built Node.js | `./out/Release/node benchmark.js` |

To perform the experiment using a locally compiled Node.js binary, replace `node` with `./out/Release/node` in the above commands.

For example:

```bash
./out/Release/node --jitless benchmark.js

./out/Release/node --max-opt=1 benchmark.js

./out/Release/node --maglev --max-opt=2 benchmark.js

./out/Release/node --maglev benchmark.js
```

## Benchmark Results

All execution times are measured in milliseconds (ms).

| Iterations | Ignition | Sparkplug | Maglev | Full JIT |
|---:|---:|---:|---:|---:|
| 1,000 | 0.241 | 0.057 | 0.067 | 0.094 |
| 10,000 | 0.398 | 0.181 | 0.179 | 0.179 |
| 100,000 | 4.505 | 1.737 | 1.561 | 2.883 |
| 1,000,000 | 41.401 | 17.890 | 2.666 | 1.404 |
| 10,000,000 | 404.525 | 190.749 | 12.418 | 16.310 |

## Performance Comparison

For 10 million iterations:

| Configuration | Execution time | Speedup over Ignition |
|---|---:|---:|
| Ignition | 404.525 ms | 1.00x |
| Sparkplug | 190.749 ms | 2.12x |
| Maglev | 12.418 ms | 32.58x |
| Full JIT | 16.310 ms | 24.80x |

## Observations

### 1. Ignition

Execution time increases approximately linearly as the iteration count grows.

Without JIT compilation, V8 relies on bytecode interpretation rather than generating optimized machine code for the JavaScript workload.

### 2. Sparkplug

Sparkplug demonstrates a significant performance improvement over Ignition by compiling bytecode into native machine code.

For 10 million iterations, the Sparkplug configuration is approximately 2.12 times faster than Ignition.

### 3. Maglev

Maglev demonstrates substantial performance improvements for larger workloads.

For 10 million iterations, the Maglev configuration is approximately 32.58 times faster than Ignition.

### 4. Full JIT Compilation

The full JIT configuration achieves the lowest measured execution time for 1 million iterations.

However, for 10 million iterations, the Maglev configuration performs better than the full JIT configuration in this experiment.

This difference could be influenced by:

- Compilation overhead
- Optimization thresholds
- Runtime type feedback
- On-stack replacement (OSR)
- Deoptimization
- Benchmark warm-up
- System-level performance variations

Further profiling is required to identify the exact reason.

## Conclusion

This experiment demonstrates the significant impact of JIT compilation on JavaScript execution performance.

For 10 million iterations, the full JIT configuration achieves approximately a 24.80x speedup over Ignition, while the Maglev configuration achieves approximately a 32.58x speedup.

A higher optimization tier does not necessarily guarantee better measured performance for every workload. Compilation cost, runtime behavior, and workload characteristics also influence overall execution time.

## Benchmark Limitations

- Results are specific to the tested workload and execution environment.
- V8 flags and tiering behavior may vary across Node.js versions.
- Enabling an execution tier does not guarantee that a function reaches that tier.
- Multiple benchmark runs and median execution times are recommended for more reliable comparisons.
- Optimization traces are required to confirm actual tier transitions.

## References

- [V8 — Ignition](https://v8.dev/docs/ignition)
- [V8 — Sparkplug](https://v8.dev/blog/sparkplug)
- [V8 — Maglev](https://v8.dev/blog/maglev)
- [Node.js Source Code](https://github.com/nodejs/node)
