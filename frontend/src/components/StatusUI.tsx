import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'

export function ComingSoonBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-lime/35 bg-accent-lime/10 px-3 py-1 text-xs font-semibold tracking-wide text-accent-lime">
      <span className="h-1.5 w-1.5 rounded-full bg-accent-lime" aria-hidden="true" />
      {label}
    </span>
  )
}

export function LoadingState({ message }: { message: string }) {
  return (
    <div
      className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-off-white/80"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-accent-lime" aria-hidden="true" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  )
}

export function AlertBanner({
  variant,
  title,
  message,
}: {
  variant: 'error' | 'success' | 'info'
  title?: string
  message: string
}) {
  const styles = {
    error: 'border-red-400/40 bg-red-950/50 text-red-100',
    success: 'border-accent-green/45 bg-emerald-dark/70 text-off-white',
    info: 'border-accent-lime/35 bg-forest-deep/85 text-off-white/90',
  }
  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles[variant]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent-lime" aria-hidden="true" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5 text-off-white/85' : ''}>{message}</p>
      </div>
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-off-white/20 bg-forest-deep/40 px-6 py-8 text-center text-sm text-off-white/70">
      {message}
    </div>
  )
}
