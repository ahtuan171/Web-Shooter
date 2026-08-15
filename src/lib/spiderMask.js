import { toCanvasPoint } from './coords.js'

// Chỉ số landmark khuôn mặt theo chuẩn MediaPipe Face Mesh (468 điểm).
const FOREHEAD = 10
const CHIN = 152
const LEFT_EDGE = 234
const RIGHT_EDGE = 454
const LEFT_EYE_OUTER = 33
const LEFT_EYE_INNER = 133
const RIGHT_EYE_INNER = 362
const RIGHT_EYE_OUTER = 263

// Bảng màu cố ý khác tổ hợp đỏ-xanh đặc trưng của Marvel để đây là thiết kế gốc.
const MASK_FILL = '#7a1128'
const MASK_FILL_SHADE = '#4a0a19'
const TRIM_COLOR = '#161318'
const LENS_COLOR = '#f4f1ea'

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function toLocal(canvasPt, center, angle) {
  const dx = canvasPt.x - center.x
  const dy = canvasPt.y - center.y
  const cos = Math.cos(-angle)
  const sin = Math.sin(-angle)
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos }
}

function drawMaskSilhouette(ctx, hw, hh) {
  ctx.beginPath()
  ctx.moveTo(0, -hh * 1.05)
  ctx.bezierCurveTo(hw * 0.55, -hh * 1.02, hw * 0.95, -hh * 0.6, hw * 1.05, hh * 0.05)
  ctx.bezierCurveTo(hw * 1.0, hh * 0.5, hw * 0.6, hh * 0.9, 0, hh * 1.12)
  ctx.bezierCurveTo(-hw * 0.6, hh * 0.9, -hw * 1.0, hh * 0.5, -hw * 1.05, hh * 0.05)
  ctx.bezierCurveTo(-hw * 0.95, -hh * 0.6, -hw * 0.55, -hh * 1.02, 0, -hh * 1.05)
  ctx.closePath()
}

function drawEyeLens(ctx, cx, cy, ew, eh, tilt) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(tilt)
  ctx.beginPath()
  ctx.moveTo(-ew, 0)
  ctx.bezierCurveTo(-ew * 0.7, -eh * 1.15, ew * 0.6, -eh * 1.05, ew * 1.05, -eh * 0.15)
  ctx.bezierCurveTo(ew * 1.15, eh * 0.35, ew * 0.3, eh * 0.9, -ew * 0.3, eh * 0.75)
  ctx.bezierCurveTo(-ew * 0.75, eh * 0.6, -ew * 1.05, eh * 0.15, -ew, 0)
  ctx.closePath()
  ctx.fillStyle = LENS_COLOR
  ctx.fill()
  ctx.lineWidth = Math.max(2, ew * 0.16)
  ctx.strokeStyle = TRIM_COLOR
  ctx.stroke()
  ctx.restore()
}

function drawWebLines(ctx, cx, cy, innerR, outerR, count) {
  ctx.save()
  ctx.strokeStyle = TRIM_COLOR
  ctx.globalAlpha = 0.55
  ctx.lineWidth = 1.4
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR)
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR)
    ctx.stroke()
  }
  for (const r of [innerR * 1.4, innerR * 1.9]) {
    ctx.beginPath()
    ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Vẽ mặt nạ "siêu anh hùng nhện" tự thiết kế lên canvas, định vị/xoay theo
 * landmarks khuôn mặt. Toàn bộ hình dạng, hoạ tiết và màu sắc là gốc — không
 * sao chép logo, bộ đồ hay hình ảnh nhân vật có bản quyền.
 */
export function drawSpiderMask(ctx, faceLandmarks, width, height) {
  if (!faceLandmarks || faceLandmarks.length < 468) return

  const forehead = toCanvasPoint(faceLandmarks[FOREHEAD], width, height)
  const chin = toCanvasPoint(faceLandmarks[CHIN], width, height)
  const leftEdge = toCanvasPoint(faceLandmarks[LEFT_EDGE], width, height)
  const rightEdge = toCanvasPoint(faceLandmarks[RIGHT_EDGE], width, height)
  const leftEyeCanvas = midpoint(
    toCanvasPoint(faceLandmarks[LEFT_EYE_OUTER], width, height),
    toCanvasPoint(faceLandmarks[LEFT_EYE_INNER], width, height),
  )
  const rightEyeCanvas = midpoint(
    toCanvasPoint(faceLandmarks[RIGHT_EYE_INNER], width, height),
    toCanvasPoint(faceLandmarks[RIGHT_EYE_OUTER], width, height),
  )

  const center = {
    x: (leftEdge.x + rightEdge.x) / 2,
    y: (forehead.y + chin.y) / 2 + (chin.y - forehead.y) * 0.03,
  }
  const faceWidth = Math.hypot(rightEdge.x - leftEdge.x, rightEdge.y - leftEdge.y)
  const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y)
  const eyeVec = { x: rightEyeCanvas.x - leftEyeCanvas.x, y: rightEyeCanvas.y - leftEyeCanvas.y }
  const angle = Math.atan2(eyeVec.y, eyeVec.x)

  const leftEyeLocal = toLocal(leftEyeCanvas, center, angle)
  const rightEyeLocal = toLocal(rightEyeCanvas, center, angle)

  const hw = faceWidth * 0.58
  const hh = faceHeight * 0.6

  ctx.save()
  ctx.translate(center.x, center.y)
  ctx.rotate(angle)

  const gradient = ctx.createLinearGradient(0, -hh, 0, hh)
  gradient.addColorStop(0, MASK_FILL)
  gradient.addColorStop(1, MASK_FILL_SHADE)

  drawMaskSilhouette(ctx, hw, hh)
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.lineWidth = Math.max(2, hw * 0.03)
  ctx.strokeStyle = TRIM_COLOR
  ctx.stroke()

  const eyeW = hw * 0.34
  const eyeH = hh * 0.24
  drawWebLines(ctx, leftEyeLocal.x, leftEyeLocal.y, eyeW * 1.1, hw * 0.95, 9)
  drawWebLines(ctx, rightEyeLocal.x, rightEyeLocal.y, eyeW * 1.1, hw * 0.95, 9)

  drawEyeLens(ctx, leftEyeLocal.x, leftEyeLocal.y, eyeW, eyeH, -0.18)
  drawEyeLens(ctx, rightEyeLocal.x, rightEyeLocal.y, eyeW, eyeH, 0.18)

  ctx.restore()
}
