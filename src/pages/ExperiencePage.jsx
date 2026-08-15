import { useCallback, useEffect, useRef, useState } from 'react'
import './ExperiencePage.css'
import { useHandTracking } from '../hooks/useHandTracking.js'
import { detectWebShooterGesture } from '../lib/handGestures.js'
import { createWebEffectSystem } from '../lib/webEffect.js'
import { drawSpiderMask } from '../lib/spiderMask.js'
import { playThwip } from '../lib/thwipSound.js'

const SHOT_COOLDOWN_MS = 500

export default function ExperiencePage({ onExit }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const lastShotAtRef = useRef(0)
  const webEffectsRef = useRef(createWebEffectSystem())
  const maskEnabledRef = useRef(true)
  const requestIdRef = useRef(0)

  const [cameraStatus, setCameraStatus] = useState('requesting') // requesting | granted | denied | unavailable
  const [maskEnabled, setMaskEnabled] = useState(true)
  const { status: trackingStatus, error: trackingError, detect } = useHandTracking()

  useEffect(() => {
    maskEnabledRef.current = maskEnabled
  }, [maskEnabled])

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

        const { handLandmarks, faceLandmarks } = detect(video, performance.now())

        if (maskEnabledRef.current && faceLandmarks[0]) {
          drawSpiderMask(ctx, faceLandmarks[0], width, height)
        }

        const now = performance.now()
        for (const landmarks of handLandmarks) {
          const gesture = detectWebShooterGesture(landmarks)
          if (gesture && now - lastShotAtRef.current > SHOT_COOLDOWN_MS) {
            lastShotAtRef.current = now
            webEffectsRef.current.spawnShot(gesture.origin, gesture.direction)
            playThwip()
          }
        }

        webEffectsRef.current.update(ctx, width, height)
      }

      rafRef.current = requestAnimationFrame(renderFrame)
    }

    rafRef.current = requestAnimationFrame(renderFrame)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [cameraStatus, trackingStatus, detect])

  const showOverlay = cameraStatus !== 'granted' || trackingStatus !== 'ready'

  return (
    <div className="experience">
      <video ref={videoRef} className="experience__video" playsInline muted />
      <canvas ref={canvasRef} className="experience__canvas" />

      <div className="experience__topbar">
        <button className="btn btn-secondary experience__back" onClick={onExit}>
          ← Trang chủ
        </button>
        {cameraStatus === 'granted' && (
          <button
            className="btn btn-secondary experience__mask-toggle"
            onClick={() => setMaskEnabled((v) => !v)}
          >
            {maskEnabled ? 'Tắt mặt nạ nhện' : 'Bật mặt nạ nhện'}
          </button>
        )}
      </div>

      {cameraStatus === 'granted' && trackingStatus === 'ready' && (
        <p className="experience__hint">
          Duỗi ngón trỏ + ngón út, gập ngón giữa + áp út, gập ngón cái vào lòng
          bàn tay để bắn tơ 🕸️
        </p>
      )}

      {showOverlay && (
        <div className="experience__overlay">
          {cameraStatus === 'requesting' && (
            <>
              <div className="spinner" />
              <p>Đang xin quyền truy cập camera...</p>
            </>
          )}

          {cameraStatus === 'denied' && (
            <>
              <p className="experience__overlay-title">Chưa có quyền truy cập camera</p>
              <p>
                Hãy cho phép truy cập camera trong trình duyệt (thường ở biểu
                tượng khoá/camera trên thanh địa chỉ) rồi thử lại.
              </p>
              <button className="btn btn-primary" onClick={requestCamera}>
                Thử lại
              </button>
            </>
          )}

          {cameraStatus === 'unavailable' && (
            <>
              <p className="experience__overlay-title">Không tìm thấy camera</p>
              <p>Thiết bị của bạn cần có camera để sử dụng tính năng này.</p>
              <button className="btn btn-primary" onClick={requestCamera}>
                Thử lại
              </button>
            </>
          )}

          {cameraStatus === 'granted' && trackingStatus === 'loading' && (
            <>
              <div className="spinner" />
              <p>Đang tải mô hình nhận diện computer vision...</p>
            </>
          )}

          {cameraStatus === 'granted' && trackingStatus === 'error' && (
            <>
              <p className="experience__overlay-title">Không tải được mô hình nhận diện</p>
              <p>{trackingError?.message || 'Vui lòng kiểm tra kết nối mạng và thử lại.'}</p>
              <button className="btn btn-primary" onClick={() => window.location.reload()}>
                Tải lại trang
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
