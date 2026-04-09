const { randomBytes } = require('node:crypto');

const PREFIXES = {
  contacts: 'ct',
  deals: 'dl',
  activities: 'ac',
  notes: 'nt',
  tasks: 'tk',
};

function generateId(entity) {
  const prefix = PREFIXES[entity];
  if (!prefix) throw new Error(`Unknown entity: ${entity}`);
  const hex = randomBytes(4).toString('hex');
  return `${prefix}_${hex}`;
}

module.exports = { generateId, PREFIXES };
