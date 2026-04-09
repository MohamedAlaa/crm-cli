# crm-cli

A zero-dependency CLI CRM built for developers and AI agents. Manage contacts, deals, and activities from your terminal — no browser, no SaaS, no bloat.

```
$ crm contacts add --name="Jane Smith" --email="jane@acme.com" --phone="mobile:+1-555-0100"
Contact created: ct_a1b2c3d4

$ crm deals add --title="Acme Contract" --value=50000 --contact=ct_a1b2c3d4
Deal created: dl_e5f6g7h8

$ crm deals summary
Pipeline Summary

Stage           Deals     Value
--------------  --------  ------------
lead            0         0
qualified       0         0
proposal        0         0
negotiation     0         0
won             1         50000
lost            0         0

Pipeline value: 0  |  Won value: 50000  |  Win rate: 100.0%  (1/1 closed)
```

## Why?

Current CRMs are built for browsers. They add layers of complexity for features most small businesses never use. Meanwhile, developers and AI agents live in the terminal.

**crm-cli** is:

- **Zero dependencies** — just Node.js, nothing to install via npm
- **Agent-friendly** — every command supports `--json` for structured output
- **Composable** — pipe, script, cron — it's just stdin/stdout
- **Local-first** — your data stays on your machine as JSON files
- **Fast** — no network requests, no loading spinners

## Install

```bash
curl -fsSL https://raw.githubusercontent.com/begenius/crm-cli/main/install.sh | bash
```

Requires Node.js 18+. The installer will:
1. Clone the repo to `~/.crm-cli`
2. Create the data directory at `~/.crm`
3. Add the `crm` alias to your shell (zsh/bash)

### Manual install

```bash
git clone https://github.com/MohamedAlaa/crm-cli.git ~/.crm-cli
chmod +x ~/.crm-cli/bin/crm.js
echo 'alias crm="node ~/.crm-cli/bin/crm.js"' >> ~/.zshrc
source ~/.zshrc
```

### Update

```bash
cd ~/.crm-cli && git pull
```

## Usage

```
crm <entity> <action> [id] [--flags]
```

Every command supports `--json` for machine-readable output and `--help` for usage details.

### Contacts

```bash
# Add a contact
crm contacts add --name="Jane Smith" --email="jane@acme.com" --phone="mobile:+1-555-0100"

# Multiple phone numbers
crm contacts add --name="Bob" --phone="mobile:+1-555-0100" --phone="office:+1-555-0200"

# List and search
crm contacts list
crm contacts list --search=acme
crm contacts list --status=active

# Find by email or phone (exact match)
crm contacts find --email="jane@acme.com"
crm contacts find --phone="+1-555-0100"

# Update
crm contacts update ct_a1b2c3d4 --email="new@email.com"
crm contacts update ct_a1b2c3d4 --add-phone="whatsapp:+1-555-0300"  # append, don't replace

# Full contact timeline (activities + deals)
crm contacts timeline ct_a1b2c3d4

# Archive (soft-delete, never lose data)
crm contacts archive ct_a1b2c3d4
```

### Deals (Sales Pipeline)

Stages: `lead` → `qualified` → `proposal` → `negotiation` → `won` / `lost`

```bash
# Create a deal linked to a contact
crm deals add --title="Acme Contract" --value=50000 --contact=ct_a1b2c3d4

# Move through the pipeline
crm deals update dl_e5f6g7h8 --stage=proposal
crm deals update dl_e5f6g7h8 --stage=negotiation

# Close deals
crm deals win dl_e5f6g7h8
crm deals lose dl_e5f6g7h8

# Pipeline overview
crm deals summary
crm deals list --stage=negotiation
crm deals list --search=acme
```

### Activities

All interactions live under activities with types: `call`, `email`, `meeting`, `note`, `task`

```bash
# Log interactions
crm activities add --type=call --description="Discussed renewal" --contact=ct_a1b2c3d4
crm activities add --type=email --description="Sent pricing sheet" --contact=ct_a1b2c3d4
crm activities add --type=meeting --description="Demo presentation" --contact=ct_a1b2c3d4
crm activities add --type=note --description="Prefers mornings" --contact=ct_a1b2c3d4

# Tasks with due dates
crm activities add --type=task --description="Send proposal" --contact=ct_a1b2c3d4 --due=2026-04-15
crm activities done ac_a1b2c3d4

# Filter
crm activities list --type=task --status=pending
crm activities list --overdue
crm activities list --contact=ct_a1b2c3d4
```

### Data Management

```bash
# Backup
crm export --file=backup.json

# Restore (skips duplicates)
crm import --file=backup.json

# Pipe export to stdout
crm export | jq '.contacts | length'
```

## AI Agent Usage

Every command supports `--json` for structured output. Data goes to stdout, errors to stderr. Exit code 0 = success, 1 = error.

```bash
# Agent workflow example
CONTACT=$(crm contacts find --email="jane@acme.com" --json | jq -r '.[0].id')
crm activities add --type=call --description="Follow-up call" --contact=$CONTACT
crm activities list --type=task --overdue --json
```

This makes crm-cli a natural tool for AI agents running in terminal environments — no API keys, no HTTP, just command execution.

## Data Storage

All data lives in `~/.crm/` as plain JSON files:

```
~/.crm/
├── contacts.json
├── deals.json
└── activities.json
```

- Human-readable, version-controllable, grep-able
- Atomic writes (temp file + rename) prevent corruption
- No database server required

## Architecture

```
crm-cli/
├── bin/crm.js              # Entry point
├── src/
│   ├── cli/
│   │   ├── parser.js        # Hand-rolled argv parser
│   │   ├── router.js        # Command dispatch
│   │   └── help.js          # Contextual help system
│   ├── commands/
│   │   ├── contacts.js      # Contact CRUD + find + timeline
│   │   ├── deals.js         # Deal CRUD + win/lose + summary
│   │   ├── activities.js    # Activity CRUD + done + overdue
│   │   └── data.js          # Export / import
│   ├── storage/
│   │   └── store.js         # JSON file store with atomic writes
│   ├── models/
│   │   └── schema.js        # Entity validation and defaults
│   └── formatters/
│       ├── table.js         # ASCII table output
│       └── json.js          # JSON output
├── install.sh
└── package.json             # Zero dependencies
```

## Contributing

PRs welcome. Keep the zero-dependency constraint — if it can't be done with Node.js built-ins, it probably shouldn't be done in v1.

## License

MIT
