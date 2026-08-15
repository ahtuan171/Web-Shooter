// Âm thanh "thwip" khi bắn tơ, tổng hợp hoàn toàn bằng Web Audio API
// (không dùng file âm thanh có bản quyền).
let audioCtx = null

function getContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

export function playThwip() {
  try {
    const ctx = getContext()
    const now = ctx.currentTime

    // Noise burst ngắn (tiếng "xì") lọc qua bandpass, quét tần số xuống nhanh.
    const bufferSize = Math.floor(ctx.sampleRate * 0.12)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(3200, now)
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.11)
    filter.Q.value = 0.7

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.35, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    noise.start(now)
    noise.stop(now + 0.14)
  } catch {
    // Bỏ qua nếu trình duyệt chặn audio (chưa có tương tác người dùng, v.v.)
  }
}
