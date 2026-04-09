const { Store } = require('../storage/store');
const { createActivity } = require('../models/schema');
const { now } = require('../utils/date');

const store = new Store('activities');

const LIST_COLUMNS = [
  { key: 'id', label: 'ID', width: 12 },
  { key: 'type', label: 'Type', width: 10 },
  { key: 'description', label: 'Description', width: 30 },
  { key: 'contactId', label: 'Contact', width: 12 },
  { key: 'status', label: 'Status', width: 10 },
  { key: 'date', label: 'Date', width: 20 },
];

const SHOW_FIELDS = [
  { key: 'id', label: 'ID' },
  { key: 'type', label: 'Type' },
  { key: 'description', label: 'Description' },
  { key: 'contactId', label: 'Contact' },
  { key: 'dealId', label: 'Deal' },
  { key: 'date', label: 'Date' },
  { key: 'status', label: 'Status' },
  { key: 'dueDate', label: 'Due Date' },
  { key: 'completedAt', label: 'Completed' },
  { key: 'archivedAt', label: 'Archived' },
  { key: 'createdAt', label: 'Created' },
  { key: 'updatedAt', label: 'Updated' },
];

module.exports = {
  list({ flags }) {
    let records = store.readAll();
    if (!flags.archived) {
      records = records.filter((r) => !r.archivedAt);
    }
    if (flags.type) {
      records = records.filter((r) => r.type === flags.type);
    }
    if (flags.contact) {
      records = records.filter((r) => r.contactId === flags.contact);
    }
    if (flags.deal) {
      records = records.filter((r) => r.dealId === flags.deal);
    }
    if (flags.status) {
      records = records.filter((r) => r.status === flags.status);
    }
    if (flags.overdue) {
      const today = new Date().toISOString().slice(0, 10);
      records = records.filter(
        (r) => r.type === 'task' && r.status === 'pending' && r.dueDate && r.dueDate < today
      );
    }
    return { data: records, columns: LIST_COLUMNS };
  },

  add({ flags }) {
    const contactStore = new Store('contacts');
    if (!contactStore.findById(flags.contact)) {
      throw new Error(`Contact not found: ${flags.contact}`);
    }
    if (flags.deal) {
      const dealStore = new Store('deals');
      if (!dealStore.findById(flags.deal)) {
        throw new Error(`Deal not found: ${flags.deal}`);
      }
    }
    const activity = createActivity(flags);
    store.insert(activity);
    return { data: activity, fields: SHOW_FIELDS, message: `Activity created: ${activity.id}` };
  },

  show({ target }) {
    if (!target) throw new Error('Activity ID is required');
    const activity = store.findById(target);
    if (!activity) throw new Error(`Activity not found: ${target}`);
    return { data: activity, fields: SHOW_FIELDS };
  },

  update({ target, flags }) {
    if (!target) throw new Error('Activity ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Activity not found: ${target}`);

    const updates = { updatedAt: now() };
    if (flags.description) updates.description = flags.description;
    if (flags.date) updates.date = flags.date;
    if (flags.due) updates.dueDate = flags.due;
    if (flags.contact) {
      const contactStore = new Store('contacts');
      if (!contactStore.findById(flags.contact)) {
        throw new Error(`Contact not found: ${flags.contact}`);
      }
      updates.contactId = flags.contact;
    }
    if (flags.deal) {
      const dealStore = new Store('deals');
      if (!dealStore.findById(flags.deal)) {
        throw new Error(`Deal not found: ${flags.deal}`);
      }
      updates.dealId = flags.deal;
    }

    const updated = store.update(target, updates);
    return { data: updated, fields: SHOW_FIELDS, message: `Activity updated: ${target}` };
  },

  done({ target }) {
    if (!target) throw new Error('Activity ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Activity not found: ${target}`);
    if (existing.type !== 'task') {
      throw new Error(`Only task activities can be marked as done (this is a ${existing.type})`);
    }

    const updated = store.update(target, {
      status: 'done',
      completedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Task completed: ${target}` };
  },

  archive({ target }) {
    if (!target) throw new Error('Activity ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Activity not found: ${target}`);

    const updated = store.update(target, {
      archivedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Activity archived: ${target}` };
  },
};
