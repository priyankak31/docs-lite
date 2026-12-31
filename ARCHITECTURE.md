# Architecture

One Express app serves the API and the built React front end, so there is one thing to deploy and no cross-origin setup. Data lives in MongoDB.

| Part | Where |
| --- | --- |
| API routes and permissions | `server/app.js` |
| HTML cleaning, file conversion | `server/content.js` |
| Models, connection, seeded users | `server/models.js`, `server/db.js` |
| Document list, user switcher, upload | `client/src/App.jsx` |
| Editor, autosave, conflicts | `client/src/Editor.jsx` |
| Share box | `client/src/SharePanel.jsx` |

**User:** `_id`, `name`, `email`
**Document:** `title`, `content` (HTML), `ownerId`, `sharedWith[]` (`userId`, `role`), `rev`, `createdAt`, `updatedAt`

## Priorities

1. **Permissions the server enforces.** Every document request loads the document and works out the user's role before anything else. No access gives 403; a missing document gives 404.
2. **Not losing work.** Autosave sends one request at a time and shows its status. Leaving with unsaved changes gives a warning.
3. **A familiar editor.** TipTap provides reliable formatting, so time went into the product around it.

## Decisions

- **Conflict detection.** Each save includes the revision (`rev`) it was based on. If someone saved in between, the server answers 409 and the user picks a version. The check and write are one atomic database operation.
- **HTML content, cleaned on the server.** HTML is simple to store and matches the Markdown import. Everything is reduced to an allowlist of tags before storage, so scripts can't be stored.
- **Uploads stay in memory** (1 MB limit) and are never written to disk, which Render's free plan would wipe anyway.
- **The chosen user is stored per tab,** so two tabs can be two users.

## No real login

The browser sends the selected user's id in an `X-User-Id` header and the server trusts it. **Anyone can act as any user, so private information must not go in the deployed app.**

To add real login, replace `requireUser` in `server/app.js` with a check of a session or token. The permission code only uses `req.userId`, so it would not change.

## Limits

- An open document doesn't update when someone else edits it; the conflict appears on the next save.
- Images and table layout in uploaded Markdown are not kept.
- The document list isn't paginated.
