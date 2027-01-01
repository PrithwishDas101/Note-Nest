export const NOTE_LIMITS = Object.freeze({
  title: 160,
  content: 100000,
  category: 40,
  tags: 10,
  tag: 24,
});

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function normalizeTags(value) {
  if (!Array.isArray(value)) {
    return { value: [], error: "Tags must be provided as a list." };
  }

  if (value.length > NOTE_LIMITS.tags) {
    return { value: [], error: `A note can have at most ${NOTE_LIMITS.tags} tags.` };
  }

  const tags = [];
  const seen = new Set();

  for (const item of value) {
    if (typeof item !== "string") {
      return { value: [], error: "Each tag must be text." };
    }

    const tag = item.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    if (tag.length > NOTE_LIMITS.tag) {
      return { value: [], error: `Each tag must be ${NOTE_LIMITS.tag} characters or fewer.` };
    }

    const key = tag.toLocaleLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(tag);
    }
  }

  return { value: tags, error: null };
}

export function validateNoteInput(body, { partial = false } = {}) {
  const errors = {};
  const updates = {};

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { updates, errors: { body: "A valid note object is required." } };
  }

  if (!partial || hasOwn(body, "title")) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      errors.title = "A title is required.";
    } else if (body.title.trim().length > NOTE_LIMITS.title) {
      errors.title = `Title must be ${NOTE_LIMITS.title} characters or fewer.`;
    } else {
      updates.title = body.title.trim();
    }
  }

  if (!partial || hasOwn(body, "content")) {
    if (typeof body.content !== "string" || !body.content.trim()) {
      errors.content = "Note content cannot be empty.";
    } else if (body.content.trim().length > NOTE_LIMITS.content) {
      errors.content = `Note content must be ${NOTE_LIMITS.content.toLocaleString()} characters or fewer.`;
    } else {
      updates.content = body.content.trim();
    }
  }

  if (hasOwn(body, "category") || !partial) {
    const category = body.category === undefined ? "General" : body.category;
    if (typeof category !== "string") {
      errors.category = "Category must be text.";
    } else if (category.trim().length > NOTE_LIMITS.category) {
      errors.category = `Category must be ${NOTE_LIMITS.category} characters or fewer.`;
    } else {
      updates.category = category.trim() || "General";
    }
  }

  if (hasOwn(body, "tags") || !partial) {
    const result = normalizeTags(body.tags ?? []);
    if (result.error) errors.tags = result.error;
    else updates.tags = result.value;
  }

  if (hasOwn(body, "pinned")) {
    if (typeof body.pinned !== "boolean") errors.pinned = "Pinned must be true or false.";
    else updates.pinned = body.pinned;
  }

  return { updates, errors };
}
