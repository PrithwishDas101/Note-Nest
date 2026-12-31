import { NotebookPen } from "lucide-react";

const BackendWakeOverlay = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      className="backend-wake-overlay"
      role="status"
      aria-label="Connecting to NoteNest"
      aria-live="polite"
    >
      <div className="wake-note" aria-hidden="true">
        <NotebookPen className="wake-note__icon" strokeWidth={1.7} />
      </div>
    </div>
  );
};

export default BackendWakeOverlay;
