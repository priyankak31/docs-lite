import path from 'node:path';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

// Keeps only what the editor can show; scripts, styles and event handlers are dropped.
export function cleanHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'h1', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'del',
      'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'hr', 'a',
    ],
    allowedAttributes: { a: ['href', 'target', 'rel'], ol: ['start'], code: ['class'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  });
}

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Turns an uploaded file into { title, content }, or { error } if it can't be used.
export function fileToDocument(filename, buffer) {
  const { name, ext } = path.parse(filename);
  const type = ext.toLowerCase();
  if (type !== '.txt' && type !== '.md') return { error: 'Only .txt and .md supported' };

  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return { error: 'The file must be UTF-8 text' };
  }
  const html =
    type === '.md'
      ? marked.parse(text)
      : text
          .trimEnd()
          .split(/\r?\n/)
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join('');
  return { title: name, content: cleanHtml(html) };
}
