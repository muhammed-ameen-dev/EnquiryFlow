export default function AlertBanner({ type = "error", message, onClose }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "inherit",
            fontWeight: 700,
            padding: 0,
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}
