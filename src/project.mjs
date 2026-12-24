// contract-fidelity: one load of the project under analysis.
//
// The program and the value graph take nearly all the time and memory of a
// run, and `dead-code` and `widening` need the same two. `check` loads the
// project once and gives it to both.

import { countContractGuarantees } from "./contract.mjs";
import { buildGraph } from "./graph.mjs";
import { createProgram, isScannedPath, REPO_ROOT } from "./program.mjs";

export function loadProject() {
  const program = createProgram();
  const checker = program.getTypeChecker();

  // Refuse to report "clean" while checking nothing. Contract files can exist
  // and still yield no guarantees - a generator template whose every property
  // is optional gives the rules nothing to enforce, and a silent pass would
  // read as a verified one.
  if (countContractGuarantees(program, checker) === 0) {
    throw new Error(
      "contract files were found but state no guarantees this rule can use - " +
        "every property is optional, or the generator template is not recognised. " +
        "A pass here would be vacuous, so it is an error instead.",
    );
  }

  return { program, checker, graph: buildProjectGraph(program, checker) };
}

// The graph spans test files too - see census.mjs. A test that writes null
// proves a branch is reachable; a test is never a violation site. A shape that
// is cast, parsed or awaited holds values the census never saw, so it proves
// nothing.
export function buildProjectGraph(program, checker, rootDir = REPO_ROOT) {
  return buildGraph(program, checker, {
    rootDir,
    isCandidateFile: (sf) => isScannedPath(sf.fileName, rootDir),
  });
}
