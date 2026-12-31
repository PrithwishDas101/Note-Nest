const BackendWakeOverlay = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      className="backend-wake-overlay"
      role="status"
      aria-label="Connecting to NoteNest"
      aria-live="polite"
    >
      <div className="wake-orbit" aria-hidden="true">
        <span className="wake-orbit__ring wake-orbit__ring--outer" />
        <span className="wake-orbit__ring wake-orbit__ring--inner" />
        <span className="wake-orbit__core" />
        <span className="wake-orbit__satellite wake-orbit__satellite--one" />
        <span className="wake-orbit__satellite wake-orbit__satellite--two" />
      </div>
    </div>
  );
};

export default BackendWakeOverlay;
