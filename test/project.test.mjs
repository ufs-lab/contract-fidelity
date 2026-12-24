// The load that `check` shares. The graph takes most of the time of a load, so
// a check that is given a project must use its graph, not build another.

import test from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Read when program.mjs loads, so it is set before the imports below.
process.env.CONTRACT_FIDELITY_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  "__project__",
);
const { loadProject } = await import("../src/project.mjs");
const { collect: collectDeadCode } = await import("../src/dead-code.mjs");
const { collect: collectWidening } = await import("../src/widening.mjs");

// Building a graph walks the program's files several times. A check that is
// given one walks them once at most, to look for guards.
function countingWalks(project) {
  const walks = { count: 0 };
  const program = new Proxy(project.program, {
    get(target, key) {
      if (key === "getSourceFiles") walks.count += 1;
      return target[key];
    },
  });
  return { walks, project: { ...project, program } };
}

test("each check uses the graph of the project it is given", () => {
  const loaded = loadProject();

  const deadCode = countingWalks(loaded);
  collectDeadCode({ project: deadCode.project });
  assert.equal(deadCode.walks.count, 1);

  const widening = countingWalks(loaded);
  collectWidening({ project: widening.project });
  assert.equal(widening.walks.count, 0);
});
