import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTags, validateNoteInput, NOTE_LIMITS } from "../src/utils/noteValidation.js";

test("accepts a valid new note and applies defaults", () => {
  const result = validateNoteInput({ title: "  My note ", content: "  Hello world " });
  assert.deepEqual(result.errors, {});
  assert.equal(result.updates.title, "My note");
  assert.equal(result.updates.content, "Hello world");
  assert.equal(result.updates.category, "General");
  assert.deepEqual(result.updates.tags, []);
});

test("rejects missing, blank, and overlong titles", () => {
  assert.ok(validateNoteInput({ title: " ", content: "Body" }).errors.title);
  assert.ok(validateNoteInput({ content: "Body" }).errors.title);
  assert.ok(validateNoteInput({
    title: "x".repeat(NOTE_LIMITS.title + 1),
    content: "Body",
  }).errors.title);
});

test("rejects blank and overlong content", () => {
  assert.ok(validateNoteInput({ title: "Title", content: " " }).errors.content);
  assert.ok(validateNoteInput({
    title: "Title",
    content: "x".repeat(NOTE_LIMITS.content + 1),
  }).errors.content);
});

test("normalizes tags, removes case-insensitive duplicates, and preserves order", () => {
  assert.deepEqual(normalizeTags([" College ", "college", "C", "", " AI  ML "]), {
    value: ["College", "C", "AI ML"],
    error: null,
  });
});

test("rejects too many tags and overlong tag values", () => {
  assert.ok(normalizeTags(Array.from({ length: NOTE_LIMITS.tags + 1 }, (_, i) => `tag${i}`)).error);
  assert.ok(normalizeTags(["x".repeat(NOTE_LIMITS.tag + 1)]).error);
});

test("partial updates only include explicitly provided supported fields", () => {
  const result = validateNoteInput({
    pinned: true,
    ownerId: "attacker-controlled",
    deletedAt: "2027-01-01",
  }, { partial: true });
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.updates, { pinned: true });
});

test("rejects invalid field types and categories", () => {
  const result = validateNoteInput({
    title: "Title",
    content: "Body",
    category: 42,
    tags: "not-an-array",
    pinned: "yes",
  });
  assert.ok(result.errors.category);
  assert.ok(result.errors.tags);
  assert.ok(result.errors.pinned);
});
