#!/usr/bin/env node
// contract-fidelity - one entry point for both checks.
//
//   contract-fidelity check            (dead-code and widening over one load)
//   contract-fidelity dead-code        [--list] [--json] [--update-baseline]
//   contract-fidelity widening         [--list] [--json] [--update-baseline]
//   contract-fidelity contracts        (audit what guarantees were read)
//   contract-fidelity optional-fields  (rank the schema work by payoff)

const [command, ...rest] = process.argv.slice(2);

const COMMANDS = {
  "dead-code": () => import("../src/dead-code.mjs"),
  widening: () => import("../src/widening.mjs"),
  "optional-fields": () => import("../src/optional-fields.mjs"),
};

// Both ratchets over one load of the project. The second runs whatever happens
// to the first, so neither a finding nor an unreadable baseline in one hides
// what the other reports.
async function check(args) {
  if (args.length > 0) {
    process.stderr.write(
      `contract-fidelity: check accepts no options, got ${args.join(" ")}. ` +
        "Run dead-code or widening for --list, --json or --update-baseline.\n",
    );
    return 2;
  }
  const { loadProject } = await import("../src/project.mjs");
  const project = loadProject();
  let status = 0;
  for (const name of ["dead-code", "widening"]) {
    const { main } = await COMMANDS[name]();
    status = Math.max(status, await main([], { project }).catch(reportError));
  }
  return status;
}

function reportError(err) {
  process.stderr.write(
    `contract-fidelity: ${err instanceof Error ? err.message : String(err)}\n`,
  );
  return 1;
}

async function run() {
  if (command === "check") return check(rest);
  if (command === "contracts") {
    const mod = await COMMANDS["dead-code"]();
    return mod.main(["--contracts"]);
  }
  const load = COMMANDS[command];
  if (!load) {
    process.stderr.write(
      `contract-fidelity: unknown command ${command ?? "(none)"}\n\n` +
        "  contract-fidelity check            dead-code and widening over one load\n" +
        "  contract-fidelity dead-code        guards the contract already decides\n" +
        "  contract-fidelity widening         declarations wider than their source\n" +
        "  contract-fidelity contracts        audit the guarantees that were read\n" +
        "  contract-fidelity optional-fields  rank the schema work by payoff\n\n" +
        "dead-code and widening accept --list, --json and --update-baseline.\n",
    );
    return 2;
  }
  const mod = await load();
  return mod.main(rest);
}

run()
  .catch(reportError)
  .then((code) => process.exit(code));
