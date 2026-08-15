import { toCanvasPoint } from './coords.js'

const TRAVEL_MS = 260
const FADE_MS = 320
const TOTAL_MS = TRAVEL_MS + FADE_MS
const SEGMENTS = 7
const WIGGLE_AMPLITUDE = 10
const BURST_STRANDS = 6

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t)
}

/**
 * Quản lý danh sách các "phát tơ" đang bay trên màn hình và vẽ chúng lên canvas.
 */
export function createWebEffectSystem() {
  let shots = []

  function spawnShot(origin, direction) {
    shots.push({ origin, direction, start: performance.now() })
  }

  function drawShot(ctx, shot, width, height, now) {
    const elapsed = now - shot.start
    const travelT = Math.min(1, elapsed / TRAVEL_MS)
    const travelEased = easeOutQuad(travelT)

    const origin = toCanvasPoint(shot.origin, width, height)
    // Trục x bị đảo dấu vì canvas hiển thị mirror so với toạ độ gốc landmark.
    const dir = { x: -shot.direction.x, y: shot.direction.y }
    const maxDist = Math.min(width, height) * 0.85
    const tipDist = maxDist * travelEased

    const tip = {
      x: origin.x + dir.x * tipDist,
      y: origin.y + dir.y * tipDist,
    }
    const perp = { x: -dir.y, y: dir.x }

    const fadeT =
      elapsed <= TRAVEL_MS ? 1 : Math.max(0, 1 - (elapsed - TRAVEL_MS) / FADE_MS)

    ctx.save()
    ctx.globalAlpha = fadeT
    ctx.strokeStyle = '#f5f7ff'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.shadowColor = 'rgba(245, 247, 255, 0.8)'
    ctx.shadowBlur = 6

    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    for (let i = 1; i <= SEGMENTS; i++) {
      const segT = i / SEGMENTS
      const px = origin.x + (tip.x - origin.x) * segT
      const py = origin.y + (tip.y - origin.y) * segT
      const taper = Math.sin(segT * Math.PI)
      const wiggle =
        Math.sin(now / 45 + i * 1.7) * WIGGLE_AMPLITUDE * taper * (1 - travelEased * 0.3)
      ctx.lineTo(px + perp.x * wiggle, py + perp.y * wiggle)
    }
    ctx.stroke()

    if (travelT >= 1) {
      const burstT = Math.min(1, (elapsed - TRAVEL_MS) / (FADE_MS * 0.6))
      const burstLen = 14 * (1 - burstT) + 4
      ctx.lineWidth = 1.6
      for (let i = 0; i < BURST_STRANDS; i++) {
        const angle = (i / BURST_STRANDS) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(tip.x, tip.y)
        ctx.lineTo(tip.x + Math.cos(angle) * burstLen, tip.y + Math.sin(angle) * burstLen)
        ctx.stroke()
      }
    }

    ctx.restore()
  }

  function update(ctx, width, height) {
    const now = performance.now()
    shots = shots.filter((shot) => now - shot.start < TOTAL_MS)
    for (const shot of shots) drawShot(ctx, shot, width, height, now)
  }

  return { spawnShot, update }
}
