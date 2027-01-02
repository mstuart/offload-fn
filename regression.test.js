import test from "ava";
import offloadFunction from "./index.js";

test("executes a function with a custom diagnostic string", async (t) => {
  const task = (value) => value * 2;
  Object.defineProperty(task, "toString", {
    value: () => "[doubling task]",
  });

  t.is(await offloadFunction(task, 21), 42);
});

for (const reason of [null, undefined, "worker failed", 42, false]) {
  test(`preserves the thrown primitive ${String(reason)} as an error message`, async (t) => {
    const error = await t.throwsAsync(
      offloadFunction((value) => {
        throw value;
      }, reason)
    );
    t.is(error.name, "Error");
    t.is(error.message, String(reason));
  });
}

test("preserves error-like thrown objects", async (t) => {
  const reason = {
    message: "structured failure",
    name: "CustomFailure",
    stack: "original stack",
  };
  const error = await t.throwsAsync(
    offloadFunction((value) => {
      throw value;
    }, reason)
  );
  t.is(error.name, reason.name);
  t.is(error.message, reason.message);
  t.is(error.stack, reason.stack);
});

test("keeps usable Error defaults for a message-only worker failure", async (t) => {
  const error = await t.throwsAsync(
    offloadFunction(
      (value) => {
        throw value;
      },
      { message: "operation did not finish" }
    )
  );

  t.is(error.name, "Error");
  t.is(error.message, "operation did not finish");
  t.true(error.stack.startsWith("Error: operation did not finish"));
});

test("preserves a worker error when its stack formatter throws", async (t) => {
  const error = await t.throwsAsync(
    offloadFunction(() => {
      const failure = new Error("operation did not finish");
      failure.name = "CustomFailure";
      Object.defineProperty(failure, "stack", {
        get() {
          throw new Error("stack formatting failed");
        },
      });
      throw failure;
    })
  );

  t.is(error.name, "CustomFailure");
  t.is(error.message, "operation did not finish");
  t.true(error.stack.startsWith("CustomFailure: operation did not finish"));
});
