# AI workflow

## Tools used

- Claude Code (Claude Opus 5.6) for code, tests and first drafts of these documents.
- Claude (chat and the Claude in Chrome browser extension) for planning the scope and timebox, debugging the Render deployment, testing the deployed app, and recording a demo GIF of the main flow.

## What AI sped up

- Project setup, API routes, React components, styling and the Render configuration.
- API tests, and scripted browser checks of the main flows.
- Deployment: the first Render build failed with `vite: not found` because the build command skipped `npm install`. Reading the build log with AI help found the cause in minutes; the build command is now `npm install && npm run build`.

## What changed along the way

- The first version stored TipTap JSON, answered 404 for documents a user can't access, shared by picking a name, and used Node's test runner. It was changed to HTML, 403, sharing by email, and Jest with supertest to follow the project plan.
- Autosave first kept re-sending after a conflict. It now waits until the user picks a version.
- I renamed the seeded test users to Priya, Rahul and Neha and re-seeded the database.
- I chose a silent walkthrough video with on-screen notes instead of voice narration.

## How it was verified

- By AI: the Jest suite, plus browser checks of editing, sharing, conflicts and upload on a local copy.
- By AI (Claude in Chrome) on the live URL (https://docs-lite-n5hf.onrender.com): created and renamed a document, applied a heading, bold text and a bulleted list, refreshed to confirm it persisted, uploaded a `.md` file as a new document, shared a document with Rahul and saw it under "Shared with me", and confirmed Neha gets "You do not have access to this document".
- By me: ran the app locally while building, recorded the walkthrough on the live site, and reviewed these documents before submitting.
