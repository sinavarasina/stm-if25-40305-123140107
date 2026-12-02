import { useCallback, useRef, useState } from 'react'
import type { LogEntry, LogLevel } from '@/types/log'

const MAX_LOGS = 200

function formatTime(): string {
  return new Date().toLocaleTimeString('en-US', { hour12: false })
}

export interface UseLogsResult {
  logs: LogEntry[]
  addLog: (level: LogLevel, source: string, message: string) => void
  clearLogs: () => void
}

export function useLogs(): UseLogsResult {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const nextIdRef = useRef(1)

  const addLog = useCallback(
    (level: LogLevel, source: string, message: string) => {
      const entry: LogEntry = {
        id: nextIdRef.current++,
        time: formatTime(),
        level,
        source,
        message,
      }
      setLogs((prev) => {
        const next = [...prev, entry]
        return next.length > MAX_LOGS ? next.slice(-MAX_LOGS) : next
      })
    },
    [],
  )

  const clearLogs = useCallback(() => {
    setLogs([])
  }, [])

  return { logs, addLog, clearLogs }
}
