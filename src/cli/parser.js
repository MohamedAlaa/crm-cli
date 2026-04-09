function parseArgs(argv) {
  const args = argv.slice(2);
  const positional = [];
  const flags = {};

  for (const arg of args) {
    if (arg.startsWith('--')) {
      const raw = arg.slice(2);
      const eqIndex = raw.indexOf('=');

      if (eqIndex === -1) {
        // Boolean flag: --json
        flags[raw] = true;
      } else {
        const key = raw.slice(0, eqIndex);
        const value = raw.slice(eqIndex + 1);

        // Support repeated flags for array values: --phone="..." --phone="..."
        if (flags[key] !== undefined) {
          if (Array.isArray(flags[key])) {
            flags[key].push(value);
          } else {
            flags[key] = [flags[key], value];
          }
        } else {
          flags[key] = value;
        }
      }
    } else {
      positional.push(arg);
    }
  }

  return {
    entity: positional[0] || null,
    action: positional[1] || null,
    target: positional[2] || null,
    flags,
  };
}

module.exports = { parseArgs };
