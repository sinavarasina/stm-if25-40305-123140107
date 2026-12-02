import { useRef } from 'react'
import { useElementSize } from '@/hooks'
import type { SignalSample } from '@/types/tracker'
import { buildPolyline, getTimeBounds } from './polyline'

interface SignalChartProps {
  rawSignal: SignalSample[]
  filteredSignal: SignalSample[]
}

const PADDING_RATIO = 0.06

export function SignalChart({ rawSignal, filteredSignal }: SignalChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const size = useElementSize(containerRef)

  const hasData = rawSignal.length >= 2 || filteredSignal.length >= 2
  const padding = Math.max(8, Math.round(size.height * PADDING_RATIO))
  const bounds = getTimeBounds([...rawSignal, ...filteredSignal])
  const rawPoints =
    size.width > 0
      ? buildPolyline(rawSignal, bounds, size.width, size.height, padding)
      : ''
  const filteredPoints =
    size.width > 0
      ? buildPolyline(filteredSignal, bounds, size.width, size.height, padding)
      : ''

  return (
    <section className="panel" aria-label="Sinyal Napas">
      <div className="chart-header">
        <h2 className="panel-title">Sinyal Napas</h2>
        <ul className="chart-legend">
          <li>
            <span className="swatch swatch-raw" aria-hidden="true" /> Mentah
          </li>
          <li>
            <span className="swatch swatch-filtered" aria-hidden="true" />{' '}
            Terfilter
          </li>
        </ul>
      </div>

      <div ref={containerRef} className="chart-viewport">
        {!hasData ? (
          <p className="chart-empty">Belum ada data sinyal.</p>
        ) : (
          size.width > 0 && (
            <svg
              className="chart-svg"
              viewBox={`0 0 ${size.width} ${size.height}`}
              role="img"
              aria-label="Grafik sinyal napas"
            >
              <line
                x1={padding}
                y1={size.height / 2}
                x2={size.width - padding}
                y2={size.height / 2}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
              {rawPoints && (
                <polyline
                  fill="none"
                  stroke="var(--chart-raw)"
                  strokeWidth="1.5"
                  points={rawPoints}
                />
              )}
              {filteredPoints && (
                <polyline
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  points={filteredPoints}
                />
              )}
            </svg>
          )
        )}
      </div>
    </section>
  )
}
