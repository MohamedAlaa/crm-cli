const { Store } = require('../storage/store');
const { createDeal, DEAL_STAGES } = require('../models/schema');
const { now } = require('../utils/date');

const store = new Store('deals');

const LIST_COLUMNS = [
  { key: 'id', label: 'ID', width: 12 },
  { key: 'title', label: 'Title', width: 25 },
  { key: 'value', label: 'Value', width: 10 },
  { key: 'stage', label: 'Stage', width: 14 },
  { key: 'contactId', label: 'Contact', width: 12 },
];

const SHOW_FIELDS = [
  { key: 'id', label: 'ID' },
  { key: 'title', label: 'Title' },
  { key: 'value', label: 'Value' },
  { key: 'currency', label: 'Currency' },
  { key: 'stage', label: 'Stage' },
  { key: 'contactId', label: 'Contact' },
  { key: 'expectedCloseDate', label: 'Close Date' },
  { key: 'tags', label: 'Tags' },
  { key: 'closedAt', label: 'Closed' },
  { key: 'archivedAt', label: 'Archived' },
  { key: 'createdAt', label: 'Created' },
  { key: 'updatedAt', label: 'Updated' },
];

module.exports = {
  list({ flags }) {
    let records = store.readAll();
    if (!flags.archived) {
      records = records.filter((r) => r.stage !== 'archived');
    }
    if (flags.stage) {
      records = records.filter((r) => r.stage === flags.stage);
    }
    if (flags.contact) {
      records = records.filter((r) => r.contactId === flags.contact);
    }
    if (flags.search) {
      const q = flags.search.toLowerCase();
      records = records.filter(
        (r) =>
          (r.title && r.title.toLowerCase().includes(q)) ||
          (r.tags && r.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    return { data: records, columns: LIST_COLUMNS };
  },

  add({ flags }) {
    const contactStore = new Store('contacts');
    if (!contactStore.findById(flags.contact)) {
      throw new Error(`Contact not found: ${flags.contact}`);
    }
    const deal = createDeal(flags);
    store.insert(deal);
    return { data: deal, fields: SHOW_FIELDS, message: `Deal created: ${deal.id}` };
  },

  show({ target }) {
    if (!target) throw new Error('Deal ID is required');
    const deal = store.findById(target);
    if (!deal) throw new Error(`Deal not found: ${target}`);
    return { data: deal, fields: SHOW_FIELDS };
  },

  update({ target, flags }) {
    if (!target) throw new Error('Deal ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Deal not found: ${target}`);

    const updates = { updatedAt: now() };
    if (flags.title) updates.title = flags.title;
    if (flags.value) updates.value = Number(flags.value);
    if (flags.currency) updates.currency = flags.currency;
    if (flags.stage) {
      if (!DEAL_STAGES.includes(flags.stage)) {
        throw new Error(`Invalid stage "${flags.stage}". Valid: ${DEAL_STAGES.join(', ')}`);
      }
      updates.stage = flags.stage;
    }
    if (flags.contact) {
      const contactStore = new Store('contacts');
      if (!contactStore.findById(flags.contact)) {
        throw new Error(`Contact not found: ${flags.contact}`);
      }
      updates.contactId = flags.contact;
    }
    if (flags.close) updates.expectedCloseDate = flags.close;
    if (flags.tag) {
      updates.tags = Array.isArray(flags.tag) ? flags.tag : [flags.tag];
    }

    const updated = store.update(target, updates);
    return { data: updated, fields: SHOW_FIELDS, message: `Deal updated: ${target}` };
  },

  win({ target }) {
    if (!target) throw new Error('Deal ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Deal not found: ${target}`);

    const updated = store.update(target, {
      stage: 'won',
      closedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Deal won: ${target}` };
  },

  lose({ target }) {
    if (!target) throw new Error('Deal ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Deal not found: ${target}`);

    const updated = store.update(target, {
      stage: 'lost',
      closedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Deal lost: ${target}` };
  },

  summary({ flags }) {
    const records = store.readAll().filter((r) => r.stage !== 'archived');

    const stages = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
    const summary = stages.map((stage) => {
      const deals = records.filter((r) => r.stage === stage);
      const totalValue = deals.reduce((sum, d) => sum + (d.value || 0), 0);
      return { stage, count: deals.length, totalValue };
    });

    const totalDeals = records.length;
    const wonDeals = records.filter((r) => r.stage === 'won');
    const lostDeals = records.filter((r) => r.stage === 'lost');
    const closedDeals = wonDeals.length + lostDeals.length;
    const winRate = closedDeals > 0 ? ((wonDeals.length / closedDeals) * 100).toFixed(1) : '0.0';
    const totalPipelineValue = records
      .filter((r) => !['won', 'lost'].includes(r.stage))
      .reduce((sum, d) => sum + (d.value || 0), 0);
    const totalWonValue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);

    if (flags.json) {
      return { data: { stages: summary, totalDeals, winRate: Number(winRate), totalPipelineValue, totalWonValue } };
    }

    const summaryColumns = [
      { key: 'stage', label: 'Stage', width: 14 },
      { key: 'count', label: 'Deals', width: 8 },
      { key: 'totalValue', label: 'Value', width: 12 },
    ];

    const footer = `\nPipeline value: ${totalPipelineValue}  |  Won value: ${totalWonValue}  |  Win rate: ${winRate}%  (${wonDeals.length}/${closedDeals} closed)`;

    return { data: summary, columns: summaryColumns, message: 'Pipeline Summary', footer };
  },

  archive({ target }) {
    if (!target) throw new Error('Deal ID is required');
    const existing = store.findById(target);
    if (!existing) throw new Error(`Deal not found: ${target}`);

    const updated = store.update(target, {
      stage: 'archived',
      archivedAt: now(),
      updatedAt: now(),
    });
    return { data: updated, fields: SHOW_FIELDS, message: `Deal archived: ${target}` };
  },
};
