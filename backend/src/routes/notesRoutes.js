import express from "express";
import {
  getAllNotes,
  getTrash,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  moveToTrash,
  restoreNote,
  permanentlyDeleteNote,
  emptyTrash,
} from "../controllers/notesControllers.js";

const router = express.Router();

// Static paths must be registered before /:id.
router.get("/trash", getTrash);
router.delete("/trash", emptyTrash);

router.get("/", getAllNotes);
router.post("/", createNote);
router.get("/:id", getNoteById);
router.put("/:id", updateNote);
router.post("/:id/trash", moveToTrash);
router.post("/:id/restore", restoreNote);
router.delete("/:id/permanent", permanentlyDeleteNote);
router.delete("/:id", deleteNote);

export default router;
