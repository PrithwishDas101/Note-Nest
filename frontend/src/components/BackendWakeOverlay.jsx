import { NotebookPen, RotateCw } from "lucide-react";

const BackendWakeOverlay = ({ visible, checking, onRetry }) => {
  if (!visible) return null;

  return (
    <div data-theme="forest" className="backend-wake-overlay" role="status" aria-live="polite">
      <div className="backend-wake-card">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
          {checking ? <NotebookPen className="wake-note__icon size-4" strokeWidth={1.7} /> : <NotebookPen className="size-4" strokeWidth={1.7} />}
        </span>
        <span className="min-w-0 text-xs leading-5 text-base-content/75">
          {checking ? "Connecting to NoteNest…" : "Notes service is unavailable. Sign-in remains available."}
        </span>
        {!checking && (
          <button type="button" onClick={onRetry} className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-primary/20 px-3 text-xs font-semibold text-primary transition hover:bg-primary/10">
            <RotateCw size={12} /> Retry
          </button>
        )}
      </div>
    </div>
  );
};

export default BackendWakeOverlay;
