export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-32 bg-white/10 rounded-lg" />
      <div className="rounded-2xl bg-tg-secondary p-4 space-y-3">
        <div className="h-4 w-24 bg-white/10 rounded" />
        <div className="h-3 w-full bg-white/10 rounded-full" />
        <div className="h-10 w-full bg-white/10 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-2xl bg-tg-secondary p-4 h-20 bg-white/10" />
        ))}
      </div>
      <div className="space-y-2">
        <div className="h-4 w-28 bg-white/10 rounded" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-white/10" />
        ))}
      </div>
    </div>
  )
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-2 animate-pulse">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-14 rounded-xl bg-white/10" />
      ))}
    </div>
  )
}
