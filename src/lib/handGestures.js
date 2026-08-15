// Chỉ số landmark bàn tay theo chuẩn MediaPipe HandLandmarker (21 điểm/tay).
const WRIST = 0
const THUMB_TIP = 4
const INDEX_MCP = 5
const INDEX_PIP = 6
const INDEX_TIP = 8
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
 * Nhận diện cử chỉ "bắn tơ nhện": ngón trỏ + út duỗi thẳng,
 * ngón giữa + áp út gập vào lòng bàn tay, ngón cái gập ngang qua lòng bàn tay.
 * Trả về null nếu không khớp, hoặc { origin, direction } (toạ độ chuẩn hoá 0..1)
 * nếu khớp — origin là gốc bắn, direction là vector đơn vị hướng bắn.
 */
export function detectWebShooterGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return null

  const indexExtended = isExtended(landmarks, INDEX_TIP, INDEX_PIP)
  const pinkyExtended = isExtended(landmarks, PINKY_TIP, PINKY_PIP)
  const middleFolded = isFolded(landmarks, MIDDLE_TIP, MIDDLE_PIP)
  const ringFolded = isFolded(landmarks, RING_TIP, RING_PIP)

  const thumbTuckedIn =
    dist(landmarks[THUMB_TIP], landmarks[PINKY_MCP]) <
    dist(landmarks[INDEX_MCP], landmarks[PINKY_MCP]) * 0.8

  if (!(indexExtended && pinkyExtended && middleFolded && ringFolded && thumbTuckedIn)) {
    return null
  }

  const wrist = landmarks[WRIST]
  const indexTip = landmarks[INDEX_TIP]
  const indexMcp = landmarks[INDEX_MCP]

  const dirX = indexTip.x - wrist.x
  const dirY = indexTip.y - wrist.y
  const len = Math.hypot(dirX, dirY) || 1

  return {
    origin: { x: indexMcp.x, y: indexMcp.y },
    direction: { x: dirX / len, y: dirY / len },
  }
}
