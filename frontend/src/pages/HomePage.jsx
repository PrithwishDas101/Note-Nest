import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, NotebookText, Pin, Download, Trash2, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../components/Navbar.jsx";
import RateLimitedUI from "../components/RateLimitedUI.jsx";
import NoteCard from "../components/NoteCard.jsx";
import api from "../lib/axios.js";
import NotesNotFound from "../components/NotesNotFound.jsx";
import { exportNotesJson, exportNotesMarkdown } from "../lib/exportNotes.js";

const HomePage = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateLimited, setRateLimited] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("updated");
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [activeTag, setActiveTag] = useState("");
  const [activeCategory, setActiveCategory] = useState("");

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setRateLimited(false);
    try {
      const response = await api.get(showTrash ? "/notes/trash" : "/notes");
      setNotes(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      if (error.response?.status === 429) {
        setRateLimited(true);
      } else {
        setLoadError(true);
        toast.error(error.response?.data?.message || "Couldn't load your notes. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [showTrash]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const categories = useMemo(() =>
    [...new Set(notes.map((note) => note.category || "General"))].sort((a, b) => a.localeCompare(b)),
  [notes]);

  const tags = useMemo(() =>
    [...new Set(notes.flatMap((note) => Array.isArray(note.tags) ? note.tags : []))].sort((a, b) => a.localeCompare(b)),
  [notes]);

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return [...notes]
      .filter((note) => {
        const noteTags = Array.isArray(note.tags) ? note.tags : [];
        const matchesSearch = !query ||
          note.title?.toLocaleLowerCase().includes(query) ||
          note.content?.toLocaleLowerCase().includes(query) ||
          note.category?.toLocaleLowerCase().includes(query) ||
          noteTags.some((tag) => tag.toLocaleLowerCase().includes(query));
        const matchesTag = !activeTag || noteTags.some((tag) => tag.toLocaleLowerCase() === activeTag.toLocaleLowerCase());
        const matchesCategory = !activeCategory || (note.category || "General") === activeCategory;
        return matchesSearch && matchesTag && matchesCategory && (!showPinnedOnly || note.pinned);
      })
      .sort((a, b) => {
        if (!showTrash && Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (sortBy === "title") return (a.title || "").localeCompare(b.title || "");
        if (sortBy === "category") return (a.category || "General").localeCompare(b.category || "General");
        if (showTrash) return new Date(b.deletedAt || b.updatedAt).getTime() - new Date(a.deletedAt || a.updatedAt).getTime();
        const dateA = new Date(sortBy === "created" ? a.createdAt : (a.updatedAt || a.createdAt)).getTime();
        const dateB = new Date(sortBy === "created" ? b.createdAt : (b.updatedAt || b.createdAt)).getTime();
        return dateB - dateA;
      });
  }, [notes, search, sortBy, showPinnedOnly, showTrash, activeTag, activeCategory]);

  const pinnedCount = notes.filter((note) => note.pinned).length;

  const clearFilters = () => {
    setSearch("");
    setShowPinnedOnly(false);
    setActiveTag("");
    setActiveCategory("");
  };

  const changeView = (trash) => {
    setShowTrash(trash);
    clearFilters();
    setSortBy("updated");
  };

  const handleEmptyTrash = async () => {
    if (!notes.length) return;
    if (!window.confirm(`Permanently delete all ${notes.length} notes in Trash? This cannot be undone.`)) return;
    try {
      await api.delete("/notes/trash");
      setNotes([]);
      toast.success("Trash emptied.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't empty your trash.");
    }
  };

  return (
    <div className="min-h-screen bg-base-300">
      <Navbar />
      <main className="page-shell">
        {rateLimited && <RateLimitedUI />}
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8">
          <section className="animate-fade-up mb-9 flex flex-col gap-7 md:mb-11 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                {showTrash ? "A second chance" : "Your personal space"}
              </p>
              <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.065em] text-base-content sm:text-5xl lg:text-6xl">
                {showTrash ? <>The <span className="text-base-content/50">trash.</span></> : <>Thoughts, <span className="text-base-content/50">kept close.</span></>}
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-base-content/60 sm:text-base">
                {showTrash ? "Notes here can be restored or permanently deleted." : "A little room for the ideas you don’t want to lose."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-base-content/10 bg-base-content/[0.025] px-4 py-3 md:min-w-[150px]">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><NotebookText className="size-5" /></span>
                <div>
                  <p className="text-2xl font-semibold leading-none tracking-tight text-base-content">{notes.length}</p>
                  <p className="mt-1.5 text-xs text-base-content/50">{showTrash ? "in trash" : notes.length === 1 ? "note saved" : "notes saved"}</p>
                </div>
              </div>
              {showTrash ? (
                <button type="button" onClick={handleEmptyTrash} disabled={!notes.length || loading} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-error/20 px-4 text-sm font-semibold text-error/80 transition hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-40">
                  <Trash2 size={15} /> Empty trash
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => exportNotesJson(notes)} disabled={!notes.length || loading} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-base-content/10 px-3 text-sm font-medium text-base-content/65 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"><Download size={15} /> JSON backup</button>
                  <button type="button" onClick={() => exportNotesMarkdown(notes)} disabled={!notes.length || loading} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-base-content/10 px-3 text-sm font-medium text-base-content/65 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"><Download size={15} /> Markdown</button>
                </div>
              )}
            </div>
          </section>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-base-content/10 bg-base-content/[0.025] p-1">
              <button type="button" onClick={() => changeView(false)} aria-pressed={!showTrash} className={"inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition " + (!showTrash ? "bg-primary text-primary-content shadow-sm" : "text-base-content/55 hover:text-base-content")}>
                <NotebookText size={14} /> Notes
              </button>
              <button type="button" onClick={() => changeView(true)} aria-pressed={showTrash} className={"inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition " + (showTrash ? "bg-primary text-primary-content shadow-sm" : "text-base-content/55 hover:text-base-content")}>
                <Trash2 size={14} /> Trash
              </button>
            </div>
            {showTrash && (
              <button type="button" onClick={() => changeView(false)} className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/50 hover:text-primary"><RotateCcw size={13} /> Back to notes</button>
            )}
          </div>

          <section aria-label="Find and organize notes" className="mb-5 flex flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-content/[0.025] p-3 sm:flex-row sm:items-center sm:p-3.5">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-base-content/40" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles, content, tags..." aria-label="Search notes" className="editor-field min-h-11 rounded-xl pl-11 pr-4 text-sm" />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-base-content/10 px-3 text-sm text-base-content/60 sm:flex-none">
                <SlidersHorizontal className="size-4 shrink-0 text-base-content/50" />
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="min-w-0 flex-1 cursor-pointer bg-transparent pr-1 text-sm outline-none sm:w-[130px]" aria-label="Sort notes">
                  <option value="updated">Recently updated</option>
                  <option value="created">Recently created</option>
                  <option value="title">Title A–Z</option>
                  <option value="category">Category</option>
                </select>
              </label>

              <label className="flex min-h-11 flex-1 items-center rounded-xl border border-base-content/10 px-3 sm:flex-none">
                <select value={activeCategory} onChange={(event) => setActiveCategory(event.target.value)} className="min-w-0 flex-1 cursor-pointer bg-transparent text-sm text-base-content/65 outline-none sm:w-[135px]" aria-label="Filter by category">
                  <option value="">All categories</option>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>

              {!showTrash && (
                <button type="button" onClick={() => setShowPinnedOnly((value) => !value)} aria-pressed={showPinnedOnly} className={"inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors " + (showPinnedOnly ? "border-primary/40 bg-primary/10 text-primary" : "border-base-content/10 text-base-content/60 hover:bg-base-content/5")}>
                  <Pin className="size-4" /><span>Pinned</span><span className="text-xs opacity-70">{pinnedCount}</span>
                </button>
              )}
            </div>
          </section>

          {tags.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2" aria-label="Filter by tag">
              <span className="mr-1 text-xs text-base-content/45">Tags</span>
              <button type="button" onClick={() => setActiveTag("")} aria-pressed={!activeTag} className={"rounded-full border px-3 py-1.5 text-xs font-medium transition " + (!activeTag ? "border-primary/30 bg-primary/10 text-primary" : "border-base-content/10 text-base-content/55 hover:text-base-content")}>All</button>
              {tags.map((tag) => (
                <button key={tag} type="button" onClick={() => setActiveTag(activeTag === tag ? "" : tag)} aria-pressed={activeTag === tag} className={"rounded-full border px-3 py-1.5 text-xs font-medium transition " + (activeTag === tag ? "border-primary/30 bg-primary/10 text-primary" : "border-base-content/10 text-base-content/55 hover:text-base-content")}>{tag}</button>
              ))}
            </div>
          )}

          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-base-content/80">
              {showTrash ? "Deleted notes" : showPinnedOnly ? "Pinned notes" : search.trim() || activeTag || activeCategory ? "Filtered notes" : "All notes"}
            </h2>
            <p className="text-xs tabular-nums text-base-content/40">{visibleNotes.length} {visibleNotes.length === 1 ? "result" : "results"}</p>
          </div>

          {loading && (
            <div className="surface-panel flex min-h-56 flex-col items-center justify-center rounded-3xl text-base-content/60" role="status">
              <span className="loading loading-spinner loading-md text-primary" />
              <p className="mt-4 text-sm">{showTrash ? "Opening your trash..." : "Gathering your notes..."}</p>
            </div>
          )}

          {!loading && (loadError || rateLimited) && (
            <section className="surface-panel rounded-3xl px-6 py-12 text-center">
              <h2 className="text-xl font-semibold tracking-tight">{rateLimited ? "A little pause." : "Your notes are taking a moment."}</h2>
              <p className="mt-2 text-sm text-base-content/60">{rateLimited ? "You've made several requests. Wait a moment, then retry." : "Check your connection and give it another try."}</p>
              <button type="button" onClick={fetchNotes} className="primary-action mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-content">Try again</button>
            </section>
          )}

          {!loading && !loadError && !rateLimited && visibleNotes.length === 0 && (
            showTrash ? (
              <section className="surface-panel rounded-3xl px-6 py-14 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Trash2 size={23} /></div>
                <h2 className="mt-5 text-xl font-semibold tracking-tight">{notes.length ? "No matching deleted notes." : "Your trash is empty."}</h2>
                <p className="mt-2 text-sm text-base-content/60">Notes you move to trash will appear here, where you can restore them or delete them permanently.</p>
                {(search || activeTag || activeCategory) && <button type="button" onClick={clearFilters} className="mt-4 text-sm font-semibold text-primary hover:underline">Clear filters</button>}
              </section>
            ) : (
              <NotesNotFound hasSearch={Boolean(search.trim() || showPinnedOnly || activeTag || activeCategory)} onClearSearch={clearFilters} />
            )
          )}

          {!loading && !loadError && !rateLimited && visibleNotes.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {visibleNotes.map((note, index) => (
                <div key={note._id} style={{ animationDelay: Math.min(index, 8) * 35 + "ms" }}>
                  <NoteCard note={note} setNotes={setNotes} isTrash={showTrash} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default HomePage;
