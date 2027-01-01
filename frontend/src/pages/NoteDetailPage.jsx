import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Check, Clock3, FileText, Trash2, Eye, PencilLine, Download, RotateCw } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../lib/axios.js";
import { formatDate } from "../lib/utills.js";
import Navbar from "../components/Navbar.jsx";
import MarkdownPreview from "../components/MarkdownPreview.jsx";
import { useAuth } from "../context/useAuth.js";
import { clearDraft, noteFields, parseTagInput, readDraft, sameNoteFields, writeDraft } from "../lib/noteDrafts.js";
import { exportSingleNoteMarkdown } from "../lib/exportNotes.js";

const CATEGORY_SUGGESTIONS = ["General", "College", "Programming", "Personal", "Ideas", "Projects", "Work"];

const NoteDetailPage = () => {
  const { user } = useAuth();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(false);
  const [saveStatus, setSaveStatus] = useState("saved");
  const [tagsInput, setTagsInput] = useState("");
  const baselineRef = useRef(null);
  const latestFieldsRef = useRef(null);
  const saveTimerRef = useRef(null);
  const saveQueueRef = useRef(Promise.resolve());
  const navigate = useNavigate();
  const { id } = useParams();
  const tags = useMemo(() => parseTagInput(tagsInput), [tagsInput]);

  const fetchNote = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const response = await api.get("/notes/" + id);
      const serverNote = response.data;
      const serverFields = noteFields(serverNote);
      const localDraft = readDraft(user?.id, id);
      const serverUpdatedAt = new Date(serverNote.updatedAt || serverNote.createdAt || 0).getTime();
      const recovered = Boolean(localDraft && localDraft.updatedAt > serverUpdatedAt);
      const initialNote = recovered ? { ...serverNote, ...localDraft } : serverNote;

      baselineRef.current = serverFields;
      latestFieldsRef.current = noteFields(initialNote);
      setNote(initialNote);
      setTagsInput((initialNote.tags || []).join(", "));
      setSaveStatus(recovered ? "draft" : "saved");
      if (recovered) toast.success("Recovered unsaved changes from this device.");
      else clearDraft(user?.id, id);
    } catch (error) {
      if (error.response?.status === 404) {
        toast.error("This note no longer exists.");
        navigate("/", { replace: true });
      } else {
        setLoadError(true);
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate, user]);

  useEffect(() => {
    const timer = setTimeout(() => fetchNote(), 0);
    return () => {
      clearTimeout(timer);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [fetchNote]);

  const persistSnapshot = useCallback(async (fields) => {
    const request = saveQueueRef.current.then(() => api.put("/notes/" + id, fields));
    saveQueueRef.current = request.catch(() => undefined);

    try {
      const response = await request;
      baselineRef.current = noteFields(response.data);
      const latest = latestFieldsRef.current;
      if (sameNoteFields(latest, fields)) {
        clearDraft(user?.id, id);
        setSaveStatus("saved");
      } else {
        setSaveStatus("draft");
      }
      return true;
    } catch {
      setSaveStatus("offline");
      return false;
    }
  }, [id, user]);

  useEffect(() => {
    if (!note || loading || !baselineRef.current) return;
    const fields = {
      title: note.title,
      content: note.content,
      category: note.category || "General",
      tags,
    };
    latestFieldsRef.current = fields;

    const invalidTags = tags.length > 10 || tags.some((tag) => tag.length > 24);
    const invalidFields = fields.title.trim().length > 160 ||
      fields.content.trim().length > 100000 ||
      (fields.category || "General").trim().length > 40;
    if (invalidTags || invalidFields) {
      writeDraft(user?.id, id, fields);
      queueMicrotask(() => setSaveStatus("invalid"));
      return;
    }

    if (sameNoteFields(fields, baselineRef.current)) {
      queueMicrotask(() => setSaveStatus("saved"));
      return;
    }

    writeDraft(user?.id, id, fields);
    queueMicrotask(() => setSaveStatus("draft"));

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSaveStatus("saving");
      persistSnapshot(fields);
    }, 1200);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [note, tagsInput, loading, user, id, tags, persistSnapshot]);

  const handleSaveAndExit = async () => {
    if (!note || manualSaving) return;
    if (!note.title.trim() || !note.content.trim()) {
      toast.error("A title and some content are needed to save.");
      return;
    }
    if (note.title.trim().length > 160 || (note.category || "General").trim().length > 40 || tags.some((tag) => tag.length > 24) || tags.length > 10) {
      toast.error("Please check the title, category, and tag length limits.");
      return;
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setManualSaving(true);
    const fields = {
      title: note.title.trim(),
      content: note.content.trim(),
      category: note.category?.trim() || "General",
      tags,
    };
    writeDraft(user?.id, id, fields);

    try {
      await saveQueueRef.current;
      const response = await api.put("/notes/" + id, fields);
      baselineRef.current = noteFields(response.data);
      clearDraft(user?.id, id);
      toast.success("Changes saved.");
      navigate("/");
    } catch (error) {
      setSaveStatus("offline");
      toast.error(error.response?.data?.message || "Couldn't save your changes. Your draft is kept on this device.");
    } finally {
      setManualSaving(false);
    }
  };

  const handleMoveToTrash = async () => {
    if (!window.confirm("Move this note to trash? You can restore it later.")) return;
    if (!note.title.trim() || !note.content.trim() || note.title.trim().length > 160 ||
      note.content.trim().length > 100000 || (note.category || "General").trim().length > 40 ||
      tags.length > 10 || tags.some((tag) => tag.length > 24)) {
      toast.error("Fix the title, content, category, and tag limits before moving this note.");
      return;
    }

    setDeleting(true);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const fields = {
      title: note.title.trim(),
      content: note.content.trim(),
      category: note.category?.trim() || "General",
      tags,
    };
    writeDraft(user?.id, id, fields);

    try {
      await saveQueueRef.current;
      if (!sameNoteFields(fields, baselineRef.current)) {
        const response = await api.put("/notes/" + id, fields);
        baselineRef.current = noteFields(response.data);
      }
      await api.post("/notes/" + id + "/trash");
      clearDraft(user?.id, id);
      toast.success("Note moved to trash.");
      navigate("/");
    } catch (error) {
      setSaveStatus("offline");
      toast.error(error.response?.data?.message || "Couldn't move this note to trash. Your current edits are kept locally.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-300">
        <Navbar />
        <main className="page-shell grid place-items-center px-4">
          <div className="flex flex-col items-center gap-4 text-base-content/50" role="status">
            <span className="loading loading-spinner loading-md text-primary" />
            <p className="text-sm">Opening your note...</p>
          </div>
        </main>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-base-300">
        <Navbar />
        <main className="page-shell flex flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">We couldn't open this note.</h1>
          <p className="mt-2 max-w-md text-sm text-base-content/60">Your note may still be safe. Check your connection and retry.</p>
          <button type="button" onClick={fetchNote} className="primary-action mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-content"><RotateCw size={15} /> Try again</button>
          <Link to="/" className="mt-3 text-sm text-base-content/55 hover:text-primary">Back to notes</Link>
        </main>
      </div>
    );
  }

  if (!note) return null;

  const saveLabel = {
    saved: "All changes saved",
    draft: "Draft saved on this device",
    saving: "Saving changes…",
    offline: "Couldn't sync · Draft kept on this device",
    invalid: "Check title, category, and tag limits",
  }[saveStatus];

  return (
    <div className="min-h-screen bg-base-300">
      <Navbar />
      <main className="page-shell px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className="mx-auto max-w-3xl">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <Link to="/" className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-base-content/60 transition-colors hover:bg-base-content/5 hover:text-base-content">
              <ArrowLeft className="size-4" />
              All notes
            </Link>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => exportSingleNoteMarkdown(note)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-base-content/10 px-3 text-sm font-medium text-base-content/60 transition-colors hover:bg-base-content/5 hover:text-primary"><Download size={15} /> Export</button>
              <button type="button" onClick={handleMoveToTrash} disabled={deleting || manualSaving} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-error/20 px-3 text-sm font-medium text-error/80 transition-colors hover:bg-error/10 hover:text-error disabled:opacity-50 sm:px-4">
                {deleting ? <span className="loading loading-spinner loading-xs" /> : <Trash2 className="size-4" />}
                <span>{deleting ? "Moving..." : "Move to trash"}</span>
              </button>
            </div>
          </div>

          <section className="surface-panel animate-fade-up overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center gap-3 border-b border-base-content/10 px-5 py-4 sm:px-8">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><FileText className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-base-content">Edit note</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-base-content/50"><Clock3 className="size-3.5" /> Updated {formatDate(new Date(note.updatedAt || note.createdAt))}</p>
              </div>
              <span className={saveStatus === "offline" ? "text-xs text-warning" : "text-xs text-base-content/45"} role="status" aria-live="polite">{saveStatus === "saving" && <span className="loading loading-spinner loading-xs mr-1.5 align-middle" />}{saveLabel}</span>
            </div>

            <div className="p-5 sm:p-8">
              <label htmlFor="edit-title" className="mb-3 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Title</label>
              <input
                id="edit-title"
                type="text"
                value={note.title}
                maxLength={160}
                onChange={(event) => setNote({ ...note, title: event.target.value })}
                required
                className="editor-field min-h-14 rounded-xl px-4 text-lg font-medium tracking-tight sm:text-xl"
              />

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Category</span>
                  <input list="edit-note-categories" type="text" value={note.category || "General"} maxLength={40} onChange={(event) => setNote({ ...note, category: event.target.value })} className="editor-field min-h-11 rounded-xl px-4 text-sm" />
                  <datalist id="edit-note-categories">{CATEGORY_SUGGESTIONS.map((item) => <option key={item} value={item} />)}</datalist>
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Tags</span>
                  <input type="text" value={tagsInput} onChange={(event) => setTagsInput(event.target.value)} placeholder="e.g. Java, Exam, Ideas" className="editor-field min-h-11 rounded-xl px-4 text-sm" />
                  <span className="mt-1.5 block text-xs text-base-content/40">Separate tags with commas · Up to 10 tags</span>
                </label>
              </div>

              <div className="mb-3 mt-7 flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="edit-content" className="text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Content</label>
                <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-base-content/10 px-3 text-xs font-medium text-base-content/65 transition hover:border-primary/30 hover:text-primary" aria-pressed={preview}>
                  {preview ? <PencilLine size={14} /> : <Eye size={14} />}
                  {preview ? "Edit Markdown" : "Preview Markdown"}
                </button>
              </div>

              {preview ? (
                <div className="editor-field min-h-[320px] rounded-xl p-4 sm:min-h-[400px]" aria-label="Markdown preview">
                  <MarkdownPreview content={note.content} />
                </div>
              ) : (
                <textarea
                  id="edit-content"
                  value={note.content}
                  onChange={(event) => setNote({ ...note, content: event.target.value })}
                  required
                  rows={14}
                  maxLength={100000}
                  className="editor-field min-h-[320px] resize-y rounded-xl px-4 py-4 text-sm leading-7 sm:min-h-[400px]"
                />
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-base-content/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <p className="text-xs text-base-content/50">Edits sync automatically. A local recovery copy is kept until the server confirms the save.</p>
              <div className="flex items-center justify-end gap-3">
                <Link to="/" className="rounded-full px-4 py-2.5 text-sm font-medium text-base-content/60 transition-colors hover:bg-base-content/5">Back</Link>
                <button type="button" onClick={handleSaveAndExit} disabled={manualSaving || deleting} className="primary-action inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-content">
                  {manualSaving ? <span className="loading loading-spinner loading-xs" /> : <Check className="size-4" />}
                  {manualSaving ? "Saving..." : "Save & close"}
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default NoteDetailPage;
