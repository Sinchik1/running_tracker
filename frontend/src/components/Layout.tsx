import { Outlet, useLocation, useNavigate } from 'react-router-dom'

const NAV = [
  { path: '/', label: 'Главная', icon: '🏠' },
  { path: '/add', label: 'Добавить', icon: '➕' },
  { path: '/calendar', label: 'Календарь', icon: '📅' },
  { path: '/stats', label: 'Статистика', icon: '📊' },
  { path: '/leaderboard', label: 'Рейтинг', icon: '🏆' },
]

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col bg-tg-bg text-tg-text">
      <main className="flex-1 overflow-auto px-4 py-4 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-0 right-0 border-t border-white/10 bg-tg-secondary safe-bottom z-10">
        <div className="flex justify-around items-center h-14">
          {NAV.map(({ path, label, icon }) => {
            const active = location.pathname === path || (path !== '/' && location.pathname.startsWith(path))
            return (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                className={`flex flex-col items-center justify-center min-w-[64px] py-2 rounded-lg transition-colors ${
                  active ? 'text-tg-link font-medium' : 'text-tg-hint'
                }`}
              >
                <span className="text-lg">{icon}</span>
                <span className="text-xs">{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
