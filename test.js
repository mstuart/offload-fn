import test from "ava";
import offloadFunction from "./index.js";

test("executes a basic function", async (t) => {
  const result = await offloadFunction(() => 42);
  t.is(result, 42);
});

test("passes arguments to function", async (t) => {
  const result = await offloadFunction((a, b) => a + b, 2, 3);
  t.is(result, 5);
});

test("returns a string", async (t) => {
  const result = await offloadFunction(() => "hello");
  t.is(result, "hello");
});

test("returns an object", async (t) => {
  const result = await offloadFunction(() => ({ name: "test", value: 42 }));
  t.deepEqual(result, { name: "test", value: 42 });
});

test("returns an array", async (t) => {
  const result = await offloadFunction(() => [1, 2, 3]);
  t.deepEqual(result, [1, 2, 3]);
});

test("returns null", async (t) => {
  const result = await offloadFunction(() => null);
  t.is(result, null);
});

test("returns undefined", async (t) => {
  const result = await offloadFunction(() => undefined);
  t.is(result, undefined);
});

test("handles async function", async (t) => {
  const result = await offloadFunction(async (x) => x * 2, 5);
  t.is(result, 10);
});

test("propagates errors", async (t) => {
  await t.throwsAsync(
    () =>
      offloadFunction(() => {
        throw new Error("test error");
      }),
    { message: "test error" }
  );
});

test("propagates error name", async (t) => {
  const error = await t.throwsAsync(() =>
    offloadFunction(() => {
      const typeError = new TypeError("type mismatch");
      throw typeError;
    })
  );
  t.is(error.name, "TypeError");
});

test("propagates error cause context", async (t) => {
  const error = await t.throwsAsync(() =>
    offloadFunction(() => {
      throw new Error("wrapper", { cause: new Error("root cause") });
    })
  );
  t.is(error.cause, "Error: root cause");
});

test("preserves the original error when its cause cannot be converted", async (t) => {
  const error = await t.throwsAsync(() =>
    offloadFunction(() => {
      throw new Error("wrapper", { cause: Object.create(null) });
    })
  );
  t.is(error.message, "wrapper");
  t.is(error.cause, "[unserializable cause]");
});

test("preserves the original error when reading its cause throws", async (t) => {
  const error = await t.throwsAsync(() =>
    offloadFunction(() => {
      const workerError = new Error("wrapper");
      Object.defineProperty(workerError, "cause", {
        get() {
          throw new Error("cause getter failed");
        },
      });
      throw workerError;
    })
  );
  t.is(error.message, "wrapper");
  t.is(error.cause, "[unserializable cause]");
});

test("preserves the native cause property descriptor", async (t) => {
  const error = await t.throwsAsync(() =>
    offloadFunction(() => {
      throw new Error("wrapper", { cause: "root cause" });
    })
  );
  t.false(Object.getOwnPropertyDescriptor(error, "cause").enumerable);
});

test("handles CPU-intensive work", async (t) => {
  const result = await offloadFunction((n) => {
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      sum += i;
    }

    return sum;
  }, 1000);
  t.is(result, 499_500);
});

test("multiple arguments of different types", async (t) => {
  const result = await offloadFunction(
    (string_, number_, boolean_) => ({ boolean_, number_, string_ }),
    "hello",
    42,
    true
  );
  t.deepEqual(result, { boolean_: true, number_: 42, string_: "hello" });
});

test("returns a promise", (t) => {
  const result = offloadFunction(() => 1);
  t.true(result instanceof Promise);
});

test("handles function with no return value", async (t) => {
  const result = await offloadFunction(() => undefined);
  t.is(result, undefined);
});

test("rejects when the worker exits without returning a result", async (t) => {
  await t.throwsAsync(
    offloadFunction(() => globalThis.process.exit(0)),
    {
      message: "Worker exited before returning a result (code 0)",
    }
  );
});

test("handles nested object arguments", async (t) => {
  const result = await offloadFunction((object) => object.nested.value, {
    nested: { value: "deep" },
  });
  t.is(result, "deep");
});

test("handles array arguments", async (t) => {
  const result = await offloadFunction(
    (array) => array.reduce((a, b) => a + b, 0),
    [1, 2, 3, 4, 5]
  );
  t.is(result, 15);
});

test("preserves structured-clone built-ins without mutating caller values", async (t) => {
  const input = new Map([["bytes", new Uint8Array([1, 2, 3])]]);
  const result = await offloadFunction((value) => {
    value.get("bytes")[0] = 9;
    value.set("date", new Date("2024-01-01T00:00:00.000Z"));
    return value;
  }, input);

  t.true(result instanceof Map);
  t.deepEqual(result.get("bytes"), new Uint8Array([9, 2, 3]));
  t.deepEqual(result.get("date"), new Date("2024-01-01T00:00:00.000Z"));
  t.deepEqual(input.get("bytes"), new Uint8Array([1, 2, 3]));
  t.false(input.has("date"));
});
