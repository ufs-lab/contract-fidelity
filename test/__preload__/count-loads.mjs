// Prints how many times the run read app/orders.ts, once per program built.
import { writeSync } from "node:fs";
import ts from "typescript";

const readFile = ts.sys.readFile;
let loads = 0;
ts.sys.readFile = (path, encoding) => {
  if (path.replaceAll("\\", "/").endsWith("/app/orders.ts")) loads += 1;
  return readFile(path, encoding);
};
// Synchronous, because the command ends with process.exit().
process.on("exit", () => writeSync(1, `loads: ${loads}\n`));
