# Qubrics documentation

Qubrics is building Marketing APIs for AI. This repository contains the guides and API references published at [qubrics.com/docs](https://qubrics.com/docs). Email is live, and the docs show you how to set up agent mailboxes, send and receive email, and route outgoing messages through your own sending accounts.

## Preview locally

Install the Mintlify CLI and run it from the repository root.

```bash
npm install --global mint
mint dev
```

Open the local URL printed by the CLI.

## Check changes

Run these checks from the repository root before pushing changes.

```bash
mint validate
mint broken-links
npm run confidentiality:check
npm run external-links:check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for writing guidelines.
