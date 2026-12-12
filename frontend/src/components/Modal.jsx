import { useEffect } from "react";

const TONE_STYLES = {
  success: {
    badge: "bg-[#e9f8ef] text-[#18864b]",
    icon: "✓",
    label: "SUCCESS",
  },
  error: {
    badge: "bg-[#fdecec] text-[#b42318]",
    icon: "!",
    label: "ERROR",
  },
  warning: {
    badge: "bg-[#fff5f0] text-[#ff571b]",
    icon: "!",
    label: "NOTICE",
  },
  info: {
    badge: "bg-[#eef4ff] text-[#1d4ed8]",
    icon: "i",
    label: "INFO",
  },
};

export default function Modal({
  isOpen,
  title,
  message,
  type = "info",
  confirmText = "OK",
  cancelText = "Cancel",
  showCancel = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tone = TONE_STYLES[type] || TONE_STYLES.info;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ww-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-xl bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.2)] font-inter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${tone.badge}`}
            >
              {tone.icon}
            </span>
            <span
              className={`rounded px-2 py-1 text-[10px] font-extrabold tracking-[0.8px] ${tone.badge}`}
            >
              {tone.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-base text-[#777] hover:bg-[#f4f4f5] hover:text-[#111]"
          >
            ✕
          </button>
        </div>

        {title && (
          <h2
            id="ww-modal-title"
            className="mb-2 text-lg font-extrabold text-[#172033]"
          >
            {title}
          </h2>
        )}

        <p className="mb-6 text-sm leading-relaxed text-[#555]">{message}</p>

        <div className="flex justify-end gap-2.5">
          {showCancel && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-md border border-[#d4d8df] bg-white px-4 py-2.5 text-xs font-bold text-[#333] transition-colors hover:bg-[#f8f9fa]"
            >
              {cancelText}
            </button>
          )}

          <button
            type="button"
            autoFocus
            onClick={onConfirm}
            className="cursor-pointer rounded-md border-none bg-[#ff571b] px-5 py-2.5 text-xs font-extrabold tracking-[0.4px] text-white transition-colors hover:bg-[#e84912]"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
