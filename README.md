# Clean Energy Developer Vetting Automation

A new n8n project for clean-energy developer vetting. This repository follows the structure and documentation conventions of the Scholarship Tracker and ecoWise Developer Automation projects while keeping its workflows and credentials separate.

## Project status

The repository scaffold is ready. Define the first automation's inputs, expected behavior, integrations, and owner before adding a workflow.

## Repository layout

- `workflows/` — importable n8n workflow exports.
- `scripts/` — supporting JavaScript or utility scripts.
- `docs/changelog.md` — dated record of project changes.
- `docs/improvements.md` — follow-up ideas and pending requirements.
- `prompt.txt` — current project brief or task prompt.

## Setup

1. Add workflow JSON exports to `workflows/`.
2. Configure credentials in n8n; never commit credentials or `.env` files.
3. Document workflow behavior, required credentials, and setup steps here.
4. Record each meaningful change in `docs/changelog.md`.

## Requirements

No workflow-specific requirements have been defined yet.
