# Qubrics docs rebrand proof

Ticket [qubrics/qubrics#1531](https://github.com/qubrics/qubrics/issues/1531). Baseline docs commit `7b010749`. Positioning sources at ja-k8s `63a23517` are `AAA-qubrics/docs/overview.md:3–5,48–67,169–171` and `AAA-qubrics/docs/product-marketing.md:9–22,82–86`.

## Acceptance checks

- The ticket's scoped `git grep -n -i sendmux` produced hits in `AGENTS.md` and `package.json` at baseline. It returned exit 1 with zero hits in the changed tree. The positioning grep reproduced the old category and company descriptions, then returned exit 1 with zero hits across the changed prose.
- The tracked-reference search found no user of root `favicon.svg`, `logo/light.svg` or `logo/dark.svg`. The active logo and favicon remain under `/images/`, and the active favicon returned HTTP 200 in preview.
- Visually checked all five images on the MailWizz guide. The illustration's logo matches the Qubrics emblem from `AAA-qubrics/brand/logos/emblem.png`. The four screenshots contain no Sendmux mark or text. The guide and its image addresses were preserved.
- Mintlify strict build and validation passed. Mintlify reported no broken links. The confidentiality, external-link, Postman drift and MCP discovery checks passed. The docs preview returned HTTP 200 on Welcome, Management API introduction, Cold email outreach, MailWizz and Postman collections. The UUID-based Postman link rendered the public workspace.
- The two-axis review corrected the category's visibility, preserved hard limits and capacity, qualified the outreach authentication routes and queue behaviour, and preserved the endpoint prose exception and docs workflow. No new test files were needed for the existing acceptance checks.

## Publication gates

The Gate 0 critique, humanize pass and content check were applied to the exact wording [posted for approval on #1531](https://github.com/qubrics/qubrics/issues/1531#issuecomment-7338794430). Placement remains Guides → Getting started → Welcome, Management API → Overview → Introduction, Guides → Use cases → Cold email outreach and Guides → Developer tools → Postman collections.

Pending at PR open: operator approval, main publication readback and Postman workspace name and summary readback. The public Postman workspace currently displays its old heading and summary. The proposed metadata changes only those two fields.
