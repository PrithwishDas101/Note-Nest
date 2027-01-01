import mongoose from "mongoose";
import Note from "../models/Note.js";
import { validateNoteInput } from "../utils/noteValidation.js";

const invalidId = (res) => res.status(404).json({ message: "Note not found" });
const validationError = (res, errors) =>
  res.status(400).json({ message: "Please correct the note details.", errors });

export async function getAllNotes(req, res) {
  try {
    const notes = await Note.find({ ownerId: req.user.id, deletedAt: null }).sort({ pinned: -1, updatedAt: -1 });
    return res.status(200).json(notes);
  } catch (error) {
    console.error("Error in getAllNotes controller", error);
    return res.status(500).json({ message: "Couldn't load your notes right now." });
  }
}

export async function getTrash(req, res) {
  try {
    const notes = await Note.find({
      ownerId: req.user.id,
      deletedAt: { $ne: null },
    }).sort({ deletedAt: -1 });
    return res.status(200).json(notes);
  } catch (error) {
    console.error("Error in getTrash controller", error);
    return res.status(500).json({ message: "Couldn't load your trash right now." });
  }
}

export async function getNoteById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res);

  try {
    const note = await Note.findOne({
      _id: req.params.id,
      ownerId: req.user.id,
      deletedAt: null,
    });
    if (!note) return invalidId(res);
    return res.status(200).json(note);
  } catch (error) {
    console.error("Error in getNoteById controller", error);
    return res.status(500).json({ message: "Couldn't open this note right now." });
  }
}

export async function createNote(req, res) {
  const { updates, errors } = validateNoteInput(req.body);
  if (Object.keys(errors).length) return validationError(res, errors);

  try {
    const savedNote = await Note.create({
      ownerId: req.user.id,
      ...updates,
    });
    return res.status(201).json(savedNote);
  } catch (error) {
    console.error("Error in createNote controller", error);
    return res.status(500).json({ message: "Couldn't save this note right now." });
  }
}

export async function updateNote(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res);

  const { updates, errors } = validateNoteInput(req.body, { partial: true });
  if (Object.keys(errors).length) return validationError(res, errors);
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "No valid changes were provided." });
  }

  try {
    const updatedNote = await Note.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id, deletedAt: null },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedNote) return invalidId(res);
    return res.status(200).json(updatedNote);
  } catch (error) {
    console.error("Error in updateNote controller", error);
    if (error.name === "ValidationError") {
      return validationError(res, { note: "Some note details are invalid." });
    }
    return res.status(500).json({ message: "Couldn't save your changes right now." });
  }
}

export async function moveToTrash(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res);

  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );
    if (!note) return invalidId(res);
    return res.status(200).json({ message: "Note moved to trash.", note });
  } catch (error) {
    console.error("Error moving note to trash", error);
    return res.status(500).json({ message: "Couldn't move this note to trash." });
  }
}

export async function restoreNote(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res);

  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id, deletedAt: { $ne: null } },
      { $set: { deletedAt: null } },
      { new: true, runValidators: true }
    );
    if (!note) return invalidId(res);
    return res.status(200).json({ message: "Note restored.", note });
  } catch (error) {
    console.error("Error restoring note", error);
    return res.status(500).json({ message: "Couldn't restore this note." });
  }
}

export async function permanentlyDeleteNote(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res);

  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.user.id,
      deletedAt: { $ne: null },
    });
    if (!note) return invalidId(res);
    return res.status(200).json({ message: "Note permanently deleted." });
  } catch (error) {
    console.error("Error permanently deleting note", error);
    return res.status(500).json({ message: "Couldn't permanently delete this note." });
  }
}

export async function emptyTrash(req, res) {
  try {
    const result = await Note.deleteMany({
      ownerId: req.user.id,
      deletedAt: { $ne: null },
    });
    return res.status(200).json({ message: "Trash emptied.", deletedCount: result.deletedCount });
  } catch (error) {
    console.error("Error emptying trash", error);
    return res.status(500).json({ message: "Couldn't empty your trash right now." });
  }
}

// Keep DELETE /:id backward-compatible, but make it recoverable by moving to trash.
export const deleteNote = moveToTrash;
