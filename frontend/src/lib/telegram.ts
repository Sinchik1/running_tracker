export function getTelegramWebApp(): Window['Telegram'] extends { WebApp: infer W } ? W : never {
  if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
    const tg = window.Telegram.WebApp
    tg.ready()
    tg.expand()
    return tg as never
  }
  return null as never
}

export function getTelegramUser(): { id: number; first_name?: string; last_name?: string; username?: string } | null {
  const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined
  return tg?.initDataUnsafe?.user ?? null
}
