import { execFile } from "node:child_process";
import process from "node:process";
import { promisify } from "node:util";
import test from "ava";

const execute = promisify(execFile);

test("runs workers from eval callers with different module and V8 flags", async (t) => {
  const moduleUrl = new URL("./index.js", import.meta.url).href;
  const script = `
    import offloadFunction from ${JSON.stringify(moduleUrl)};
    const result = await offloadFunction((number) => number * 2, 21);
    console.log(result);
  `;

  const inputTypes = [
    ["--expose-gc"],
    ["--input-type=module"],
    ["--expose-gc", "--input-type", "module"],
  ];
  const results = await Promise.all(
    inputTypes.map((inputType) =>
      execute(process.execPath, [...inputType, "--eval", script])
    )
  );
  for (const { stdout } of results) {
    t.is(stdout.trim(), "42");
  }
});
