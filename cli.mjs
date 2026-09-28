#!/usr/bin/env node
/**
 * Decision CLI Handler
 * Executed via: npx total-recall decision <subcommand>
 */
// Scaffold: report honestly what exists. Add each real subcommand to
// IMPLEMENTED and to plugin.json "cli.subcommands" as it is built.
const IMPLEMENTED = {};

export async function run(argv = []) {
  const args = Array.isArray(argv) ? argv.slice(3) : [];
  const sub = args[0] || "status";
  const json = args.includes("--json");

  if (sub === "status") {
    const status = { plugin: "decision", implemented: Object.keys(IMPLEMENTED) };
    if (json) console.log(JSON.stringify(status));
    else console.log(status.implemented.length
      ? `Decision: implemented subcommands: ${status.implemented.join(", ")}`
      : `Decision: scaffold only — no subcommands implemented yet.`);
    return;
  }
  if (IMPLEMENTED[sub]) return IMPLEMENTED[sub](args.slice(1));

  console.error(`Decision: "${sub}" is not implemented.`);
  process.exitCode = 2;
}
export default run;
