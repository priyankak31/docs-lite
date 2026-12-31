# Scope

## Building

- Create, rename, edit, autosave and delete rich-text documents.
- "Owned by me" and "Shared with me" lists.
- Sharing by email, as editor or viewer.
- Uploading a `.txt` or `.md` file as a new editable document.
- Three seeded users with a "Switch user" dropdown.

## Cutting

| Cut | Why |
| --- | --- |
| Real-time collaboration | Needs WebSockets and a merge library such as Yjs. Conflict detection prevents silent data loss in the meantime. |
| Comments | A feature of its own; editing and sharing come first. |
| Version history | Needs snapshot storage and a screen for restoring. |
| Real login | Well-understood work that shows little about this product, and switching users makes sharing quick to review. See the warning in [ARCHITECTURE.md](ARCHITECTURE.md#no-real-login). |
