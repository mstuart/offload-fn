<div align="center">
  <img
    src="docs/assets/logo.svg"
    alt="offload-fn — Run a function in a Worker thread and get back a promise"
    width="720"
  >
</div>

<p align="center">
  <strong>Run a function in a Worker thread and get back a promise</strong>
</p>

<p align="center">
  <a href="https://github.com/mstuart/offload-fn/actions/workflows/main.yml"
    ><img
      src="https://github.com/mstuart/offload-fn/actions/workflows/main.yml/badge.svg"
      alt="CI"
    ></a
  >
  <a href="LICENSE"
    ><img
      src="https://img.shields.io/badge/license-MIT-blue.svg"
      alt="License: MIT"
    ></a
  >
  <a href="https://www.npmjs.com/package/offload-fn"
    ><img src="https://img.shields.io/npm/v/offload-fn?label=npm" alt="npm"></a
  >
  <a href="https://deepwiki.com/mstuart/offload-fn"
    ><img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki"></a
  >
  <a href="https://socket.dev/npm/package/offload-fn"
    ><img
      src="https://socket.dev/api/badge/npm/package/offload-fn"
      alt="Socket"
    ></a
  >
  <img
    src="https://img.shields.io/badge/node-%E2%89%A520-339933.svg"
    alt="Node 20+"
  >
</p>

---

## Install

```sh
npm install offload-fn
```

## Usage

```js
import offloadFunction from "offload-fn";

const result = await offloadFunction((a, b) => a + b, 2, 3);
//=> 5

// CPU-intensive work
const sum = await offloadFunction((n) => {
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += i;
  }
  return total;
}, 1_000_000);
```

## API

### offloadFunction(function_, ...arguments_)

Returns a `Promise` that resolves with the function's return value.

Serializes the function to a string and runs it inside a `Worker` thread. Arguments and return values must be serializable via the [structured clone algorithm](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm).

Supported built-in values such as `Map`, `Date`, and `Uint8Array` retain their types through structured cloning. Ordinary cloned objects and typed arrays backed by non-shared buffers are separate from the caller's original values, so mutations in the worker do not modify the caller's copies.

#### function_

Type: `Function`

The function to execute in a Worker thread.

#### arguments_

Type: `unknown[]`

Arguments to pass to the function.

### Limitations

- The function **cannot reference closure variables** — it is serialized to a string.
- Arguments must be serializable (structured clone).
- The return value must be serializable (structured clone).

## Related

- [perf-fn](https://github.com/mstuart/perf-fn) - Measure function execution time

## License

MIT
