import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100000,
    },
    category: {
      type: String,
      required: true,
      default: "General",
      trim: true,
      maxlength: 40,
    },
    tags: {
      type: [{ type: String, trim: true, maxlength: 24 }],
      default: [],
      validate: {
        validator: (tags) => Array.isArray(tags) && tags.length <= 10,
        message: "A note can have at most 10 tags.",
      },
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Supports the authenticated user's active-note listing and updated-date sorting.
noteSchema.index({ ownerId: 1, deletedAt: 1, updatedAt: -1 });

const Note = mongoose.model("Note", noteSchema);

export default Note;
