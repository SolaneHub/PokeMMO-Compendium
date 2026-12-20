import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

interface ConfirmationModalProps {
  message: string;
  title: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmationModal = ({
  message,
  title,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 z-100 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-none bg-transparent p-0"
      onCancel={onCancel}
      onClose={onCancel}
    >
      <button
        type="button"
        className="fixed inset-0 h-full w-full animate-[fade-in_0.2s_ease-out] border-none bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        aria-label="Close backdrop"
      />
      <div className="relative z-10 flex max-h-[85vh] w-100 max-w-[90vw] animate-[scale-in_0.3s_ease-out] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1a1b20] shadow-2xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/5 p-4 text-white">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="transition-colors hover:text-slate-300"
          >
            <X size={24} />
          </button>
        </div>
        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 text-white">
          <p className="">{message}</p>
        </div>
        {/* Modal Footer */}
        <div className="flex justify-end gap-3 border-t border-white/5 p-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-white/5 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-white/10"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default ConfirmationModal;
