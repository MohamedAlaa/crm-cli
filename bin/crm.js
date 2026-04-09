#!/usr/bin/env node

const { parseArgs } = require('../src/cli/parser');
const { route, ENTITIES } = require('../src/cli/router');
const { printHelp } = require('../src/cli/help');
const { formatTable, formatSingle } = require('../src/formatters/table');
const { formatJson } = require('../src/formatters/json');
const dataCommands = require('../src/commands/data');

function main() {
  const parsed = parseArgs(process.argv);
  const { entity, action, flags } = parsed;

  // crm --help or crm help or no args
  if (!entity || entity === 'help' || (flags.help && !entity)) {
    printHelp();
    process.exit(0);
  }

  // Top-level commands: export, import
  if (entity === 'export' || entity === 'import') {
    let result;
    try {
      result = dataCommands[entity]({ flags });
    } catch (err) {
      process.stderr.write(`Error: ${err.message}\n`);
      process.exit(1);
    }
    if (flags.json || (result.data && !result.message)) {
      process.stdout.write(formatJson(result.data) + '\n');
    } else if (result.message) {
      process.stdout.write(result.message + '\n');
    }
    process.exit(0);
  }

  // Unknown entity
  if (!ENTITIES.includes(entity)) {
    process.stderr.write(`Error: Unknown entity "${entity}". Valid: ${ENTITIES.join(', ')}\n`);
    process.exit(1);
  }

  // crm contacts --help or crm contacts help or no action
  if (!action || action === 'help' || flags.help) {
    printHelp(entity);
    process.exit(0);
  }

  let result;
  try {
    result = route(parsed);
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  }

  // Unknown action
  if (result === undefined) {
    process.stderr.write(`Error: Unknown action "${action}" for ${entity}. Run "crm ${entity} --help" for usage.\n`);
    process.exit(1);
  }

  // Output
  if (flags.json) {
    process.stdout.write(formatJson(result.data) + '\n');
  } else if (result.data && Array.isArray(result.data)) {
    if (result.message) {
      process.stdout.write(result.message + '\n\n');
    }
    process.stdout.write(formatTable(result.data, result.columns) + '\n');
    if (result.footer) {
      process.stdout.write(result.footer + '\n');
    }
  } else if (result.data && result.fields) {
    if (result.message) {
      process.stdout.write(result.message + '\n\n');
    }
    process.stdout.write(formatSingle(result.data, result.fields) + '\n');
  } else if (result.message) {
    process.stdout.write(result.message + '\n');
  }
}

main();
