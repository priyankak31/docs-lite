import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { cleanHtml, fileToDocument } from './content.js';
import { Document, User } from './models.js';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function roleOf(doc, userId) {
  if (doc.ownerId === userId) return 'owner';
  return doc.sharedWith.find((s) => s.userId === userId)?.role ?? null;
}

function summary(doc, userId) {
  return {
    id: String(doc._id),
    title: doc.title,
    ownerId: doc.ownerId,
    role: roleOf(doc, userId),
    updatedAt: doc.updatedAt,
  };
}

const full = (doc, userId) => ({
  ...summary(doc, userId),
  content: doc.content,
  sharedWith: doc.sharedWith,
  rev: doc.rev,
});

function cleanTitle(title) {
  if (typeof title !== 'string') throw new HttpError(400, 'Title must be text');
  if (title.length > 200) throw new HttpError(400, 'Title must be 200 characters or fewer');
  return title.trim() || 'Untitled document';
}

// Identifies the caller. This is NOT authentication: see ARCHITECTURE.md.
async function requireUser(req, res, next) {
  const user = await User.findById(req.get('x-user-id') ?? '').lean();
  if (!user) throw new HttpError(401, 'Unknown or missing X-User-Id header');
  req.userId = user._id;
  next();
}

// Loads the document: 404 if it doesn't exist, 403 if this user has no access.
async function loadDoc(req, res, next) {
  const { id } = req.params;
  const doc = /^[a-f\d]{24}$/i.test(id) ? await Document.findById(id).lean() : null;
  if (!doc) throw new HttpError(404, 'Document not found');
  req.role = roleOf(doc, req.userId);
  if (!req.role) throw new HttpError(403, 'You do not have access to this document');
  req.doc = doc;
  next();
}

const allow =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.role)) {
      throw new HttpError(403, `Only the ${roles.join(' or ')} can do this`);
    }
    next();
  };

const api = express.Router();
api.use(express.json({ limit: '2mb' }));

api.get('/health', (req, res) => res.json({ ok: true }));

api.get('/users', async (req, res) => {
  const users = await User.find().sort('_id').lean();
  res.json(users.map((u) => ({ id: u._id, name: u.name, email: u.email })));
});

api.use('/documents', requireUser);

api.get('/documents', async (req, res) => {
  const docs = await Document.find({
    $or: [{ ownerId: req.userId }, { 'sharedWith.userId': req.userId }],
  })
    .select('-content')
    .sort('-updatedAt')
    .lean();
  res.json(docs.map((d) => summary(d, req.userId)));
});

api.post('/documents', async (req, res) => {
  const doc = await Document.create({
    title: cleanTitle(req.body?.title ?? ''),
    ownerId: req.userId,
  });
  res.status(201).json(full(doc.toObject(), req.userId));
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  defParamCharset: 'utf8',
});

api.post('/documents/upload', upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload');
  const { title, content, error } = fileToDocument(req.file.originalname, req.file.buffer);
  if (error) throw new HttpError(400, error);
  const doc = await Document.create({
    title: cleanTitle(title.slice(0, 200)),
    content,
    ownerId: req.userId,
  });
  res.status(201).json(full(doc.toObject(), req.userId));
});

api.get('/documents/:id', loadDoc, (req, res) => res.json(full(req.doc, req.userId)));

api.patch('/documents/:id', loadDoc, allow('owner', 'editor'), async (req, res) => {
  const { title, content, rev } = req.body ?? {};
  if (!Number.isInteger(rev)) throw new HttpError(400, 'rev is required');
  const changes = {};
  if (title !== undefined) changes.title = cleanTitle(title);
  if (content !== undefined) {
    if (typeof content !== 'string') throw new HttpError(400, 'Content must be HTML text');
    changes.content = cleanHtml(content);
  }
  if (!Object.keys(changes).length) throw new HttpError(400, 'Nothing to update');

  // Matching on rev makes check-and-write atomic: a stale save can't overwrite a newer one.
  const doc = await Document.findOneAndUpdate(
    { _id: req.doc._id, rev },
    { $set: changes, $inc: { rev: 1 } },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw new HttpError(409, 'This document was changed by someone else');
  res.json({ ...summary(doc, req.userId), rev: doc.rev });
});

api.delete('/documents/:id', loadDoc, allow('owner'), async (req, res) => {
  await Document.deleteOne({ _id: req.doc._id });
  res.status(204).end();
});

// Shares with a user by email. Sharing again with the same user changes their role.
api.post('/documents/:id/share', loadDoc, allow('owner'), async (req, res) => {
  const { email, role = 'editor' } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim()) throw new HttpError(400, 'Email is required');
  if (!['viewer', 'editor'].includes(role)) throw new HttpError(400, 'Role must be viewer or editor');
  const user = await User.findOne({ email: email.trim().toLowerCase() }).lean();
  if (!user) throw new HttpError(404, 'No user has that email');
  if (user._id === req.doc.ownerId) throw new HttpError(400, 'The owner already has full access');
  await setAccess(req, res, user._id, role);
});

api.delete('/documents/:id/share/:userId', loadDoc, allow('owner'), (req, res) =>
  setAccess(req, res, req.params.userId, null),
);

// Replaces one user's entry in a single atomic update; a null role removes it.
async function setAccess(req, res, userId, role) {
  const others = {
    $filter: { input: '$sharedWith', cond: { $ne: ['$$this.userId', { $literal: userId }] } },
  };
  const added = role ? [{ userId: { $literal: userId }, role }] : [];
  const doc = await Document.findOneAndUpdate(
    { _id: req.doc._id },
    [{ $set: { sharedWith: { $concatArrays: [others, added] } } }],
    { returnDocument: 'after', updatePipeline: true, timestamps: false },
  ).lean();
  if (!doc) throw new HttpError(404, 'Document not found');
  res.json(doc.sharedWith);
}

api.use((req, res) => res.status(404).json({ error: 'Not found' }));

api.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res
      .status(tooBig ? 413 : 400)
      .json({ error: tooBig ? 'Files must be 1 MB or smaller' : err.message });
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
});

export const app = express();
app.use('/api', api);
app.use(express.static(DIST));
