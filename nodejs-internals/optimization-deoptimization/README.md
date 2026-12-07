# V8 Optimization and Deoptimization (Deoptimization.js)

## Objective

The objective of this experiment is to understand how V8 dynamically optimizes JavaScript functions based on runtime type feedback and deoptimizes them when previously established assumptions become invalid.

Using `deoptimization.js`, we observe:

- Runtime type feedback
- Hot function detection
- Maglev and TurboFan optimization
- On-Stack Replacement (OSR)
- Speculative optimization
- Eager deoptimization
- Dynamic type handling

## Running the Experiment

Using the locally compiled Node.js binary:

```bash
./out/Release/node --trace-opt --trace-deopt node_exp/deoptimization.js
```

### V8 Flags

| Flag | Description |
|---|---|
| `--trace-opt` | Displays function optimization and compilation events. |
| `--trace-deopt` | Displays deoptimization events and their reasons. |

## How the Experiment Works

The experiment repeatedly executes an `add()` function with integer arguments, allowing V8 to collect runtime type feedback and identify the function as hot.

After optimization, the function receives different argument types, including floating-point numbers, strings, and mixed types.

This demonstrates how V8 responds when runtime inputs violate its optimization assumptions.

## Optimization Lifecycle

```text
JavaScript Function
        |
        v
Initial Execution
        |
        v
Runtime Type Feedback
        |
        v
Function Becomes Hot
        |
        v
Maglev Optimization
        |
        v
TurboFan Optimization
        |
        v
Speculative Assumptions
        |
        v
Unexpected Input Type
        |
        v
Guard Failure
        |
        v
Deoptimization
        |
        v
Resume Unoptimized Execution
```

## Observed Terminal Output

The following trace excerpts omit memory addresses and internal identifiers for readability.

### 1. Hot Function Detection

```text
[marking ... JSFunction add ...
for optimization to MAGLEV,
reason: hot and stable]
```

V8 identifies the `add()` function as a frequently executed function with sufficiently stable runtime feedback.

This makes the function a candidate for optimization.

### 2. Maglev Compilation

```text
[compiling method ... JSFunction add ...
(target MAGLEV)]

[completed compiling ... JSFunction add ...
(target MAGLEV) - took 0.000, 5.117, 0.001 ms]
```

Maglev compiles the function into optimized machine code using the available runtime feedback.

Maglev provides a balance between compilation cost and execution performance.

### 3. TurboFan Compilation

```text
[marking ... JSFunction add ...
for optimization to TURBOFAN_JS,
reason: hot and stable]

[compiling method ... JSFunction add ...
(target TURBOFAN_JS)]

[completed compiling ... JSFunction add ...
(target TURBOFAN_JS)
- took 0.193, 13.678, 0.003 ms]

[completed optimizing ... JSFunction add ...
(target TURBOFAN_JS)]
```

As the function continues to execute, V8 selects TurboFan for further optimization.

TurboFan can generate specialized machine code based on assumptions derived from runtime type feedback.

### 4. On-Stack Replacement (OSR)

```text
[compiling method ...
(target MAGLEV) OSR]

[compiling method ...
(target TURBOFAN_JS) OSR]

[completed optimizing ...
(target TURBOFAN_JS) OSR]
```

On-Stack Replacement allows V8 to transition an already executing function into optimized code without waiting for the function to return and be called again.

This is particularly useful for long-running loops.

The observed OSR events belong to an unnamed function in the trace, rather than the `add()` function itself.

### 5. Insufficient Type Feedback

```text
[bailout
(kind: deopt-eager,
reason: Insufficient type feedback for generic global access):
begin. deoptimizing ... <Code MAGLEV>]
```

V8 encounters a global access operation for which the available runtime feedback is insufficient to continue executing the optimized code.

Consequently, it deoptimizes the affected function.

This event belongs to the unnamed function and is separate from the subsequent deoptimization of `add()`.

### 6. Integer Execution

```text
Integer result: 129493856
```

The integer workload completes successfully.

Repeated integer inputs provide V8 with runtime feedback that allows it to specialize the addition operation.

### 7. Deoptimization — Not a Smi

```text
[bailout
(kind: deopt-eager,
reason: not a Smi):
begin. deoptimizing ... JSFunction add ...
<Code TURBOFAN_JS>]
```

This is the primary deoptimization event observed in the experiment.

Smi stands for Small Integer. It is an internal V8 representation used for integers within a supported range.

During optimization, V8 specialized the function using assumptions about its operands.

When an operand does not satisfy the expected Smi representation, the corresponding runtime guard fails.

V8 deoptimizes the TurboFan-compiled function and resumes execution through a less specialized execution path.

### 8. Execution After Deoptimization

```text
Float: 4
String: HelloWorld
Mixed: 1020
```

Despite deoptimization, the function continues to produce valid JavaScript results.

| Input category | Output | Behavior |
|---|---|---|
| Integer | `129493856` | Numeric addition |
| Floating-point | `4` | Numeric addition |
| String | `HelloWorld` | String concatenation |
| Mixed | `1020` | String coercion and concatenation |

Deoptimization is not an execution error. It is a mechanism that allows V8 to preserve JavaScript semantics when speculative optimization assumptions fail.

## Compilation Times

The following compilation timings were recorded in the terminal trace for the `add()` function.

| Compiler | Reported timing components |
|---|---|
| Maglev | 0.000, 5.117, 0.001 ms |
| TurboFan | 0.193, 13.678, 0.003 ms |

These values represent compilation timing components reported by V8, not the execution time of the JavaScript function.

They should not be treated as a general performance comparison between the two compilers.

## Speculative Optimization

JavaScript is dynamically typed. V8 cannot always determine the types of function arguments before execution.

Instead, V8 collects runtime feedback and uses it to make speculative optimization decisions.

For example:

```javascript
function add(a, b) {
    return a + b;
}
```

If this function repeatedly receives small integers, V8 may generate specialized machine code for integer addition.

However, JavaScript also permits floating-point addition and string concatenation using the same operator.

V8 therefore inserts runtime guards to validate its optimization assumptions.

When a guard fails, deoptimization allows execution to continue without violating JavaScript semantics.

## Key Observations

- Frequently executed functions can become candidates for optimization.
- V8 uses runtime feedback to generate specialized machine code.
- The `add()` function was observed being compiled by both Maglev and TurboFan.
- OSR allows optimization during an active function invocation.
- Unexpected operand representations can invalidate optimization assumptions.
- The `not a Smi` bailout demonstrates a failed representation guard.
- Deoptimization preserves JavaScript correctness.
- Deoptimization is a normal part of speculative JIT compilation.

## Practical Implications

In performance-sensitive JavaScript applications, maintaining consistent operand types and predictable execution patterns can help V8 generate stable optimized code.

However, developers should not introduce unnecessary restrictions or complexity solely to avoid deoptimization.

Profiling and benchmarking should be used to determine whether deoptimization has a measurable impact on application performance.

## Conclusion

This experiment demonstrates that V8 does not simply compile JavaScript once and execute it.

It continuously adapts its execution strategy based on runtime behavior.

The observed transition from Maglev to TurboFan, followed by a `not a Smi` bailout, demonstrates the speculative nature of V8 optimization.

When an optimization assumption becomes invalid, V8 deoptimizes the affected code while preserving correct JavaScript execution.

## Limitations

- Optimization decisions depend on the V8 version and runtime configuration.
- Compilation timings may vary across executions and hardware.
- Trace output confirms optimization and deoptimization events but does not quantify their overall performance impact.
- The exact internal guard implementation requires further inspection of generated machine code.

## References

- [V8 — Maglev](https://v8.dev/blog/maglev)
- [V8 — Sparkplug](https://v8.dev/blog/sparkplug)
- [V8 — TurboFan](https://v8.dev/docs/turbofan)
- [V8 Source Code](https://github.com/v8/v8)
- [Node.js Source Code](https://github.com/nodejs/node)
