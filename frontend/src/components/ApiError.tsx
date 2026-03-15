type Props = {
  message?: string
  onRetry: () => void
}

export default function ApiError({ message = 'Сервер временно недоступен. Проверьте интернет.', onRetry }: Props) {
  return (
    <div className="rounded-2xl bg-tg-secondary p-4 text-center">
      <p className="text-tg-hint text-sm mb-3">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 rounded-xl bg-tg-button text-tg-button-text text-sm font-medium"
      >
        Повторить
      </button>
    </div>
  )
}
