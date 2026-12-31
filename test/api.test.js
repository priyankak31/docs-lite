import { afterAll, beforeAll, expect, test } from '@jest/globals';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../server/app.js';
import { connectDb } from '../server/db.js';

let mongo;

// Always uses a throwaway database, never MONGODB_URI.
// The long timeout covers the MongoDB download on the first run.
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri('test'));
}, 600_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const call = (user, method, path, body) =>
  request(app)[method](`/api/documents${path}`).set('X-User-Id', user).send(body);
const newDoc = async (title) => (await call('priya', 'post', '', { title })).body;
const upload = (name, data) =>
  request(app)
    .post('/api/documents/upload')
    .set('X-User-Id', 'priya')
    .attach('file', Buffer.from(data), name);

test('a user without access gets 403; after sharing, they can open the doc', async () => {
  const { id } = await newDoc('Private');
  expect((await call('rahul', 'get', `/${id}`)).status).toBe(403);

  const shared = await call('priya', 'post', `/${id}/share`, { email: 'rahul@example.com' });
  expect(shared.status).toBe(200);

  const opened = await call('rahul', 'get', `/${id}`);
  expect(opened.status).toBe(200);
  expect(opened.body.title).toBe('Private');
  expect((await call('rahul', 'get', '')).body.map((d) => d.id)).toContain(id);
  expect((await call('neha', 'get', `/${id}`)).status).toBe(403);
});

test('viewers cannot edit, only the owner can share or delete, and access can be removed', async () => {
  const { id, rev } = await newDoc('Roles');
  const share = (role) => call('priya', 'post', `/${id}/share`, { email: 'Rahul@example.com', role });
  await share('viewer');
  expect((await call('rahul', 'patch', `/${id}`, { title: 'No', rev })).status).toBe(403);

  expect((await share('editor')).body).toEqual([{ userId: 'rahul', role: 'editor' }]);
  expect((await call('rahul', 'patch', `/${id}`, { title: 'Yes', rev })).status).toBe(200);
  expect((await call('rahul', 'post', `/${id}/share`, { email: 'neha@example.com' })).status).toBe(403);
  expect((await call('rahul', 'delete', `/${id}`)).status).toBe(403);

  expect((await call('priya', 'delete', `/${id}/share/rahul`)).body).toEqual([]);
  expect((await call('rahul', 'get', `/${id}`)).status).toBe(403);
  expect((await call('priya', 'delete', `/${id}`)).status).toBe(204);
  expect((await call('priya', 'get', `/${id}`)).status).toBe(404);
});

test('formatting is kept and unsafe HTML is removed', async () => {
  const { id, rev } = await newDoc('Format');
  const safe = '<h1>Hi</h1><p><strong>a</strong><em>b</em><u>c</u></p><ul><li><p>d</p></li></ul>';
  const content = `${safe}<script>alert(1)</script><p onclick="x()">e</p>`;
  expect((await call('priya', 'patch', `/${id}`, { content, rev })).status).toBe(200);
  expect((await call('priya', 'get', `/${id}`)).body.content).toBe(`${safe}<p>e</p>`);
});

test('a stale save is refused instead of overwriting', async () => {
  const { id, rev } = await newDoc('Conflict');
  expect((await call('priya', 'patch', `/${id}`, { title: 'First', rev })).status).toBe(200);
  expect((await call('priya', 'patch', `/${id}`, { title: 'Second', rev })).status).toBe(409);
  expect((await call('priya', 'get', `/${id}`)).body.title).toBe('First');
});

test('.md and .txt uploads become documents; other files are refused', async () => {
  const md = await upload('Résumé.md', '# Title\n\n**bold** [link](https://example.com)');
  expect(md.status).toBe(201);
  expect(md.body.title).toBe('Résumé');
  expect(md.body.content).toContain('<h1>Title</h1>');
  expect(md.body.content).toContain('<strong>bold</strong> <a href="https://example.com">link</a>');

  expect((await upload('notes.txt', 'a < b\nnext')).body.content).toBe('<p>a &lt; b</p><p>next</p>');
  expect((await upload('photo.png', 'x')).status).toBe(400);
  expect((await upload('binary.txt', [0xff, 0xfe, 0x00])).status).toBe(400);
  expect((await upload('big.txt', 'x'.repeat(1024 * 1024 + 1))).status).toBe(413);
});

test('bad input is rejected', async () => {
  const { id, rev } = await newDoc('Input');
  const status = async (...args) => (await call(...args)).status;
  expect(await status('mallory', 'get', '')).toBe(401);
  expect(await status('priya', 'patch', `/${id}`, { title: { $ne: 1 }, rev })).toBe(400);
  expect(await status('priya', 'patch', `/${id}`, { content: { a: 1 }, rev })).toBe(400);
  expect(await status('priya', 'post', `/${id}/share`, { email: { $ne: 1 } })).toBe(400);
  expect(await status('priya', 'post', `/${id}/share`, { email: 'nobody@example.com' })).toBe(404);
  expect(await status('priya', 'post', `/${id}/share`, { email: 'priya@example.com' })).toBe(400);
  expect(await status('priya', 'get', '/not-an-id')).toBe(404);
});
