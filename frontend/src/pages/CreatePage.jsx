import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, FileText, Eye, PencilLine, RotateCcw, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import api from "../lib/axios.js";
import Navbar from "../components/Navbar.jsx";
import MarkdownPreview from "../components/MarkdownPreview.jsx";
import { useAuth } from "../context/useAuth.js";
import { clearDraft, parseTagInput, readDraft, writeDraft } from "../lib/noteDrafts.js";

const CATEGORY_SUGGESTIONS = ["General", "College", "Programming", "Personal", "Ideas", "Projects", "Work"];

const CreatePage = () => {
  const { user } = useAuth();
  const [initialDraft] = useState(() => readDraft(user?.id, "new"));
  const [title, setTitle] = useState(initialDraft?.title || "");
  const [content, setContent] = useState(initialDraft?.content || "");
  const [category, setCategory] = useState(initialDraft?.category || "General");
  const [tagsInput, setTagsInput] = useState((initialDraft?.tags || []).join(", "));
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [draftSaved, setDraftSaved] = useState(Boolean(initialDraft));
  const navigate = useNavigate();

  const tags = useMemo(() => parseTagInput(tagsInput), [tagsInput]);

  useEffect(() => {
    if (initialDraft) toast.success("Your unfinished draft was restored.");
  }, [initialDraft]);

  const updateLocalDraft = (changes = {}) => {
    if (!user?.id) return;

    const nextTitle = changes.title ?? title;
    const nextContent = changes.content ?? content;
    const nextCategory = changes.category ?? category;
    const nextTagsInput = changes.tagsInput ?? tagsInput;
    const nextTags = parseTagInput(nextTagsInput);
    const hasContent = nextTitle.trim() || nextContent.trim() ||
      (nextCategory.trim() && nextCategory.trim() !== "General") || nextTags.length;

    if (!hasContent) {
      clearDraft(user.id, "new");
      setDraftSaved(false);
      return;
    }

    setDraftSaved(writeDraft(user.id, "new", {
      title: nextTitle,
      content: nextContent,
      category: nextCategory,
      tags: nextTags,
    }));
  };

  const discardDraft = () => {
    if (!window.confirm("Discard this unfinished draft?")) return;
    clearDraft(user?.id, "new");
    setTitle("");
    setContent("");
    setCategory("General");
    setTagsInput("");
    setPreview(false);
    setDraftSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const cleanCategory = category.trim() || "General";

    if (!cleanTitle || !cleanContent) {
      toast.error("Add a title and some content before saving.");
      return;
    }
    if (cleanTitle.length > 160 || cleanCategory.length > 40 || tags.some((tag) => tag.length > 24)) {
      toast.error("Please check the title, category, and tag length limits.");
      return;
    }
    if (tags.length > 10) {
      toast.error("A note can have at most 10 tags.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/notes", {
        title: cleanTitle,
        content: cleanContent,
        category: cleanCategory,
        tags,
      });
      clearDraft(user?.id, "new");
      toast.success("Your note is saved.");
      navigate("/");
    } catch (error) {
      const message = error.response?.data?.message;
      toast.error(error.response?.status === 429
        ? "You're saving notes a little too quickly. Try again shortly."
        : message || "Couldn't save this note. Your draft is still saved on this device.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-300">
      <Navbar />
      <main className="page-shell px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className="mx-auto max-w-3xl">
          <Link to="/" className="mb-8 inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-base-content/60 transition-colors hover:bg-base-content/5 hover:text-base-content">
            <ArrowLeft className="size-4" />
            Back to your notes
          </Link>

          <section className="animate-fade-up mb-7 sm:mb-9">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" />
              Make room for a thought
            </div>
            <h1 className="text-4xl font-semibold tracking-[-0.065em] text-base-content sm:text-5xl">A new note.</h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-base-content/60 sm:text-base">
              It doesn’t have to be perfect. Just get it out of your head and somewhere safe.
            </p>
          </section>

          <form onSubmit={handleSubmit} className="surface-panel overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center gap-3 border-b border-base-content/10 px-5 py-4 sm:px-8">
              <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-base-content/50">
                <FileText className="size-4 shrink-0" />
                <span>New note</span>
                <span className="ml-auto tabular-nums">{content.length.toLocaleString()} characters</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={draftSaved ? "text-primary" : "text-base-content/40"}>
                  {draftSaved ? "Draft saved on this device" : "Draft not saved yet"}
                </span>
                {draftSaved && <button type="button" onClick={discardDraft} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-base-content/50 hover:bg-base-content/5 hover:text-error"><RotateCcw size={13} /> Discard</button>}
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <label htmlFor="note-title" className="mb-3 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Title</label>
              <input
                id="note-title"
                type="text"
                value={title}
                onChange={(event) => { const value = event.target.value; setTitle(value); updateLocalDraft({ title: value }); }}
                maxLength={160}
                placeholder="Give this thought a name"
                autoFocus
                required
                className="editor-field min-h-14 rounded-xl px-4 text-lg font-medium tracking-tight sm:text-xl"
              />

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Category</span>
                  <input
                    list="note-category-suggestions"
                    type="text"
                    value={category}
                    onChange={(event) => { const value = event.target.value; setCategory(value); updateLocalDraft({ category: value }); }}
                    maxLength={40}
                    placeholder="General"
                    className="editor-field min-h-11 rounded-xl px-4 text-sm"
                  />
                  <datalist id="note-category-suggestions">
                    {CATEGORY_SUGGESTIONS.map((item) => <option key={item} value={item} />)}
                  </datalist>
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Tags</span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(event) => { const value = event.target.value; setTagsInput(value); updateLocalDraft({ tagsInput: value }); }}
                    placeholder="e.g. Java, Exam, Ideas"
                    className="editor-field min-h-11 rounded-xl px-4 text-sm"
                    aria-describedby="note-tags-help"
                  />
                  <span id="note-tags-help" className="mt-1.5 block text-xs text-base-content/40">Separate tags with commas · Up to 10 tags</span>
                </label>
              </div>

              <div className="mb-3 mt-7 flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="note-content" className="text-xs font-semibold uppercase tracking-[0.15em] text-base-content/50">Your thoughts</label>
                <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-base-content/10 px-3 text-xs font-medium text-base-content/65 transition hover:border-primary/30 hover:text-primary" aria-pressed={preview}>
                  {preview ? <PencilLine size={14} /> : <Eye size={14} />}
                  {preview ? "Edit Markdown" : "Preview Markdown"}
                </button>
              </div>

              {preview ? (
                <div className="editor-field min-h-[280px] rounded-xl p-4 sm:min-h-[360px]" aria-label="Markdown preview">
                  <MarkdownPreview content={content} />
                </div>
              ) : (
                <textarea
                  id="note-content"
                  value={content}
                  onChange={(event) => { const value = event.target.value; setContent(value); updateLocalDraft({ content: value }); }}
                  placeholder={"Start anywhere...\n\nMarkdown is supported. Try # Heading, **bold**, - lists, or `code`."}
                  required
                  rows={12}
                  maxLength={100000}
                  className="editor-field min-h-[280px] resize-y rounded-xl px-4 py-4 text-sm leading-7 sm:min-h-[360px]"
                />
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-base-content/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <p className="text-xs text-base-content/50">Your unfinished draft is saved locally on this device.</p>
              <div className="flex items-center justify-end gap-3">
                <Link to="/" className="rounded-full px-4 py-2.5 text-sm font-medium text-base-content/60 transition-colors hover:bg-base-content/5">Cancel</Link>
                <button type="submit" disabled={loading} className="primary-action inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-content">
                  {loading ? <span className="loading loading-spinner loading-xs" /> : <Check className="size-4" />}
                  {loading ? "Saving..." : "Create note"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CreatePage;
