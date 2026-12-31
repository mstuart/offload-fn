import process from "node:process";
import { Worker } from "node:worker_threads";

export default function offloadFunction(function_, ...arguments_) {
  return new Promise((resolve, reject) => {
    const workerCode = `
			const {parentPort, workerData} = require('node:worker_threads');
			const fn = eval('(' + workerData.fn + ')');
			Promise.resolve()
				.then(() => fn(...workerData.args))
				.then(result => parentPort.postMessage({result}))
				.catch(thrown => {
					let error = thrown;
					if (error === null || (typeof error !== 'object' && typeof error !== 'function')) {
						error = new Error(String(thrown));
					}
					parentPort.postMessage({
						error: {
							cause: (() => {
								try {
									const cause = error.cause;
									return cause === undefined ? undefined : String(cause);
								} catch {
									return '[unserializable cause]';
								}
							})(),
						message: error.message,
						name: error.name,
						stack: error.stack,
					},
					});
				});
		`;

    const worker = new Worker(workerCode, {
      eval: true,
      // The worker bootstrap uses CommonJS even when the caller is a module eval.
      execArgv: process.execArgv.filter(
        (argument, index, nodeFlags) =>
          argument !== "--input-type" &&
          !argument.startsWith("--input-type=") &&
          nodeFlags[index - 1] !== "--input-type"
      ),
      workerData: {
        args: arguments_,
        fn: Function.prototype.toString.call(function_),
      },
    });
    let settled = false;

    worker.on("message", (message) => {
      settled = true;
      if (message.error) {
        const error =
          message.error.cause === undefined
            ? new Error(message.error.message)
            : new Error(message.error.message, { cause: message.error.cause });
        if (typeof message.error.name === "string") {
          error.name = message.error.name;
        }
        if (typeof message.error.stack === "string") {
          error.stack = message.error.stack;
        }
        reject(error);
      } else {
        resolve(message.result);
      }

      worker.terminate();
    });

    worker.on("error", (error) => {
      settled = true;
      reject(error);
      worker.terminate();
    });

    worker.on("exit", (code) => {
      if (!settled) {
        settled = true;
        reject(
          new Error(`Worker exited before returning a result (code ${code})`)
        );
      }
    });
  });
}
