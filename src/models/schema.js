const { generateId } = require('../utils/id');
const { now } = require('../utils/date');

// --- Phones parser ---
function parsePhones(flagValue) {
  if (!flagValue) return [];
  const values = Array.isArray(flagValue) ? flagValue : [flagValue];
  return values.map((v) => {
    const colonIndex = v.indexOf(':');
    if (colonIndex > 0 && colonIndex < v.length - 1) {
      return { label: v.slice(0, colonIndex), number: v.slice(colonIndex + 1) };
    }
    return { label: 'main', number: v };
  });
}

// --- Contact ---
function createContact(flags) {
  if (!flags.name) throw new Error('--name is required');
  return {
    id: generateId('contacts'),
    name: flags.name,
    email: flags.email || null,
    phones: parsePhones(flags.phone),
    company: flags.company || null,
    status: flags.status || 'lead',
    tags: flags.tag ? (Array.isArray(flags.tag) ? flags.tag : [flags.tag]) : [],
    createdAt: now(),
    updatedAt: now(),
  };
}

// --- Deal ---
const DEAL_STAGES = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

function createDeal(flags) {
  if (!flags.title) throw new Error('--title is required');
  if (!flags.value) throw new Error('--value is required');
  if (!flags.contact) throw new Error('--contact is required');
  const stage = flags.stage || 'lead';
  if (!DEAL_STAGES.includes(stage)) {
    throw new Error(`Invalid stage "${stage}". Valid: ${DEAL_STAGES.join(', ')}`);
  }
  return {
    id: generateId('deals'),
    title: flags.title,
    value: Number(flags.value),
    currency: flags.currency || 'USD',
    stage,
    contactId: flags.contact,
    expectedCloseDate: flags.close || null,
    tags: flags.tag ? (Array.isArray(flags.tag) ? flags.tag : [flags.tag]) : [],
    createdAt: now(),
    updatedAt: now(),
  };
}

// --- Activity ---
const ACTIVITY_TYPES = ['call', 'email', 'meeting', 'note', 'task'];

function createActivity(flags) {
  if (!flags.type) throw new Error('--type is required');
  if (!ACTIVITY_TYPES.includes(flags.type)) {
    throw new Error(`Invalid type "${flags.type}". Valid: ${ACTIVITY_TYPES.join(', ')}`);
  }
  if (!flags.contact) throw new Error('--contact is required');
  if (!flags.description) throw new Error('--description is required');

  const activity = {
    id: generateId('activities'),
    type: flags.type,
    description: flags.description,
    contactId: flags.contact,
    dealId: flags.deal || null,
    date: flags.date || now(),
    createdAt: now(),
    updatedAt: now(),
  };

  // Task-specific fields
  if (flags.type === 'task') {
    activity.status = 'pending';
    activity.dueDate = flags.due || null;
    activity.completedAt = null;
  }

  return activity;
}

module.exports = {
  createContact,
  createDeal,
  createActivity,
  parsePhones,
  DEAL_STAGES,
  ACTIVITY_TYPES,
};
