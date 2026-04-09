const GLOBAL_HELP = `
crm-cli — A zero-dependency CLI CRM for small businesses

Usage:
  crm <entity> <action> [id] [--flags]

Entities:
  contacts     Manage contacts
  deals        Manage sales pipeline deals
  activities   Log calls, emails, meetings, notes, and tasks

Data:
  crm export [--file=<path>]    Export all data as JSON
  crm import --file=<path>      Import data from JSON backup

Global Flags:
  --json       Output as JSON (for AI agents and scripts)
  --archived   Include archived records in list results
  --help       Show help (works on any command)

Run "crm <entity> --help" for entity-specific help.

Examples:
  crm contacts add --name="Jane Smith" --email="jane@acme.com" --phone="mobile:+1-555-0100"
  crm deals add --title="Acme Contract" --value=50000 --contact=ct_a1b2c3d4
  crm deals win dl_a1b2c3d4
  crm deals summary
  crm activities add --type=task --description="Send proposal" --contact=ct_a1b2c3d4 --due=2026-04-15
  crm activities done ac_e5f6g7h8
  crm contacts timeline ct_a1b2c3d4
  crm contacts list --json
  crm export --file=backup.json
`.trim();

const ENTITY_HELP = {
  contacts: `
crm contacts — Manage contacts

Actions:
  list      List all contacts
  find      Find contact by email or phone (exact match)
  timeline  Show full history for a contact (activities + deals)
  add       Create a new contact
  show      Show contact details
  update    Update a contact
  archive   Archive a contact (soft-delete)

Usage:
  crm contacts list [--status=<s>] [--search=<q>] [--archived] [--json]
  crm contacts find --email="..." [--json]
  crm contacts find --phone="..." [--json]
  crm contacts timeline <id> [--json]
  crm contacts add --name="..." [--email="..."] [--phone="label:number"] [--company="..."] [--status=lead] [--tag="..."]
  crm contacts show <id> [--json]
  crm contacts update <id> [--name="..."] [--email="..."] [--phone="..."] [--add-phone="..."] [--company="..."] [--status=<s>] [--tag="..."]
  crm contacts archive <id>

Flags:
  --name        Contact full name (required for add)
  --email       Email address (exact match for find)
  --phone       Phone with optional label, e.g. "mobile:+1-555-0100" (repeatable, replaces all on update)
  --add-phone   Append a phone without replacing existing ones (repeatable)
  --company     Company name
  --status      Contact status: lead, active, inactive
  --tag         Tag label (repeatable)
  --search      Search by name, email, or company (partial match)
  --archived    Include archived contacts in list

Examples:
  crm contacts add --name="Jane Smith" --email="jane@acme.com" --phone="mobile:+1-555-0100" --phone="office:+1-555-0200"
  crm contacts find --email="jane@acme.com"
  crm contacts find --phone="+1-555-0100"
  crm contacts update ct_a1b2c3d4 --add-phone="whatsapp:+1-555-0300"
  crm contacts timeline ct_a1b2c3d4
  crm contacts list --search=acme
  crm contacts archive ct_a1b2c3d4
`.trim(),

  deals: `
crm deals — Manage sales pipeline

Actions:
  list      List all deals
  summary   Pipeline summary with counts, values, and win rate
  add       Create a new deal
  show      Show deal details
  update    Update a deal
  win       Mark deal as won
  lose      Mark deal as lost
  archive   Archive a deal (removes from pipeline)

Stages: lead → qualified → proposal → negotiation → won / lost

Usage:
  crm deals list [--stage=<s>] [--contact=<id>] [--search=<q>] [--archived] [--json]
  crm deals summary [--json]
  crm deals add --title="..." --value=<n> --contact=<id> [--stage=lead] [--currency=USD] [--close=<date>] [--tag="..."]
  crm deals show <id> [--json]
  crm deals update <id> [--title="..."] [--value=<n>] [--stage=<s>] [--contact=<id>] [--close=<date>] [--tag="..."]
  crm deals win <id>
  crm deals lose <id>
  crm deals archive <id>

Flags:
  --title       Deal title (required for add)
  --value       Deal value in base currency (required for add)
  --contact     Contact ID (required for add)
  --stage       Pipeline stage: lead, qualified, proposal, negotiation
  --currency    Currency code (default: USD)
  --close       Expected close date (YYYY-MM-DD)
  --tag         Tag label (repeatable)
  --search      Search by title or tag (partial match)
  --archived    Include archived deals in list

Examples:
  crm deals add --title="Acme Contract" --value=50000 --contact=ct_a1b2c3d4
  crm deals update dl_a1b2c3d4 --stage=negotiation
  crm deals win dl_a1b2c3d4
  crm deals summary
  crm deals list --search=acme
  crm deals list --stage=won
`.trim(),

  activities: `
crm activities — Log all interactions and tasks for contacts

Actions:
  list      List activities
  add       Log a new activity
  show      Show activity details
  update    Update an activity
  done      Mark a task activity as completed
  archive   Archive an activity

Types: call, email, meeting, note, task

Usage:
  crm activities list [--type=<t>] [--contact=<id>] [--deal=<id>] [--status=<s>] [--overdue] [--archived] [--json]
  crm activities add --type=<t> --description="..." --contact=<id> [--deal=<id>] [--date=<iso>] [--due=<date>]
  crm activities show <id> [--json]
  crm activities update <id> [--description="..."] [--date=<iso>] [--due=<date>] [--contact=<id>] [--deal=<id>]
  crm activities done <id>
  crm activities archive <id>

Flags:
  --type          Activity type: call, email, meeting, note, task (required for add)
  --description   What happened / task title / note body (required for add)
  --contact       Contact ID (required for add)
  --deal          Deal ID (optional, link to a deal)
  --date          Activity date (default: now)
  --due           Due date for tasks (YYYY-MM-DD, only for type=task)
  --status        Filter by status: pending, done (only for type=task)
  --overdue       Show only overdue pending tasks (past due date)
  --archived      Include archived activities in list

Examples:
  crm activities add --type=call --description="Discussed renewal" --contact=ct_a1b2c3d4
  crm activities add --type=email --description="Sent pricing sheet" --contact=ct_a1b2c3d4 --deal=dl_e5f6g7h8
  crm activities add --type=meeting --description="Demo presentation" --contact=ct_a1b2c3d4
  crm activities add --type=note --description="Prefers email, available mornings" --contact=ct_a1b2c3d4
  crm activities add --type=task --description="Send proposal" --contact=ct_a1b2c3d4 --due=2026-04-15
  crm activities done ac_a1b2c3d4
  crm activities list --type=task --status=pending
  crm activities list --overdue
  crm activities list --contact=ct_a1b2c3d4
`.trim(),
};

function printHelp(entity) {
  if (entity && ENTITY_HELP[entity]) {
    console.log(ENTITY_HELP[entity]);
  } else {
    console.log(GLOBAL_HELP);
  }
}

module.exports = { printHelp };
