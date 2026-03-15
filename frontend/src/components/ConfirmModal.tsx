type Props = {
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}

export default function ConfirmModal({ message, confirmLabel, cancelLabel, onConfirm, onCancel, danger }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onCancel}>
      <div
        className="rounded-2xl bg-tg-secondary p-4 w-full max-w-sm shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-tg-text mb-4">{message}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2 rounded-xl bg-black/20 text-tg-text font-medium"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-2 rounded-xl font-medium ${danger ? 'bg-red-500 text-white' : 'bg-tg-button text-tg-button-text'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
