# Submission

- **Live URL:** https://docs-lite-n5hf.onrender.com (free Render plan: the first visit after idle can take about 50 seconds)
- **Repository:** https://github.com/priyankak31/docs-lite
- **Walkthrough video:** https://www.loom.com/share/3ff9fad8a8f947bca899946d3cc055fb (silent, with on-screen notes instead of voice; also in `video-url.txt`)

## Test accounts

Pick one from the "Switch user" dropdown. There are no passwords.

| Name | Email | Role in the review below |
| --- | --- | --- |
| Priya | `priya@example.com` | Owner |
| Rahul | `rahul@example.com` | Shared with |
| Neha | `neha@example.com` | No access |

## Files

| File | Contents |
| --- | --- |
| `README.md` | Setup, running, deploying, API |
| `NOTES.md` | Scope: what is built and what is cut |
| `ARCHITECTURE.md` | Design, priorities, limits |
| `AI_WORKFLOW.md` | How AI was used and checked |
| `server/` | Express API |
| `client/` | React front end |
| `test/` | Jest and supertest API tests |
| `render.yaml` | Render deployment settings |
| `video-url.txt` | Walkthrough video link |

## Quick review path

1. As Priya, create a document and format some text.
2. Click Share, enter `rahul@example.com` and choose "Can view".
3. Switch to Rahul: the document is under "Shared with me" and read-only.
4. Switch to Neha: the document isn't listed.
5. Upload a `.md` file and edit the result.

## What works

Creating, renaming, editing, autosaving and deleting documents; sharing by email as editor or viewer; removing access; `.txt` and `.md` upload; conflict warnings.

## Incomplete

- No real login: anyone can act as any user.
- No live co-editing, comments or version history.
- The automated tests cover the API, not the browser interface.

## Next 2–4 hours

1. Real login with sessions.
2. Browser tests for the editor and sharing flow.
3. Version history with restore.
4. Export to Markdown.
