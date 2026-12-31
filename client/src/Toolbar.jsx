import { useEditorState } from '@tiptap/react';

const heading = (level) => ({
  label: `H${level}`,
  title: `Heading ${level}`,
  active: (e) => e.isActive('heading', { level }),
  run: (c) => c.toggleHeading({ level }),
});

const BUTTONS = [
  { label: <b>B</b>, title: 'Bold', active: (e) => e.isActive('bold'), run: (c) => c.toggleBold() },
  { label: <i>I</i>, title: 'Italic', active: (e) => e.isActive('italic'), run: (c) => c.toggleItalic() },
  { label: <u>U</u>, title: 'Underline', active: (e) => e.isActive('underline'), run: (c) => c.toggleUnderline() },
  heading(1),
  heading(2),
  heading(3),
  { label: '• List', title: 'Bulleted list', active: (e) => e.isActive('bulletList'), run: (c) => c.toggleBulletList() },
  { label: '1. List', title: 'Numbered list', active: (e) => e.isActive('orderedList'), run: (c) => c.toggleOrderedList() },
];

export default function Toolbar({ editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      active: BUTTONS.map((b) => b.active(editor)),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {BUTTONS.map((b, i) => (
        <button
          key={b.title}
          title={b.title}
          aria-label={b.title}
          aria-pressed={state.active[i]}
          onClick={() => b.run(editor.chain().focus()).run()}
        >
          {b.label}
        </button>
      ))}
      <button disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}>
        Undo
      </button>
      <button disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}>
        Redo
      </button>
    </div>
  );
}
