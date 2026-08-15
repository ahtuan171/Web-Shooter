import { useCallback, useEffect, useRef, useState } from 'react'
import './ExperiencePage.css'
import { useHandTracking } from '../hooks/useHandTracking.js'
import { classifyGesture } from '../lib/handGestures.js'
import { createWebEffectSystem } from '../lib/webEffect.js'
import { drawSpiderMask } from '../lib/spiderMask.js'
import { SPIDER_SKINS } from '../lib/spiderSkins.js'
import { playThwip } from '../lib/thwipSound.js'

// Chỉ để chống rung nhiễu khi phân loại cử chỉ đổi qua lại vài frame liên
// tiếp — hành vi kích hoạt chính là edge-trigger (xem renderFrame), không
// lặp lại khi giữ nguyên tư thế.
const GESTURE_DEBOUNCE_MS = 220
const DEFAULT_WEB_COLOR = '#ffffff'

export default function ExperiencePage({ onExit }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  // Theo dõi trạng thái cử chỉ theo từng tay (khoá bằng handedness "Left"/
  // "Right") để 2 tay hoạt động độc lập và mỗi cử chỉ chỉ kích hoạt 1 lần
  // khi vừa chuyển sang tư thế đó (edge-trigger), không lặp lại khi giữ.
  const prevGestureRef = useRef({})
  const lastGestureAtRef = useRef({})
  const webEffectsRef = useRef(createWebEffectSystem())
  const maskEnabledRef = useRef(true)
  const webColorRef = useRef(DEFAULT_WEB_COLOR)
  const skinRef = useRef(SPIDER_SKINS[0])
  const requestIdRef = useRef(0)
  const fpsCounterRef = useRef({ frames: 0, lastSample: performance.now() })

  const [cameraStatus, setCameraStatus] = useState('requesting') // requesting | granted | denied | unavailable
  const [maskEnabled, setMaskEnabled] = useState(true)
  const [webColor, setWebColor] = useState(DEFAULT_WEB_COLOR)
  const [skinIdx, setSkinIdx] = useState(0)
  const [fps, setFps] = useState(0)
  const { status: trackingStatus, error: trackingError, detect } = useHandTracking()

  useEffect(() => {
    maskEnabledRef.current = maskEnabled
  }, [maskEnabled])

  useEffect(() => {
    webColorRef.current = webColor
  }, [webColor])

  useEffect(() => {
    skinRef.current = SPIDER_SKINS[skinIdx]
  }, [skinIdx])

  // requestId chống race khi effect chạy lại nhanh (vd. React StrictMode
  // mount/cleanup/remount) — bỏ qua kết quả của các lần gọi đã lỗi thời thay
  // vì để chúng ghi đè lẫn nhau (video.play() có thể bị abort giữa chừng).
  const requestCamera = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setCameraStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })

      if (requestIdRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        try {
          await videoRef.current.play()
        } catch {
          // play() có thể bị huỷ giữa chừng nếu component render lại nhanh — bỏ qua an toàn.
        }
      }

      if (requestIdRef.current === requestId) setCameraStatus('granted')
    } catch (err) {
      if (requestIdRef.current === requestId) {
        console.error('Không thể truy cập camera:', err)
        setCameraStatus(err?.name === 'NotFoundError' ? 'unavailable' : 'denied')
      }
    }
  }, [])

  useEffect(() => {
    requestCamera()
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [requestCamera])

  useEffect(() => {
    if (cameraStatus !== 'granted' || trackingStatus !== 'ready') return

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const ctx = canvas.getContext('2d')
    fpsCounterRef.current = { frames: 0, lastSample: performance.now() }

    function renderFrame() {
      if (video.videoWidth && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }
      const width = canvas.width
      const height = canvas.height

      if (width && height) {
        ctx.save()
        ctx.translate(width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(video, 0, 0, width, height)
        ctx.restore()

        const { handLandmarks, handedness, faceLandmarks } = detect(video, performance.now())

        if (maskEnabledRef.current && faceLandmarks[0]) {
          drawSpiderMask(ctx, faceLandmarks[0], width, height, skinRef.current)
        }

        const now = performance.now()
        const seenHandKeys = new Set()

        handLandmarks.forEach((landmarks, i) => {
          const handKey = handedness[i]?.[0]?.categoryName ?? `idx-${i}`
          seenHandKeys.add(handKey)

          const gesture = classifyGesture(landmarks)
          const gestureType = gesture?.type ?? null
          const prevType = prevGestureRef.current[handKey] ?? null
          prevGestureRef.current[handKey] = gestureType

          // Sợi tơ chỉ tồn tại khi tay còn đang giữ cử chỉ bắn: mỗi frame giữ
          // đúng cử chỉ thì gia hạn sợi tơ và cho đầu dây bám theo cổ tay.
          // Ngưng cử chỉ (hoặc tay rời khung hình) → không còn holdShot, sợi
          // tơ tự mờ dần rồi biến mất.
          if (gestureType === 'shoot') {
            webEffectsRef.current.holdShot(handKey, { x: landmarks[0].x, y: landmarks[0].y })
          }

          if (!gesture || gestureType === prevType) return

          const lastAt = lastGestureAtRef.current[handKey] ?? 0
          if (now - lastAt <= GESTURE_DEBOUNCE_MS) return
          lastGestureAtRef.current[handKey] = now

          const color = webColorRef.current
          if (gesture.type === 'shoot') {
            const fired = webEffectsRef.current.spawnShot(
              handKey,
              gesture.origin,
              gesture.direction,
              color,
            )
            if (fired) playThwip()
          } else if (gesture.type === 'mask-on') {
            setMaskEnabled(true)
            webEffectsRef.current.spawnBurst(gesture.origin, color)
            playThwip()
          } else if (gesture.type === 'mask-off') {
            setMaskEnabled(false)
            webEffectsRef.current.spawnImplode(gesture.origin, color)
            playThwip()
          }
        })

        // Tay không còn xuất hiện trong khung hình → coi như đã rời cử chỉ,
        // để lần tới tay đó quay lại cùng cử chỉ vẫn được tính là kích hoạt mới.
        for (const key of Object.keys(prevGestureRef.current)) {
          if (!seenHandKeys.has(key)) prevGestureRef.current[key] = null
        }

        webEffectsRef.current.update(ctx, width, height)

        const fpsState = fpsCounterRef.current
        fpsState.frames += 1
        const elapsed = now - fpsState.lastSample
        if (elapsed >= 500) {
          setFps(Math.round((fpsState.frames * 1000) / elapsed))
          fpsState.frames = 0
          fpsState.lastSample = now
        }
      }

      rafRef.current = requestAnimationFrame(renderFrame)
    }

    rafRef.current = requestAnimationFrame(renderFrame)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [cameraStatus, trackingStatus, detect])

  const showOverlay = cameraStatus !== 'granted' || trackingStatus !== 'ready'
  const isLive = cameraStatus === 'granted' && trackingStatus === 'ready'

  return (
    <div className="experience">
      <video ref={videoRef} className="experience__video" playsInline muted />
      <div className="experience__canvas-wrap">
        <canvas ref={canvasRef} className="experience__canvas" />
        <div className="experience__stripe-overlay" aria-hidden="true" />
        <div className="experience__scanline" aria-hidden="true" />
        {isLive && (
          <div className="experience__hud" aria-hidden="true">
            <span className="hud-corner hud-corner--tl" />
            <span className="hud-corner hud-corner--tr" />
            <span className="hud-corner hud-corner--bl" />
            <span className="hud-corner hud-corner--br" />
          </div>
        )}

        {isLive && (
          <div className="experience__gesture-banner">
            <span className="experience__gesture-banner-main">3 cử chỉ tay</span>
            <span className="experience__gesture-banner-divider" />
            <span className="experience__gesture-banner-sub">
              Cái+trỏ+út bắn tơ · Xoè tay bật mặt nạ · Nắm tay tắt mặt nạ
            </span>
          </div>
        )}
      </div>

      <div className="experience__topbar">
        <button className="btn btn-secondary experience__back" onClick={onExit}>
          ← Trang chủ
        </button>

        {isLive && (
          <div className="experience__status">
            <span className="experience__status-dot" />
            camera đang chạy · {fps} fps
          </div>
        )}

        {cameraStatus === 'granted' && (
          <div className="experience__actions">
            <button
              className={`btn ${maskEnabled ? 'btn-primary' : 'btn-secondary'} experience__pill`}
              onClick={() => setMaskEnabled((v) => !v)}
            >
              Mặt nạ: {maskEnabled ? 'bật' : 'tắt'}
            </button>
            <label className="btn btn-secondary experience__pill experience__color-pill">
              Tơ
              <span className="experience__color-swatch" style={{ background: webColor }} />
              <input
                type="color"
                value={webColor}
                onChange={(e) => setWebColor(e.target.value)}
                className="experience__color-input"
                aria-label="Chọn màu tơ"
              />
            </label>
          </div>
        )}
      </div>

      {isLive && (
        <div className="experience__skin-row">
          {SPIDER_SKINS.map((skin, i) => (
            <button
              key={skin.id}
              className={`skin-swatch ${i === skinIdx ? 'skin-swatch--active' : ''}`}
              style={{ background: skin.swatch }}
              onClick={() => setSkinIdx(i)}
              title={`${skin.name} — ${skin.subtitle}`}
              type="button"
            >
              <span className="skin-swatch__label">{skin.name}</span>
            </button>
          ))}
        </div>
      )}

      {showOverlay && (
        <div className="experience__overlay">
          {cameraStatus === 'requesting' && (
            <div className="state-card">
              <div className="spinner" />
              <div className="state-card__text">
                <p className="state-card__title">Đang xin quyền truy cập camera…</p>
              </div>
            </div>
          )}

          {cameraStatus === 'denied' && (
            <div className="state-card state-card--danger">
              <div className="state-card__icon">!</div>
              <div className="state-card__text">
                <p className="state-card__title">Chưa có quyền camera</p>
                <p className="state-card__desc">
                  Hãy cho phép truy cập camera trong trình duyệt (thường ở biểu
                  tượng khoá/camera trên thanh địa chỉ) rồi thử lại.
                </p>
                <button className="btn btn-primary" onClick={requestCamera}>
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {cameraStatus === 'unavailable' && (
            <div className="state-card state-card--danger">
              <div className="state-card__icon">!</div>
              <div className="state-card__text">
                <p className="state-card__title">Không tìm thấy camera</p>
                <p className="state-card__desc">
                  Thiết bị của bạn cần có camera để sử dụng tính năng này.
                </p>
                <button className="btn btn-primary" onClick={requestCamera}>
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {cameraStatus === 'granted' && trackingStatus === 'loading' && (
            <div className="state-card">
              <div className="spinner" />
              <div className="state-card__text">
                <p className="state-card__title state-card__title--glitch">
                  Đang tải mô hình nhận diện…
                </p>
                <p className="state-card__meta">hand landmarker · face landmarker</p>
              </div>
            </div>
          )}

          {cameraStatus === 'granted' && trackingStatus === 'error' && (
            <div className="state-card state-card--danger">
              <div className="state-card__icon">!</div>
              <div className="state-card__text">
                <p className="state-card__title">Không tải được mô hình nhận diện</p>
                <p className="state-card__desc">
                  {trackingError?.message || 'Vui lòng kiểm tra kết nối mạng và thử lại.'}
                </p>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>
                  Tải lại trang
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
