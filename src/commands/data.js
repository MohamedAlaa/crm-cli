const fs = require('node:fs');
const path = require('node:path');
const { Store, DATA_DIR } = require('../storage/store');

const ENTITIES = ['contacts', 'deals', 'activities'];

module.exports = {
  export({ flags }) {
    const dump = {};
    for (const entity of ENTITIES) {
      const store = new Store(entity);
      dump[entity] = store.readAll();
    }
    dump.exportedAt = new Date().toISOString();
    dump.version = 1;

    if (flags.file) {
      const filePath = path.resolve(flags.file);
      fs.writeFileSync(filePath, JSON.stringify(dump, null, 2), 'utf-8');
      return { message: `Exported ${Object.values(dump).filter(Array.isArray).reduce((s, a) => s + a.length, 0)} records to ${filePath}` };
    }

    // If no file specified, output to stdout (for piping)
    return { data: dump };
  },

  import({ flags }) {
    if (!flags.file) throw new Error('--file is required');
    const filePath = path.resolve(flags.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const dump = JSON.parse(content);

    let totalImported = 0;

    for (const entity of ENTITIES) {
      if (!dump[entity] || !Array.isArray(dump[entity])) continue;

      const store = new Store(entity);
      const existing = store.readAll();
      const existingIds = new Set(existing.map((r) => r.id));

      let imported = 0;
      for (const record of dump[entity]) {
        if (!existingIds.has(record.id)) {
          store.insert(record);
          imported++;
        }
      }
      totalImported += imported;
    }

    return { message: `Imported ${totalImported} new records (duplicates skipped)` };
  },
};
