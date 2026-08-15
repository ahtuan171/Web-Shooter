// Chỉ số landmark bàn tay theo chuẩn MediaPipe HandLandmarker (21 điểm/tay).
const WRIST = 0
const THUMB_TIP = 4
const INDEX_MCP = 5
const INDEX_PIP = 6
const INDEX_TIP = 8
const MIDDLE_MCP = 9
const MIDDLE_PIP = 10
const MIDDLE_TIP = 12
const RING_PIP = 14
const RING_TIP = 16
const PINKY_MCP = 17
const PINKY_PIP = 18
const PINKY_TIP = 20

function dist(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = (a.z ?? 0) - (b.z ?? 0)
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

// So sánh khoảng cách tip↔wrist với pip↔wrist thay vì so trục y, để nhận diện
// ngón tay duỗi/gập bất kể bàn tay đang xoay theo hướng nào trên khung hình.
function isExtended(landmarks, tipIdx, pipIdx) {
  const wrist = landmarks[WRIST]
  return dist(landmarks[tipIdx], wrist) > dist(landmarks[pipIdx], wrist) * 1.05
}

function isFolded(landmarks, tipIdx, pipIdx) {
  const wrist = landmarks[WRIST]
  return dist(landmarks[tipIdx], wrist) < dist(landmarks[pipIdx], wrist) * 0.95
}

/**
 * Tính trạng thái duỗi/gập của từng ngón một lần cho mỗi frame, để các hàm
 * nhận diện cử chỉ phía dưới tái sử dụng thay vì tính lại nhiều lần.
 */
function getHandShape(landmarks) {
  const thumbOut =
    dist(landmarks[THUMB_TIP], landmarks[PINKY_MCP]) >
    dist(landmarks[INDEX_MCP], landmarks[PINKY_MCP]) * 0.95
  const thumbTuckedIn =
    dist(landmarks[THUMB_TIP], landmarks[PINKY_MCP]) <
    dist(landmarks[INDEX_MCP], landmarks[PINKY_MCP]) * 0.8

  return {
    thumbOut,
    thumbTuckedIn,
    indexExt: isExtended(landmarks, INDEX_TIP, INDEX_PIP),
    middleExt: isExtended(landmarks, MIDDLE_TIP, MIDDLE_PIP),
    ringExt: isExtended(landmarks, RING_TIP, RING_PIP),
    pinkyExt: isExtended(landmarks, PINKY_TIP, PINKY_PIP),
    indexFold: isFolded(landmarks, INDEX_TIP, INDEX_PIP),
    middleFold: isFolded(landmarks, MIDDLE_TIP, MIDDLE_PIP),
    ringFold: isFolded(landmarks, RING_TIP, RING_PIP),
    pinkyFold: isFolded(landmarks, PINKY_TIP, PINKY_PIP),
  }
}

function palmCenter(landmarks) {
  const p = landmarks[MIDDLE_MCP]
  return { x: p.x, y: p.y }
}

/**
 * Phân loại cử chỉ tay hiện tại thành một trong 3 hành động, ưu tiên theo thứ
 * tự dưới đây (mỗi cử chỉ có hình dạng bàn tay khác biệt rõ rệt để tránh
 * nhầm lẫn):
 *
 * 1. "shoot"     — cái + trỏ + út duỗi ra, giữa + áp út gập vào lòng bàn tay
 *                   → bắn tơ theo hướng cổ tay.
 * 2. "mask-on"    — xoè cả bàn tay (cả 4 ngón duỗi) → bật mặt nạ.
 * 3. "mask-off"    — nắm đấm (cả 4 ngón + cái đều gập) → tắt mặt nạ.
 *
 * Trả về null nếu không khớp cử chỉ nào, hoặc { type, origin, direction? }.
 */
export function classifyGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return null

  const s = getHandShape(landmarks)

  if (s.thumbOut && s.indexExt && s.pinkyExt && s.middleFold && s.ringFold) {
    // Gốc bắn đặt ở cổ tay (đúng vị trí web-shooter đeo trên tay), hướng bắn
    // tính theo trục cổ tay → điểm giữa 2 đầu ngón trỏ + út đang chỉ.
    const wrist = landmarks[WRIST]
    const indexTip = landmarks[INDEX_TIP]
    const pinkyTip = landmarks[PINKY_TIP]
    const tipMid = { x: (indexTip.x + pinkyTip.x) / 2, y: (indexTip.y + pinkyTip.y) / 2 }
    const dirX = tipMid.x - wrist.x
    const dirY = tipMid.y - wrist.y
    const len = Math.hypot(dirX, dirY) || 1
    return {
      type: 'shoot',
      origin: { x: wrist.x, y: wrist.y },
      direction: { x: dirX / len, y: dirY / len },
    }
  }

  if (s.indexExt && s.middleExt && s.ringExt && s.pinkyExt) {
    return { type: 'mask-on', origin: palmCenter(landmarks) }
  }

  if (s.indexFold && s.middleFold && s.ringFold && s.pinkyFold && s.thumbTuckedIn) {
    return { type: 'mask-off', origin: palmCenter(landmarks) }
  }

  return null
}
