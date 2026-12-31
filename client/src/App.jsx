import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import Editor from './Editor.jsx';

const docIdFromUrl = () => window.location.hash.match(/^#\/doc\/(\w+)$/)?.[1] ?? null;

const DEFAULT_USER = 'priya';

export default function App() {
  const [users, setUsers] = useState([]);
  // sessionStorage is per tab, so two tabs can act as two different users.
  const [userId, setUserId] = useState(() => sessionStorage.getItem('userId') ?? DEFAULT_USER);
  const [docs, setDocs] = useState([]);
  const [docId, setDocId] = useState(docIdFromUrl);
  const [doc, setDoc] = useState(null);
  const [reloads, setReloads] = useState(0);
  const [error, setError] = useState('');
  const editorRef = useRef(null);

  useEffect(() => {
    api(null, 'GET', '/users').then(
      (list) => {
        setUsers(list);
        // The remembered user may no longer exist.
        setUserId((id) => (list.some((u) => u.id === id) ? id : DEFAULT_USER));
      },
      (e) => setError(e.message),
    );
  }, []);

  useEffect(() => {
    let stale = false;
    setDocs([]);
    api(userId, 'GET', '/documents').then(
      (list) => !stale && setDocs(list),
      (e) => !stale && e.status !== 401 && setError(e.message),
    );
    return () => (stale = true);
  }, [userId]);

  useEffect(() => {
    window.history.replaceState(null, '', docId ? `#/doc/${docId}` : '#/');
    setDoc(null);
    if (!docId) return;
    let stale = false;
    api(userId, 'GET', `/documents/${docId}`).then(
      (d) => !stale && setDoc({ ...d, forUser: userId }),
      (e) => {
        if (stale) return;
        setError(e.message);
        setDocId(null);
      },
    );
    return () => (stale = true);
  }, [userId, docId, reloads]);

  // Runs an action that closes the open document, once its edits are safely stored.
  async function leaveThen(action) {
    const saved = (await editorRef.current?.flush()) ?? true;
    if (!saved && !window.confirm('Your latest changes are not saved. Leave and lose them?')) return;
    setError('');
    action();
  }

  const switchUser = (id) =>
    leaveThen(() => {
      sessionStorage.setItem('userId', id);
      setUserId(id);
    });

  const addDoc = (path, body) =>
    leaveThen(async () => {
      try {
        const created = await api(userId, 'POST', path, body);
        setDocs((list) => [created, ...list]);
        setDocId(created.id);
      } catch (e) {
        setError(e.message);
      }
    });

  const uploadFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    e.target.value = ''; // lets the same file be chosen again
    addDoc('/documents/upload', form);
  };

  const handleSaved = useCallback((saved) => {
    setDocs((list) => [saved, ...list.filter((d) => d.id !== saved.id)]);
  }, []);

  const handleDeleted = (id) => {
    setDocs((list) => list.filter((d) => d.id !== id));
    setDocId(null);
  };

  const nameOf = (id) => users.find((u) => u.id === id)?.name ?? id;

  const docList = (label, items, empty) => (
    <section>
      <h2>{label}</h2>
      {items.length === 0 && <p className="muted">{empty}</p>}
      <ul>
        {items.map((d) => (
          <li key={d.id}>
            <button
              className={d.id === docId ? 'doc active' : 'doc'}
              aria-current={d.id === docId ? 'page' : undefined}
              onClick={() => d.id !== docId && leaveThen(() => setDocId(d.id))}
            >
              <span className="doc-title">{d.title}</span>
              {d.role !== 'owner' && (
                <span className="muted">
                  {nameOf(d.ownerId)} · {d.role === 'viewer' ? 'can view' : 'can edit'}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="app">
      <header className="topbar">
        <strong>📝 Docs Lite</strong>
        <label>
          Switch user{' '}
          <select value={userId} onChange={(e) => switchUser(e.target.value)}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
      </header>
      <nav className="sidebar" aria-label="Documents">
        <button className="primary" onClick={() => addDoc('/documents', {})}>
          + New document
        </button>
        <label className="upload">
          Upload a file
          <input type="file" accept=".txt,.md" onChange={uploadFile} />
        </label>
        <p className="muted">Only .txt and .md supported</p>
        {docList('Owned by me', docs.filter((d) => d.role === 'owner'), 'No documents yet')}
        {docList('Shared with me', docs.filter((d) => d.role !== 'owner'), 'Nothing shared yet')}
      </nav>
      <main>
        {error && (
          <div className="banner" role="alert">
            <span>{error}</span>
            <button onClick={() => setError('')}>Dismiss</button>
          </div>
        )}
        {doc && doc.id === docId && doc.forUser === userId ? (
          <Editor
            key={`${userId}:${doc.id}:${doc.rev}:${reloads}`}
            ref={editorRef}
            doc={doc}
            userId={userId}
            users={users}
            onSaved={handleSaved}
            onDeleted={handleDeleted}
            onReload={() => setReloads((n) => n + 1)}
          />
        ) : (
          <p className="empty">
            {docId ? 'Loading…' : 'Choose a document, or create a new one.'}
          </p>
        )}
      </main>
    </div>
  );
}
