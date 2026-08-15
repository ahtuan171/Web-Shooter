import { toCanvasPoint } from './coords.js'

const TRAVEL_SPEED = 2.6 // px/ms — tốc độ bay của tơ, quãng đường thật sự phụ thuộc khoảng cách tới mép khung hình
const SEGMENTS = 10
const WIGGLE_AMPLITUDE = 7
const STICK_THREADS = 7

const FLOURISH_MS = 480
const FLOURISH_STRANDS = 14

// Sợi tơ chỉ sống khi tay còn đang giữ đúng cử chỉ bắn. HOLD_GRACE_MS là
// khoảng ân hạn chống nhiễu: nhận diện tay hụt vài frame vẫn không làm đứt tơ,
// nhưng buông cử chỉ thật sự thì tơ bắt đầu mờ dần trong FADE_MS rồi biến mất.
const HOLD_GRACE_MS = 200
const FADE_MS = 420
// Lúc mờ dần, điểm dính co ngược về phía tay một chút cho cảm giác tơ tan ra
// thay vì tắt đột ngột.
const FADE_RETRACT = 0.18

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t)
}

// Khoảng cách từ origin theo hướng dir tới khi chạm biên khung hình [0,w]x[0,h]
// — tơ luôn bay đúng tới mép màn hình rồi mới dính lại, bất kể tỉ lệ khung hình.
function distanceToEdge(origin, dir, width, height) {
  let t = Infinity
  if (dir.x > 0) t = Math.min(t, (width - origin.x) / dir.x)
  else if (dir.x < 0) t = Math.min(t, (0 - origin.x) / dir.x)
  if (dir.y > 0) t = Math.min(t, (height - origin.y) / dir.y)
  else if (dir.y < 0) t = Math.min(t, (0 - origin.y) / dir.y)
  if (!Number.isFinite(t) || t < 0) t = Math.min(width, height) * 0.5
  return t
}

// Vẽ 1 sợi tơ thon dần (dày ở đầu "near", mảnh ở đầu "far"), có rung nhẹ hữu
// cơ — dùng chung cho cả pha bay (near=cổ tay lúc bắn, far=điểm đang bay tới)
// lẫn pha đã dính (near=cổ tay hiện tại đang di chuyển, far=điểm dính cố định).
function drawTaperedStrand(ctx, near, far, now, seed) {
  const dx = far.x - near.x
  const dy = far.y - near.y
  const len = Math.hypot(dx, dy) || 1
  const perp = { x: -dy / len, y: dx / len }

  for (let i = 1; i <= SEGMENTS; i++) {
    const segT0 = (i - 1) / SEGMENTS
    const segT1 = i / SEGMENTS
    const p0 = { x: near.x + dx * segT0, y: near.y + dy * segT0 }
    const p1 = { x: near.x + dx * segT1, y: near.y + dy * segT1 }
    const wiggle0 = Math.sin(now / 55 + seed + i * 1.9) * WIGGLE_AMPLITUDE * Math.sin(segT0 * Math.PI)
    const wiggle1 = Math.sin(now / 55 + seed + (i + 1) * 1.9) * WIGGLE_AMPLITUDE * Math.sin(segT1 * Math.PI)

    ctx.lineWidth = 3.2 - segT1 * 1.9
    ctx.beginPath()
    ctx.moveTo(p0.x + perp.x * wiggle0, p0.y + perp.y * wiggle0)
    ctx.lineTo(p1.x + perp.x * wiggle1, p1.y + perp.y * wiggle1)
    ctx.stroke()
  }

  // Sợi phụ mảnh, hơi lệch — mô phỏng 2 sợi tơ xoắn nhẹ với nhau như tơ nhện thật.
  ctx.save()
  ctx.globalAlpha *= 0.45
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(near.x, near.y)
  for (let i = 1; i <= SEGMENTS; i++) {
    const segT = i / SEGMENTS
    const px = near.x + dx * segT
    const py = near.y + dy * segT
    const taper = Math.sin(segT * Math.PI)
    const wiggle = Math.sin(now / 55 + seed + i * 1.9 + 1.4) * WIGGLE_AMPLITUDE * taper * -0.6 + 3 * taper
    ctx.lineTo(px + perp.x * wiggle, py + perp.y * wiggle)
  }
  ctx.stroke()
  ctx.restore()
}

function drawStickAnchor(ctx, point, color, fadeT, stickT) {
  const ringR = 4 + stickT * 16
  const threadLen = 10 * (1 - stickT * 0.5)

  ctx.globalAlpha = fadeT
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2)
  ctx.fill()

  ctx.lineWidth = 1.3
  for (let i = 0; i < STICK_THREADS; i++) {
    const angle = (i / STICK_THREADS) * Math.PI * 2 + stickT * 0.3
    ctx.beginPath()
    ctx.moveTo(point.x, point.y)
    ctx.lineTo(point.x + Math.cos(angle) * threadLen, point.y + Math.sin(angle) * threadLen)
    ctx.stroke()
  }

  if (stickT < 1) {
    ctx.globalAlpha = fadeT * 0.6 * (1 - stickT)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(point.x, point.y, ringR, 0, Math.PI * 2)
    ctx.stroke()
  }
}

/**
 * Quản lý các hiệu ứng tơ: tơ bắn ra rồi dính lại thành dây tơ nối tay với
 * điểm dính (kiểu đu tơ của Spider-Man), cùng hiệu ứng bung/thu khi bật/tắt
 * mặt nạ.
 *
 * Vòng đời một sợi tơ: spawnShot() khi tay vừa vào cử chỉ bắn → holdShot()
 * mỗi frame tay còn giữ cử chỉ → ngưng gọi holdShot (buông cử chỉ / tay ra
 * khỏi khung hình) thì sợi tơ tự mờ dần rồi biến mất. Mỗi tay tối đa 1 sợi
 * và không thể bắn sợi mới khi sợi cũ còn sống, nên tơ không bắn liên tục
 * hay chồng chéo lên nhau.
 */
export function createWebEffectSystem() {
  let shots = []

  // handKey định danh bên tay nào bắn (vd. "Left"/"Right" từ MediaPipe) để
  // tách sợi tơ của tay này khỏi tay kia và cập nhật đúng đầu dây đang di
  // chuyển theo cổ tay.
  function findLiveShot(handKey) {
    return shots.find(
      (s) => s.kind === 'travel' && s.handKey === handKey && s.releasedAt === null,
    )
  }

  // Trả về true nếu thật sự bắn ra sợi mới, để bên gọi biết lúc nào nên phát
  // tiếng "thwip".
  function spawnShot(handKey, origin, direction, color = '#ffffff') {
    // Tay này vẫn đang giữ một sợi tơ sống → bỏ qua, phải buông cử chỉ rồi
    // làm lại mới bắn được phát mới.
    if (findLiveShot(handKey)) return false
    // Sợi cũ (nếu có) đang mờ dần: xoá hẳn để hai sợi của cùng một tay không
    // dính lẫn vào nhau.
    shots = shots.filter((s) => !(s.kind === 'travel' && s.handKey === handKey))
    shots.push({
      kind: 'travel',
      handKey,
      origin,
      direction,
      color,
      start: performance.now(),
      travelMs: null,
      tip: null,
      stuck: false,
      liveWristNorm: origin,
      lastHeldAt: performance.now(),
      releasedAt: null,
    })
    return true
  }

  // Gọi mỗi frame mà tay này còn đang giữ cử chỉ bắn: giữ cho sợi tơ sống và
  // cho đầu dây đã dính bám theo cổ tay đang di chuyển.
  function holdShot(handKey, wristNorm) {
    const shot = findLiveShot(handKey)
    if (!shot) return
    shot.lastHeldAt = performance.now()
    if (shot.stuck && wristNorm) shot.liveWristNorm = wristNorm
  }

  function spawnBurst(origin, color = '#ffffff') {
    shots.push({ kind: 'burst', origin, color, start: performance.now() })
  }

  function spawnImplode(origin, color = '#ffffff') {
    shots.push({ kind: 'implode', origin, color, start: performance.now() })
  }

  function drawTravelShot(ctx, shot, width, height, now) {
    const originPx = toCanvasPoint(shot.origin, width, height)
    // Trục x bị đảo dấu vì canvas hiển thị mirror so với toạ độ gốc landmark.
    const dir = { x: -shot.direction.x, y: shot.direction.y }

    if (shot.travelMs === null) {
      const dist = distanceToEdge(originPx, dir, width, height)
      shot.travelMs = Math.max(160, dist / TRAVEL_SPEED)
      shot.tip = { x: originPx.x + dir.x * dist, y: originPx.y + dir.y * dist }
    }

    const elapsed = now - shot.start
    const seed = shot.start % 1000
    // fade = 1 khi tay còn giữ cử chỉ, giảm dần về 0 sau khi buông.
    const fade =
      shot.releasedAt === null ? 1 : Math.max(0, 1 - (now - shot.releasedAt) / FADE_MS)

    ctx.save()
    ctx.strokeStyle = shot.color
    ctx.lineCap = 'round'
    ctx.shadowColor = shot.color
    ctx.shadowBlur = 5
    ctx.globalAlpha = fade

    if (!shot.stuck) {
      const travelT = Math.min(1, elapsed / shot.travelMs)
      const travelEased = easeOutQuad(travelT)
      const currentTip = {
        x: originPx.x + (shot.tip.x - originPx.x) * travelEased,
        y: originPx.y + (shot.tip.y - originPx.y) * travelEased,
      }

      drawTaperedStrand(ctx, originPx, currentTip, now, seed)

      if (travelT >= 1) {
        shot.stuck = true
      }
    } else {
      // Đã dính: đầu "far" cố định tại điểm dính, đầu "near" bám theo cổ tay
      // hiện tại — tạo cảm giác đang đu tơ như Spider-Man. Khi mờ dần, điểm
      // dính co nhẹ về phía tay cho giống sợi tơ đang tan ra.
      const handPx = toCanvasPoint(shot.liveWristNorm, width, height)
      const retract = (1 - fade) * FADE_RETRACT
      const farPx = {
        x: shot.tip.x + (handPx.x - shot.tip.x) * retract,
        y: shot.tip.y + (handPx.y - shot.tip.y) * retract,
      }
      drawTaperedStrand(ctx, handPx, farPx, now, seed)
      drawStickAnchor(ctx, farPx, shot.color, fade, 1)
    }

    ctx.restore()
  }

  // "burst" (xoè tay bật mặt nạ): các sợi tơ toả tròn ra ngoài từ tâm bàn tay.
  // "implode" (nắm tay tắt mặt nạ): ngược lại, các sợi tơ co từ ngoài vào tâm.
  function drawFlourishShot(ctx, shot, width, height, now) {
    const elapsed = now - shot.start
    const t = Math.min(1, elapsed / FLOURISH_MS)
    const eased = easeOutQuad(t)
    const fadeT = Math.max(0, 1 - t)
    const isBurst = shot.kind === 'burst'

    const center = toCanvasPoint(shot.origin, width, height)
    const maxRadius = Math.min(width, height) * 0.24
    const radius = isBurst ? maxRadius * eased : maxRadius * (1 - eased)
    const innerRadius = radius * 0.35

    ctx.save()
    ctx.globalAlpha = fadeT
    ctx.strokeStyle = shot.color
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.shadowColor = shot.color
    ctx.shadowBlur = 8

    for (let i = 0; i < FLOURISH_STRANDS; i++) {
      const angle = (i / FLOURISH_STRANDS) * Math.PI * 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      ctx.beginPath()
      ctx.moveTo(center.x + cos * innerRadius, center.y + sin * innerRadius)
      ctx.lineTo(center.x + cos * radius, center.y + sin * radius)
      ctx.stroke()
    }

    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.lineWidth = 1.4
    ctx.globalAlpha = fadeT * 0.7
    ctx.stroke()

    ctx.restore()
  }

  function update(ctx, width, height) {
    const now = performance.now()
    shots = shots.filter((shot) => {
      if (shot.kind !== 'travel') return now - shot.start < FLOURISH_MS
      // Quá lâu không được holdShot() → tay đã buông cử chỉ, bắt đầu mờ dần.
      if (shot.releasedAt === null && now - shot.lastHeldAt > HOLD_GRACE_MS) {
        shot.releasedAt = now
      }
      return shot.releasedAt === null || now - shot.releasedAt < FADE_MS
    })
    for (const shot of shots) {
      if (shot.kind === 'travel') drawTravelShot(ctx, shot, width, height, now)
      else drawFlourishShot(ctx, shot, width, height, now)
    }
  }

  return { spawnShot, holdShot, spawnBurst, spawnImplode, update }
}
