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

// Các cặp landmark mi trên ↔ mi dưới của từng mắt, dùng để đo độ mở mắt.
// Lấy 2 cặp mỗi mắt rồi trung bình cho đỡ nhiễu.
const LEFT_LID_PAIRS = [
  [159, 145],
  [158, 153],
]
const RIGHT_LID_PAIRS = [
  [386, 374],
  [385, 380],
]

// Khe mi (đo bằng pixel canvas, đã chuẩn hoá theo chiều cao khuôn mặt) ứng
// với mắt nhắm và mắt mở to. Mắt kính co giãn trong khoảng này nên nheo mắt
// hay trợn mắt đều thấy mặt nạ phản ứng theo.
const EYE_OPEN_MIN = 0.014
const EYE_OPEN_MAX = 0.05
const LENS_SCALE_Y = [0.6, 1.12] // hệ số chiều cao mắt kính lúc nhắm → mở to
const LENS_SCALE_X = [0.9, 1.04] // bề ngang đổi ít hơn, giữ dáng mặt nạ

// Vòng landmark FACE_OVAL của MediaPipe, xếp theo đúng thứ tự đi vòng quanh
// mặt: từ đỉnh trán (10) vòng sang một bên, xuống quai hàm, qua cằm (152) rồi
// vòng ngược lên. Dùng chính vòng này làm biên mặt nạ nên mặt nạ ôm đúng
// đường viền mặt + jaw line thật, không trùm lên tóc và tự khớp khi người
// dùng nghiêng/quay đầu.
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379,
  378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127,
  162, 21, 54, 103, 67, 109,
]

// Nở biên ra ngoài một chút: vải mặt nạ luôn phủ qua mép mặt chứ không cắt
// đúng vào đường da, và cũng che nốt phần lệch nhỏ khi landmark rung.
const OUTLINE_EXPAND = 1.05

// Làm mượt landmark theo thời gian (EMA). Landmark của MediaPipe rung khá
// mạnh khi mặt xoay nghiêng — không làm mượt thì mặt nạ giật và trượt khỏi
// mặt. Nhảy xa hơn SMOOTH_RESET_DIST (toạ độ chuẩn hoá) nghĩa là mất dấu rồi
// bắt lại/đổi người, khi đó bám thẳng vào vị trí mới thay vì trượt từ từ.
const SMOOTH_ALPHA = 0.55
const SMOOTH_RESET_DIST = 0.12
const smoothedLandmarks = new Map()

const DEFAULT_SKIN = {
  maskFill: '#7a1128',
  maskFillShade: '#4a0a19',
  trim: '#161318',
  lens: '#f4f1ea',
  accent: null,
}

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

function lerp(range, t) {
  return range[0] + (range[1] - range[0]) * t
}

// Độ mở mắt quy về 0..1 (0 = nhắm, 1 = mở to). Chuẩn hoá khe mi theo chiều
// cao khuôn mặt thay vì theo bề ngang mắt, vì bề ngang mắt co lại khi quay
// đầu còn chiều cao mặt thì không.
function eyeOpenness(pt, lidPairs, faceHeight) {
  let gap = 0
  for (const [upper, lower] of lidPairs) {
    const u = pt(upper)
    const l = pt(lower)
    gap += Math.hypot(l.x - u.x, l.y - u.y)
  }
  gap /= lidPairs.length
  const t = (gap / faceHeight - EYE_OPEN_MIN) / (EYE_OPEN_MAX - EYE_OPEN_MIN)
  return Math.min(1, Math.max(0, t))
}

function smoothLandmark(idx, point) {
  const prev = smoothedLandmarks.get(idx)
  if (!prev || Math.hypot(point.x - prev.x, point.y - prev.y) > SMOOTH_RESET_DIST) {
    const fresh = { x: point.x, y: point.y }
    smoothedLandmarks.set(idx, fresh)
    return fresh
  }
  prev.x += (point.x - prev.x) * SMOOTH_ALPHA
  prev.y += (point.y - prev.y) * SMOOTH_ALPHA
  return prev
}

// Phóng vòng biên quanh trọng tâm của chính nó theo hệ số cho trước.
function expandRing(pts, expand) {
  let cx = 0
  let cy = 0
  for (const p of pts) {
    cx += p.x
    cy += p.y
  }
  cx /= pts.length
  cy /= pts.length
  return pts.map((p) => ({
    x: cx + (p.x - cx) * expand,
    y: cy + (p.y - cy) * expand,
  }))
}

// Nối các điểm biên bằng đường cong bậc 2 đi qua trung điểm mỗi cạnh — mép
// mặt nạ mượt, không bị gãy khúc theo từng landmark.
function traceOutline(ctx, pts) {
  const last = pts[pts.length - 1]
  ctx.beginPath()
  ctx.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2)
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i]
    const next = pts[(i + 1) % pts.length]
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2)
  }
  ctx.closePath()
}

// Hoạ tiết mạng nhện phủ toàn bộ mặt nạ (tia toả từ một điểm phía trên +
// các vòng đồng tâm cắt qua, khoảng cách vòng tăng dần ra ngoài để giống
// phối cảnh cầu — dày gần mắt, thưa dần ra rìa), cộng đường sống mũi ở giữa
// như đường may trên mặt nạ nguyên tác. Được gọi khi ctx đã clip theo biên
// mặt và đã xoay về hệ toạ độ của khuôn mặt.
function drawWebGrid(ctx, hw, hh, skin) {
  ctx.save()
  ctx.strokeStyle = skin.trim
  ctx.lineWidth = Math.max(0.6, hw * 0.008)

  const poleY = -hh * 0.22
  const maxR = Math.max(hw, hh) * 2.4

  ctx.globalAlpha = 0.4
  const radialCount = 32
  for (let i = 0; i < radialCount; i++) {
    const angle = (i / radialCount) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(0, poleY)
    ctx.lineTo(Math.cos(angle) * maxR, poleY + Math.sin(angle) * maxR)
    ctx.stroke()
  }

  const ringCount = 11
  for (let i = 1; i <= ringCount; i++) {
    const r = Math.pow(i / ringCount, 1.15) * maxR * 0.5
    ctx.beginPath()
    ctx.ellipse(0, poleY, r, r * 0.92, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.globalAlpha = 0.5
  ctx.lineWidth = Math.max(0.8, hw * 0.01)
  ctx.beginPath()
  ctx.moveTo(0, -hh * 1.05)
  ctx.lineTo(0, hh * 1.05)
  ctx.stroke()

  ctx.restore()
}

/**
 * Mắt kính kiểu Miles Morales: khối lớn, đầu ngoài bè và bo tròn, thân thon
 * dần rồi kết thúc bằng mũi nhọn chúc xuống phía sống mũi; viền đen dày bao
 * quanh.
 *
 * Path viết trong hệ đơn vị (±1) với +x là hướng ra phía thái dương, +y
 * hướng xuống; `side` = -1/1 lật đối xứng cho hai bên mắt.
 */
function drawEyeLens(ctx, cx, cy, ew, eh, side, tilt, skin) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(side, 1)
  ctx.rotate(tilt)

  ctx.beginPath()
  ctx.moveTo(-ew, eh * 0.6) // mũi nhọn phía sống mũi, chúc xuống
  ctx.bezierCurveTo(-ew * 0.8, -eh * 0.28, -ew * 0.24, -eh, ew * 0.34, -eh)
  ctx.bezierCurveTo(ew * 0.86, -eh, ew * 1.12, -eh * 0.58, ew * 1.1, -eh * 0.05)
  ctx.bezierCurveTo(ew * 1.08, eh * 0.48, ew * 0.78, eh * 0.88, ew * 0.26, eh * 0.92)
  ctx.bezierCurveTo(-ew * 0.22, eh * 0.96, -ew * 0.66, eh * 0.84, -ew, eh * 0.6)
  ctx.closePath()

  ctx.fillStyle = skin.lens
  ctx.fill()
  ctx.lineWidth = Math.max(2.5, ew * 0.2)
  ctx.strokeStyle = skin.trim
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

/**
 * Vẽ mặt nạ siêu anh hùng nhện lên canvas, bám theo đường viền khuôn mặt
 * (FACE_OVAL) nên chỉ phủ đúng vùng mặt tới jaw line, chừa tóc phía trên và
 * hai bên — giống mặt nạ của nhân vật ở trang chủ. Tham số `skin` chỉ đổi
 * bảng màu để gợi nhớ tới từng phiên bản quen thuộc (xem spiderSkins.js) —
 * không dùng ảnh/logo có sẵn của bên thứ ba.
 */
export function drawSpiderMask(ctx, faceLandmarks, width, height, skin = DEFAULT_SKIN) {
  if (!faceLandmarks || faceLandmarks.length < 468) return

  // Mỗi landmark chỉ được làm mượt đúng 1 lần/frame — gọi lại nhiều lần sẽ
  // cộng dồn EMA và làm mặt nạ trượt.
  const frameCache = new Map()
  const pt = (idx) => {
    let cached = frameCache.get(idx)
    if (!cached) {
      cached = toCanvasPoint(smoothLandmark(idx, faceLandmarks[idx]), width, height)
      frameCache.set(idx, cached)
    }
    return cached
  }

  const forehead = pt(FOREHEAD)
  const chin = pt(CHIN)
  const leftEyeOuter = pt(LEFT_EYE_OUTER)
  const leftEyeInner = pt(LEFT_EYE_INNER)
  const rightEyeInner = pt(RIGHT_EYE_INNER)
  const rightEyeOuter = pt(RIGHT_EYE_OUTER)
  const leftEyeCanvas = midpoint(leftEyeOuter, leftEyeInner)
  const rightEyeCanvas = midpoint(rightEyeInner, rightEyeOuter)

  const leftEdge = pt(LEFT_EDGE)
  const rightEdge = pt(RIGHT_EDGE)

  const center = midpoint(forehead, chin)
  const faceWidth = Math.hypot(rightEdge.x - leftEdge.x, rightEdge.y - leftEdge.y)
  const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y)
  if (faceHeight < 1) return

  // Góc nghiêng lấy theo trục dọc trán→cằm chứ không theo vector nối 2 mắt:
  // khi quay mặt sang trái/phải, khoảng cách 2 mắt co gần về 0 nên atan2 trên
  // vector đó nhiễu loạn và làm mặt nạ xoay lung tung, còn trục trán→cằm thì
  // gần như không đổi độ dài.
  const angle = Math.atan2(chin.y - forehead.y, chin.x - forehead.x) - Math.PI / 2

  const leftEyeLocal = toLocal(leftEyeCanvas, center, angle)
  const rightEyeLocal = toLocal(rightEyeCanvas, center, angle)

  // Nửa kích thước khuôn mặt trong hệ toạ độ đã xoay — dùng để chia tỉ lệ hoạ
  // tiết mạng nhện. Chặn dưới theo chiều cao mặt để lúc quay nghiêng (bề
  // ngang đo được co lại) hoạ tiết không bị thu nhỏ dồn cục.
  const hw = Math.max(faceWidth, faceHeight * 0.62) * 0.5
  const hh = faceHeight * 0.5

  const ovalPts = FACE_OVAL.map(pt)
  const outline = expandRing(ovalPts, OUTLINE_EXPAND)

  const gradient = ctx.createLinearGradient(forehead.x, forehead.y, chin.x, chin.y)
  gradient.addColorStop(0, skin.maskFill)
  gradient.addColorStop(1, skin.maskFillShade)

  ctx.save()
  traceOutline(ctx, outline)
  ctx.fillStyle = gradient
  ctx.fill()
  // clip giữ nguyên theo toạ độ thiết bị, nên vẫn đúng sau khi xoay hệ trục
  // để vẽ hoạ tiết bên dưới.
  ctx.clip()
  ctx.translate(center.x, center.y)
  ctx.rotate(angle)
  drawWebGrid(ctx, hw, hh, skin)
  ctx.restore()

  ctx.save()
  traceOutline(ctx, outline)
  ctx.lineWidth = Math.max(2, faceHeight * 0.014)
  ctx.strokeStyle = skin.trim
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Viền nhấn chạy song song sát bên trong mép mặt nạ (skin có accent).
  if (skin.accent) {
    ctx.globalAlpha = 0.9
    ctx.lineWidth = Math.max(1.5, faceHeight * 0.008)
    ctx.strokeStyle = skin.accent
    traceOutline(ctx, expandRing(ovalPts, OUTLINE_EXPAND - 0.06))
    ctx.stroke()
  }
  ctx.restore()

  ctx.save()
  ctx.translate(center.x, center.y)
  ctx.rotate(angle)

  // Bề ngang mắt kính đo theo chính con mắt đó, nên khi quay đầu mắt phía xa
  // tự co lại đúng kiểu nhìn nghiêng thay vì vẫn to bằng mắt gần. Chiều cao
  // lấy theo chiều dọc khuôn mặt vì trị số này không đổi khi quay trái/phải.
  const leftEyeSpan = Math.hypot(leftEyeInner.x - leftEyeOuter.x, leftEyeInner.y - leftEyeOuter.y)
  const rightEyeSpan = Math.hypot(rightEyeInner.x - rightEyeOuter.x, rightEyeInner.y - rightEyeOuter.y)
  const eyeH = faceHeight * 0.155
  // Nhích lên một chút: mắt kính phủ qua cả vùng chân mày như trong tạo hình
  // gốc, chứ không nằm đúng tâm con mắt. Nghiêng nhẹ để mũi nhọn phía sống
  // mũi chúc xuống và đầu ngoài hếch lên.
  const eyeLift = eyeH * 0.12
  const tilt = -0.16

  // Mắt kính nở/khép theo độ mở của chính con mắt bên dưới — nheo mắt thì
  // mắt kính hẹp lại, trợn mắt thì bung to, nháy 1 bên cũng thấy đúng 1 bên.
  const leftOpen = eyeOpenness(pt, LEFT_LID_PAIRS, faceHeight)
  const rightOpen = eyeOpenness(pt, RIGHT_LID_PAIRS, faceHeight)

  // side = -1/1 là hướng ra phía thái dương của mắt đó; đẩy mắt kính ra ngoài
  // một chút để chừa dải mạng nhện chạy dọc sống mũi giữa hai mắt.
  const drawLens = (eyeLocal, span, open, side) => {
    const ew = span * 0.9 * lerp(LENS_SCALE_X, open)
    const eh = eyeH * lerp(LENS_SCALE_Y, open)
    drawEyeLens(ctx, eyeLocal.x + side * ew * 0.05, eyeLocal.y - eyeLift, ew, eh, side, tilt, skin)
  }

  // Trục ngang của hệ toạ độ giờ suy ra từ trục trán→cằm, nên không còn bảo
  // đảm mắt "left" nằm bên trái trong hệ đó. Xác định hướng ra ngoài bằng
  // chính vị trí tương đối của hai mắt để mắt kính không bị lật ngược.
  const leftFacesLeft = leftEyeLocal.x <= rightEyeLocal.x ? -1 : 1

  drawLens(leftEyeLocal, leftEyeSpan, leftOpen, leftFacesLeft)
  drawLens(rightEyeLocal, rightEyeSpan, rightOpen, -leftFacesLeft)

  ctx.restore()
}
