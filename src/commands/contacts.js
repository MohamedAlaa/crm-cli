const { Store } = require('../storage/store');
const { createContact, parsePhones } = require('../models/schema');
const { now, formatDateTime } = require('../utils/date');

const store = new Store('contacts');

const LIST_COLUMNS = [
  { key: 'id', label: 'ID', width: 12 },
  { key: 'name', label: 'Name', width: 25 },
  { key: 'email', label: 'Email', width: 25 },
  { key: 'company', label: 'Company', width: 20 },
  { key: 'status', label: 'Status', width: 10 },
];

const SHOW_FIELDS = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'phones', label: 'Phones', format: (p) => `${p.label}: ${p.number}` },
  { key: 'company', label: 'Company' },
  { key: 'status', label: 'Status' },
  { key: 'tags', label: 'Tags' },
  { key: 'createdAt', label: 'Created' },
  { key: 'updatedAt', label: 'Updated' },
];

module.exports = {
  list({ flags }) {
    let records = store.readAll();
    if (!flags.archived) {
      records = records.filter((r) => r.status !== 'archived');
    }
    if (flags.status) {
      records = records.filter((r) => r.status === flags.status);
    }
    if (flags.search) {
      const q = flags.search.toLowerCase();
      records = records.filter(
        (r) =>
          (r.name && r.name.toLowerCase().includes(q)) ||
          (r.email && r.email.toLowerCase().includes(q)) ||
          (r.company && r.company.toLowerCase().includes(q))
      );
    }
    return { data: records, columns: LIST_COLUMNS };
  },

  find({ flags }) {
    if (!flags.email && !flags.phone) {
      throw new Error('Provide --email or --phone to find a contact');
    }
    const records = store.readAll();
    let results = records;

    if (flags.email) {
      const q = flags.email.toLowerCase();
      results = results.filter((r) => r.email && r.email.toLowerCase() === q);
    }
    if (flags.phone) {
      const q = flags.phone.replace(/[\s\-()]/g, '');
      results = results.filter(
        (r) => r.phones && r.phones.some((p) => p.number.replace(/[\s\-()]/g, '') === q)
      );
    }
    return { data: results, columns: LIST_COLUMNS };
  },

  add({ flags }) {
    const contact = createContact(flags);
    store.insert(contact);
    return { data: contact, fields: SHOW_FIELDS, message: `Contact created: ${contact.id}` };
  },

  show({ target, flags }) {
    if (!target) throw new Error('Contact ID is required');
    const contact = store.findById(target);
    if (!contact) throw new Error(`Contact not found: ${target}`);
    return { data: contact, fields: SHOW_FIELDS };
  },

  update({ target, flags }) {
    if (!target) throw new Error('Contact ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Contact not found: ${target}`);

    const updates = { updatedAt: now() };
    if (flags.name) updates.name = flags.name;
    if (flags.email) updates.email = flags.email;
    if (flags.company) updates.company = flags.company;
    if (flags.status) updates.status = flags.status;
    if (flags.phone) {
      updates.phones = parsePhones(flags.phone);
    }
    if (flags['add-phone']) {
      const newPhones = parsePhones(flags['add-phone']);
      updates.phones = [...(existing.phones || []), ...newPhones];
    }
    if (flags.tag) {
      updates.tags = Array.isArray(flags.tag) ? flags.tag : [flags.tag];
    }

    const updated = store.update(target, updates);
    return { data: updated, fields: SHOW_FIELDS, message: `Contact updated: ${target}` };
  },

  timeline({ target, flags }) {
    if (!target) throw new Error('Contact ID is required');
    const contact = store.findById(target);
    if (!contact) throw new Error(`Contact not found: ${target}`);

    const activityStore = new Store('activities');
    const dealStore = new Store('deals');

    const activities = activityStore.readAll().filter((a) => a.contactId === target);
    const deals = dealStore.readAll().filter((d) => d.contactId === target);

    // Build unified timeline
    const events = [];
    for (const a of activities) {
      events.push({
        date: a.date || a.createdAt,
        type: a.type,
        description: a.description,
        id: a.id,
        status: a.status || '',
        extra: a.type === 'task' && a.dueDate ? `due: ${a.dueDate}` : '',
      });
    }
    for (const d of deals) {
      events.push({
        date: d.createdAt,
        type: 'deal',
        description: `${d.title} (${d.currency} ${d.value})`,
        id: d.id,
        status: d.stage,
        extra: '',
      });
    }

    events.sort((a, b) => new Date(a.date) - new Date(b.date));

    const timelineColumns = [
      { key: 'date', label: 'Date', width: 22 },
      { key: 'type', label: 'Type', width: 10 },
      { key: 'description', label: 'Description', width: 35 },
      { key: 'status', label: 'Status', width: 12 },
      { key: 'id', label: 'ID', width: 12 },
    ];

    const header = `Timeline for ${contact.name} (${target})`;

    return { data: events, columns: timelineColumns, message: header };
  },

  archive({ target }) {
    if (!target) throw new Error('Contact ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Contact not found: ${target}`);

    const updated = store.update(target, {
      status: 'archived',
      archivedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Contact archived: ${target}` };
  },
};
