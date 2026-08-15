// Quy đổi toạ độ chuẩn hoá (0..1) từ MediaPipe sang toạ độ canvas đã mirror
// (video hiển thị lật ngang kiểu soi gương).
export function toCanvasPoint(point, width, height) {
  return {
    x: (1 - point.x) * width,
    y: point.y * height,
  }
}
