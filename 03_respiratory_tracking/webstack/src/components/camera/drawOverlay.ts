import type { NormalizedRect, TrackedPoint } from '@/types/tracker'

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  box: NormalizedRect | null,
  isDraft: boolean,
  points: TrackedPoint[],
): void {
  ctx.clearRect(0, 0, width, height)

  if (box) {
    ctx.save()
    ctx.strokeStyle = isDraft ? '#d97706' : '#059669'
    ctx.lineWidth = 2
    if (isDraft) {
      ctx.setLineDash([6, 4])
    }
    ctx.strokeRect(
      box.x * width,
      box.y * height,
      box.width * width,
      box.height * height,
    )
    ctx.restore()
  }

  for (const pt of points) {
    const px = pt.x * width
    const py = pt.y * height

    ctx.fillStyle = '#0284c7'
    ctx.fillRect(px - 4, py - 4, 8, 8)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.5
    ctx.strokeRect(px - 4, py - 4, 8, 8)

    if (pt.label) {
      ctx.font = '12px system-ui, sans-serif'
      ctx.strokeStyle = '#0f172a'
      ctx.lineWidth = 3
      ctx.strokeText(pt.label, px + 8, py - 6)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(pt.label, px + 8, py - 6)
    }
  }
}
