"use client";

import { useState, useSyncExternalStore } from "react";

type Note = {
  id: string;
  text: string;
};

const STORAGE_KEY = "copy-note:notes";
const EMPTY_NOTES: Note[] = [];

let cachedNotes: Note[] | null = null;
const noteListeners = new Set<() => void>();

function readNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function getNotesSnapshot(): Note[] {
  if (cachedNotes === null) {
    cachedNotes = readNotes();
  }
  return cachedNotes;
}

function getNotesServerSnapshot(): Note[] {
  return EMPTY_NOTES;
}

function subscribeNotes(callback: () => void) {
  noteListeners.add(callback);
  return () => noteListeners.delete(callback);
}

function writeNotes(updater: (prev: Note[]) => Note[]) {
  cachedNotes = updater(getNotesSnapshot());
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedNotes));
  noteListeners.forEach((callback) => callback());
}

const themeListeners = new Set<() => void>();

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return false;
}

function subscribeTheme(callback: () => void) {
  themeListeners.add(callback);
  return () => themeListeners.delete(callback);
}

function toggleTheme() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  localStorage.setItem("theme", next ? "dark" : "light");
  themeListeners.forEach((callback) => callback());
}

function NoteFormModal({
  initialNote,
  onClose,
  onSave,
}: {
  initialNote?: Note;
  onClose: () => void;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(initialNote?.text ?? "");
  const isEdit = initialNote !== undefined;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSave(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90dvh] overflow-y-auto dark:bg-gray-900">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl dark:bg-gray-900 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            {isEdit ? "テキストを編集" : "テキストを追加"}
          </h2>
          <button
            onClick={onClose}
            aria-label="閉じる"
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              テキスト
            </label>
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="保存したいテキストを入力..."
              className="border border-gray-200 rounded-xl px-3.5 py-2.5 text-[16px] text-gray-900 outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-all resize-none dark:bg-gray-800 dark:border-gray-700 dark:text-white dark:placeholder:text-gray-500"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex-1 bg-green-500 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-green-600 transition-colors disabled:opacity-60"
            >
              {isEdit ? "保存する" : "追加する"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NoteCard({
  note,
  status,
  onCopy,
  onEdit,
  onDelete,
}: {
  note: Note;
  status: "idle" | "copied" | "error";
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-start justify-between gap-4 hover:shadow-md transition-shadow dark:bg-gray-900 dark:border-gray-800">
      <p className="flex-1 min-w-0 whitespace-pre-wrap break-words text-sm text-gray-900 dark:text-white">
        {note.text}
      </p>
      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={onCopy}
          aria-label={status === "copied" ? "コピーしました" : status === "error" ? "コピーに失敗しました" : "コピー"}
          title={status === "copied" ? "コピーしました" : status === "error" ? "コピーに失敗しました" : "コピー"}
          className={`transition-colors p-1.5 rounded-lg ${
            status === "copied"
              ? "text-green-500 bg-green-50 dark:bg-green-900/30"
              : status === "error"
                ? "text-red-500 bg-red-50 dark:bg-red-900/30"
                : "text-gray-300 hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30"
          }`}
        >
          {status === "copied" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : status === "error" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
          )}
        </button>
        <button
          onClick={onEdit}
          aria-label="編集"
          className="text-gray-300 hover:text-green-400 transition-colors p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/30"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button
          onClick={onDelete}
          aria-label="削除"
          className="text-gray-300 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const notes = useSyncExternalStore(subscribeNotes, getNotesSnapshot, getNotesServerSnapshot);
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Note | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  function handleAdd(text: string) {
    writeNotes((prev) => [{ id: crypto.randomUUID(), text }, ...prev]);
    setAddOpen(false);
  }

  function handleUpdate(text: string) {
    if (!editTarget) return;
    writeNotes((prev) => prev.map((n) => (n.id === editTarget.id ? { ...n, text } : n)));
    setEditTarget(null);
  }

  async function handleCopy(note: Note) {
    try {
      await navigator.clipboard.writeText(note.text);
      setCopiedId(note.id);
      setTimeout(() => setCopiedId((id) => (id === note.id ? null : id)), 1500);
    } catch {
      setErrorId(note.id);
      setTimeout(() => setErrorId((id) => (id === note.id ? null : id)), 1500);
    }
  }

  function handleDelete(id: string) {
    writeNotes((prev) => prev.filter((n) => n.id !== id));
  }

  return (
    <div className="min-h-screen w-full bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm dark:bg-gray-900 dark:border-gray-800">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900 tracking-tight dark:text-white">
            コピペ帳
          </h1>
          <button
            onClick={toggleTheme}
            aria-label={isDark ? "ライトモードに切替" : "ダークモードに切替"}
            className="text-gray-400 hover:text-gray-700 transition-colors p-1.5 rounded-lg hover:bg-gray-100 dark:text-gray-500 dark:hover:text-gray-300 dark:hover:bg-gray-800"
          >
            {isDark ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6 pb-28">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-green-50 flex items-center justify-center dark:bg-green-900/30">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-gray-700 dark:text-gray-300">
                テキストがまだ保存されていません
              </p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                右下の + ボタンから追加できます
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                status={copiedId === note.id ? "copied" : errorId === note.id ? "error" : "idle"}
                onCopy={() => handleCopy(note)}
                onEdit={() => setEditTarget(note)}
                onDelete={() => handleDelete(note.id)}
              />
            ))}
          </div>
        )}
      </main>

      <button
        onClick={() => setAddOpen(true)}
        aria-label="テキストを追加"
        className="fixed bottom-6 right-6 w-14 h-14 bg-green-500 text-white rounded-full shadow-lg hover:bg-green-600 active:scale-95 transition-all flex items-center justify-center z-40"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {addOpen && <NoteFormModal onClose={() => setAddOpen(false)} onSave={handleAdd} />}
      {editTarget && (
        <NoteFormModal initialNote={editTarget} onClose={() => setEditTarget(null)} onSave={handleUpdate} />
      )}
    </div>
  );
}
