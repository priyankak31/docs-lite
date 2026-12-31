# AI workflow

> **To finish before submitting:** the sections marked TODO describe your own decisions and checks, which only you can write.

## Tools used

- Claude Code (Claude Opus 5.6) for code, tests and first drafts of these documents.
- TODO: any other tools.

## What AI sped up

- Project setup, API routes, React components, styling and the Render configuration.
- API tests, and scripted browser checks of the main flows.
- TODO: what helped you most, in your own words.

## What changed along the way

- The first version stored TipTap JSON, answered 404 for documents a user can't access, shared by picking a name, and used Node's test runner. It was changed to HTML, 403, sharing by email, and Jest with supertest to follow the project plan.
- Autosave first kept re-sending after a conflict. It now waits until the user picks a version.
- TODO: anything you changed or rejected yourself, and why.

## How it was verified

- By AI: the Jest suite, plus browser checks of editing, sharing, conflicts and upload on a local copy.
- TODO: what you checked yourself, including the live URL with two users.
