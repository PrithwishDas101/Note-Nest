function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function safeFilename(value) {
  return String(value || "note")
    .normalize("NFKD")
    .replace(/[^\w\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60) || "note";
}

export function exportNotesJson(notes) {
  const payload = {
    format: "NoteNest JSON backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    notes: notes.map(({ _id, title, content, category, tags, pinned, createdAt, updatedAt }) => ({
      id: _id,
      title,
      content,
      category: category || "General",
      tags: Array.isArray(tags) ? tags : [],
      pinned: Boolean(pinned),
      createdAt,
      updatedAt,
    })),
  };

  downloadBlob(JSON.stringify(payload, null, 2), `notenest-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json;charset=utf-8");
}

export function exportNotesMarkdown(notes) {
  const markdown = notes.map((note) => {
    const tags = Array.isArray(note.tags) && note.tags.length
      ? `\n\n**Tags:** ${note.tags.join(", ")}`
      : "";
    return `# ${note.title || "Untitled"}\n\n**Category:** ${note.category || "General"}${tags}\n\n${note.content || ""}`;
  }).join("\n\n---\n\n");

  downloadBlob(markdown, `notenest-notes-${new Date().toISOString().slice(0, 10)}.md`, "text/markdown;charset=utf-8");
}

export function exportSingleNoteMarkdown(note) {
  const tags = Array.isArray(note.tags) && note.tags.length
    ? `\n\n**Tags:** ${note.tags.join(", ")}`
    : "";
  const markdown = `# ${note.title || "Untitled"}\n\n**Category:** ${note.category || "General"}${tags}\n\n${note.content || ""}`;
  downloadBlob(markdown, `${safeFilename(note.title)}.md`, "text/markdown;charset=utf-8");
}
