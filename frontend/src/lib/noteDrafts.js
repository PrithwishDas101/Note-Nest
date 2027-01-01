const DRAFT_PREFIX = "notenest:draft";

export function getDraftKey(userId, noteId = "new") {
  if (!userId) return null;
  return `${DRAFT_PREFIX}:${encodeURIComponent(userId)}:${encodeURIComponent(noteId)}`;
}

export function readDraft(userId, noteId = "new") {
  const key = getDraftKey(userId, noteId);
  if (!key || typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.title !== "string" || typeof parsed.content !== "string") return null;

    return {
      title: parsed.title,
      content: parsed.content,
      category: typeof parsed.category === "string" ? parsed.category : "General",
      tags: Array.isArray(parsed.tags) ? parsed.tags.filter((tag) => typeof tag === "string") : [],
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return null;
  }
}

export function writeDraft(userId, noteId, draft) {
  const key = getDraftKey(userId, noteId);
  if (!key || typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(key, JSON.stringify({
      title: draft.title,
      content: draft.content,
      category: draft.category || "General",
      tags: Array.isArray(draft.tags) ? draft.tags : [],
      updatedAt: Date.now(),
    }));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(userId, noteId = "new") {
  const key = getDraftKey(userId, noteId);
  if (!key || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage can be disabled or full; clearing a draft must never block the app.
  }
}

export function parseTagInput(value) {
  const seen = new Set();
  return String(value || "")
    .split(",")
    .map((tag) => tag.trim().replace(/\s+/g, " "))
    .filter((tag) => {
      if (!tag) return false;
      const key = tag.toLocaleLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 10)
    .map((tag) => tag.slice(0, 24));
}

export function noteFields(note) {
  return {
    title: note.title,
    content: note.content,
    category: note.category || "General",
    tags: Array.isArray(note.tags) ? note.tags : [],
  };
}

export function sameNoteFields(a, b) {
  return Boolean(a && b) &&
    a.title === b.title &&
    a.content === b.content &&
    (a.category || "General") === (b.category || "General") &&
    JSON.stringify(a.tags || []) === JSON.stringify(b.tags || []);
}
