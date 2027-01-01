import { Link } from "react-router-dom";
import { Pin, PinOff, Trash2, ArrowUpRight, RotateCcw, ShieldAlert } from "lucide-react";
import { formatDate } from "../lib/utills.js";
import api from "../lib/axios.js";
import toast from "react-hot-toast";

const NoteCard = ({ note, setNotes, isTrash = false }) => {
  const handleTrash = async () => {
    try {
      await api.post("/notes/" + note._id + "/trash");
      setNotes((current) => current.filter((item) => item._id !== note._id));
      toast.success("Note moved to trash. You can restore it anytime.");
    } catch (error) {
      toast.error(error.response?.status === 429
        ? "Too many requests. Try again shortly."
        : error.response?.data?.message || "Couldn't move this note to trash.");
    }
  };

  const handleRestore = async () => {
    try {
      await api.post("/notes/" + note._id + "/restore");
      setNotes((current) => current.filter((item) => item._id !== note._id));
      toast.success("Note restored.");
    } catch (error) {
      toast.error(error.response?.status === 429
        ? "Too many requests. Try again shortly."
        : error.response?.data?.message || "Couldn't restore this note.");
    }
  };

  const handlePermanentDelete = async () => {
    if (!window.confirm("Permanently delete this note? This cannot be undone.")) return;
    try {
      await api.delete("/notes/" + note._id + "/permanent");
      setNotes((current) => current.filter((item) => item._id !== note._id));
      toast.success("Note permanently deleted.");
    } catch (error) {
      toast.error(error.response?.status === 429
        ? "Too many requests. Try again shortly."
        : error.response?.data?.message || "Couldn't permanently delete this note.");
    }
  };

  const handlePin = async () => {
    try {
      const response = await api.put("/notes/" + note._id, {
        pinned: !note.pinned,
      });
      setNotes((current) =>
        current.map((item) => item._id === note._id ? response.data : item)
      );
      toast.success(response.data.pinned ? "Note pinned" : "Note unpinned");
    } catch (error) {
      toast.error(error.response?.status === 429
        ? "Too many requests. Try again shortly."
        : error.response?.data?.message || "Couldn't update this note.");
    }
  };

  const content = (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/90">
          <span className="size-1.5 rounded-full bg-primary" />
          {note.category || "General"}
        </span>
        <span className="text-xs text-base-content/50">
          {formatDate(new Date(isTrash ? note.deletedAt || note.updatedAt : note.updatedAt || note.createdAt))}
        </span>
      </div>

      <h2 className="mb-2 line-clamp-2 break-words text-lg font-semibold leading-snug tracking-[-0.035em] text-base-content sm:text-xl">
        {note.title}
      </h2>
      <p className="line-clamp-4 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-base-content/60">
        {note.content}
      </p>

      {Array.isArray(note.tags) && note.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {note.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-[10px] font-medium text-primary/85">{tag}</span>
          ))}
          {note.tags.length > 4 && <span className="px-1 py-1 text-[10px] text-base-content/40">+{note.tags.length - 4}</span>}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-base-content/10 pt-4">
        <span className="text-xs font-medium text-base-content/50">
          {isTrash ? "In trash" : note.pinned ? "Pinned note" : "Open note"}
        </span>
        {!isTrash && <ArrowUpRight className="size-4 text-base-content/40 transition-transform duration-200 group-hover:-translate-y-0.5" />}
      </div>
    </>
  );

  return (
    <article className={"note-card animate-fade-up flex min-h-[248px] flex-col rounded-2xl " + (isTrash ? "opacity-90" : "")}>
      {isTrash ? (
        <div className="flex flex-1 flex-col p-5 sm:p-6">{content}</div>
      ) : (
        <Link
          to={"/note/" + note._id}
          className="group flex flex-1 flex-col rounded-2xl p-5 focus-visible:outline-offset-[-4px] sm:p-6"
          aria-label={"Open note: " + note.title}
        >
          {content}
        </Link>
      )}

      <div className="flex items-center justify-end gap-1 px-4 pb-3 sm:px-5">
        {isTrash ? (
          <>
            <button
              type="button"
              onClick={handleRestore}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-offset-2"
              aria-label="Restore note"
            >
              <RotateCcw className="size-3.5" /> Restore
            </button>
            <button
              type="button"
              onClick={handlePermanentDelete}
              className="inline-flex size-9 items-center justify-center rounded-full text-base-content/50 transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-offset-2"
              aria-label="Permanently delete note"
              title="Permanently delete"
            >
              <ShieldAlert className="size-4" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handlePin}
              className="inline-flex size-9 items-center justify-center rounded-full text-base-content/50 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-offset-2"
              aria-label={note.pinned ? "Unpin note" : "Pin note"}
              title={note.pinned ? "Unpin note" : "Pin note"}
            >
              {note.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
            </button>
            <button
              type="button"
              onClick={handleTrash}
              className="inline-flex size-9 items-center justify-center rounded-full text-base-content/50 transition-colors hover:bg-error/10 hover:text-error focus-visible:outline-offset-2"
              aria-label="Move note to trash"
              title="Move to trash"
            >
              <Trash2 className="size-4" />
            </button>
          </>
        )}
      </div>
    </article>
  );
};

export default NoteCard;
