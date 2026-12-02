import type { RuntimeStatus, Theme } from '@/hooks'
import { ThemeToggle } from './ThemeToggle'

interface HeaderProps {
  runtimeStatus: RuntimeStatus
  runtimeError: string
  theme: Theme
  onToggleTheme: () => void
}

export function Header({
  runtimeStatus,
  runtimeError,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const statusLabel =
    runtimeStatus === 'loading'
      ? 'Memuat Pyodide...'
      : runtimeStatus === 'ready'
        ? 'Siap'
        : `Gagal: ${runtimeError}`

  return (
    <header className="app-header">
      <h1>Pelacakan Napas</h1>
      <div className="header-actions">
        <p className="status-tag" data-status={runtimeStatus} role="status">
          {statusLabel}
        </p>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  )
}
