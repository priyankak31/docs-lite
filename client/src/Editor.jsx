import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { api } from './api.js';
import SharePanel from './SharePanel.jsx';
import Toolbar from './Toolbar.jsx';

const SAVE_DELAY_MS = 800;
const extensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false } })];

const STATUS_TEXT = {
  saved: 'All changes saved',
  dirty: 'Saving…',
  error: 'Not saved',
  conflict: 'Not saved',
};

// Autosave: collects changes and sends them one request at a time.
function useAutosave({ doc, userId, onSaved }) {
  const [status, setStatus] = useState('saved');
  const [message, setMessage] = useState('');
  const pending = useRef({});
  const rev = useRef(doc.rev);
  const timer = useRef(null);
  const running = useRef(null);
  const conflicted = useRef(false);

  // Resolves to true once everything is stored, false if a save failed.
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    running.current ??= (async () => {
      while (Object.keys(pending.current).length) {
        const changes = pending.current;
        pending.current = {};
        try {
          const saved = await api(userId, 'PATCH', `/documents/${doc.id}`, {
            ...changes,
            rev: rev.current,
          });
          rev.current = saved.rev;
          onSaved(saved);
        } catch (e) {
          pending.current = { ...changes, ...pending.current };
          setMessage(e.message);
          conflicted.current = e.status === 409;
          setStatus(conflicted.current ? 'conflict' : 'error');
          return false;
        }
      }
      setStatus('saved');
      return true;
    })().finally(() => (running.current = null));
    return running.current;
  }, [doc.id, userId, onSaved]);

  const change = useCallback(
    (changes) => {
      Object.assign(pending.current, changes);
      if (conflicted.current) return; // wait for the user to pick a version
      setStatus('dirty');
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  const overwrite = async () => {
    try {
      rev.current = (await api(userId, 'GET', `/documents/${doc.id}`)).rev;
      conflicted.current = false;
      await flush();
    } catch (e) {
      setMessage(e.message);
      setStatus('error');
    }
  };

  useEffect(() => {
    const warn = (e) => {
      if (Object.keys(pending.current).length || running.current) {
        flush();
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      clearTimeout(timer.current);
    };
  }, [flush]);

  return { status, message, change, flush, overwrite };
}

export default function Editor({ ref, doc, userId, users, onSaved, onDeleted, onReload }) {
  const canEdit = doc.role !== 'viewer';
  const [title, setTitle] = useState(doc.title);
  const [sharing, setSharing] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const { status, message, change, flush, overwrite } = useAutosave({ doc, userId, onSaved });

  useImperativeHandle(ref, () => ({ flush }), [flush]);

  const editor = useEditor({
    extensions,
    content: doc.content,
    editable: canEdit,
    editorProps: { attributes: { 'aria-label': 'Document body', class: 'page' } },
    onUpdate: ({ editor }) => change({ content: editor.getHTML() }),
  });

  async function remove() {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await flush(); // let any save in flight finish first
    try {
      await api(userId, 'DELETE', `/documents/${doc.id}`);
      onDeleted(doc.id);
    } catch (e) {
      setDeleteError(e.message);
    }
  }

  return (
    <>
      <div className="doc-header">
        <input
          className="title"
          aria-label="Document title"
          value={title}
          maxLength={200}
          readOnly={!canEdit}
          onChange={(e) => {
            setTitle(e.target.value);
            change({ title: e.target.value });
          }}
          onBlur={() => title.trim() || setTitle('Untitled document')}
        />
        <span className="muted" role="status">
          {canEdit ? STATUS_TEXT[status] : 'View only'}
        </span>
        {doc.role === 'owner' && (
          <>
            <button aria-expanded={sharing} onClick={() => setSharing(!sharing)}>
              Share
            </button>
            <button className="danger" onClick={remove}>
              Delete
            </button>
          </>
        )}
      </div>

      {sharing && <SharePanel doc={doc} userId={userId} users={users} />}
      {deleteError && (
        <div className="banner" role="alert">
          {deleteError}
        </div>
      )}
      {status === 'error' && (
        <div className="banner" role="alert">
          <span>Couldn't save: {message}</span>
          <button onClick={flush}>Try again</button>
        </div>
      )}
      {status === 'conflict' && (
        <div className="banner" role="alert">
          <span>Someone else changed this document while you were editing.</span>
          <button onClick={onReload}>Load their version</button>
          <button onClick={overwrite}>Keep mine</button>
        </div>
      )}

      {canEdit && editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </>
  );
}
