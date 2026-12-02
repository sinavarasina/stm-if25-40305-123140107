import type { LogEntry } from '@/types/log'

interface LogConsoleProps {
  logs: LogEntry[]
  onClear: () => void
}

export function LogConsole({ logs, onClear }: LogConsoleProps) {
  return (
    <details className="log-console">
      <summary className="log-summary">
        <span>Log ({logs.length})</span>
      </summary>

      <div className="log-body">
        <div className="log-toolbar">
          <button
            type="button"
            className="log-clear"
            disabled={logs.length === 0}
            onClick={onClear}
          >
            Bersihkan
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="log-empty">Belum ada log.</p>
        ) : (
          <ol className="log-list">
            {logs.map((entry) => (
              <li key={entry.id} className="log-entry" data-level={entry.level}>
                <time className="log-time">{entry.time}</time>
                <span className="log-source">[{entry.source}]</span>
                <span className="log-msg">{entry.message}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  )
}
