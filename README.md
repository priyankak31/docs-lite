# Docs Lite

A small document editor: write rich text, autosave it, and share it with other users by email. You can also upload a `.txt` or `.md` file as a new document.

**Stack:** React + Vite + TipTap, Node + Express, MongoDB. One Express app serves both the API and the built front end.

## Run locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:5173
```

Without `MONGODB_URI`, a temporary in-memory MongoDB is used and **data is lost on restart**. The first run downloads a MongoDB binary. To keep data, copy `.env.example` to `.env` and add your Atlas connection string.

```sh
npm test         # API tests, always on a throwaway database
npm run build    # build the front end into dist/
npm start        # serve everything on http://localhost:3001
```

## Test accounts

Created automatically at startup. Pick one from the "Switch user" dropdown; there are no passwords.

| Name | Email |
| --- | --- |
| Priya | `priya@example.com` |
| Rahul | `rahul@example.com` |
| Neha | `neha@example.com` |

## Deploy (Atlas + Render, both free)

1. **Atlas:** create a free cluster and a database user. Under Network Access allow `0.0.0.0/0`, since Render's free plan has no dedicated IP, and use a strong password. Copy the connection string and put `docs-lite` before the `?`.
2. **GitHub:** push this folder to a repository.
3. **Render:** choose New > Blueprint and select the repository. `render.yaml` holds the settings; paste the connection string when asked for `MONGODB_URI`.

Render's free services sleep when idle, so the first visit after a while is slow.

## API

Every `/api/documents` request needs an `X-User-Id` header (`priya`, `rahul` or `neha`).

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/users` | anyone |
| GET, POST | `/api/documents` | any user |
| POST | `/api/documents/upload` (form field `file`, `.txt` or `.md`, up to 1 MB) | any user |
| GET | `/api/documents/:id` | owner, editor, viewer |
| PATCH | `/api/documents/:id` (`title`, `content`, `rev`) | owner, editor |
| DELETE | `/api/documents/:id` | owner |
| POST | `/api/documents/:id/share` (`email`, `role`: `editor` or `viewer`) | owner |
| DELETE | `/api/documents/:id/share/:userId` | owner |

Errors: 400 bad input, 401 unknown user, 403 no permission, 404 not found, 409 someone else saved first, 413 file too big.

More: [scope](NOTES.md), [architecture](ARCHITECTURE.md), [AI workflow](AI_WORKFLOW.md), [submission](SUBMISSION.md).
