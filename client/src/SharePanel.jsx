import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function SharePanel({ doc, userId, users }) {
  const [sharedWith, setSharedWith] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [error, setError] = useState('');

  useEffect(() => {
    api(userId, 'GET', `/documents/${doc.id}`).then(
      (d) => setSharedWith(d.sharedWith),
      (e) => setError(e.message),
    );
  }, [userId, doc.id]);

  async function update(method, path, body) {
    setError('');
    try {
      setSharedWith(await api(userId, method, `/documents/${doc.id}/share${path}`, body));
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (await update('POST', '', { email, role })) setEmail('');
  }

  return (
    <section className="share" aria-label="Sharing">
      <form onSubmit={submit}>
        <input
          type="email"
          required
          aria-label="Email to share with"
          placeholder="rahul@example.com"
          list="user-emails"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <datalist id="user-emails">
          {users.filter((u) => u.id !== userId).map((u) => <option key={u.id} value={u.email} />)}
        </datalist>
        <select aria-label="Access" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="editor">Can edit</option>
          <option value="viewer">Can view</option>
        </select>
        <button>Share document</button>
      </form>
      <ul>
        {sharedWith.map((s) => {
          const name = users.find((u) => u.id === s.userId)?.name ?? s.userId;
          return (
            <li key={s.userId}>
              {name} ({s.role === 'viewer' ? 'can view' : 'can edit'}){' '}
              <button aria-label={`Remove ${name}`} onClick={() => update('DELETE', `/${s.userId}`)}>
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      {error && <span role="alert">{error}</span>}
    </section>
  );
}
