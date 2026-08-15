import { useEffect, useRef, useState, useCallback } from 'react'
import { FilesetResolver, HandLandmarker, FaceLandmarker } from '@mediapipe/tasks-vision'

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm'
const HAND_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

/**
 * Tải HandLandmarker + FaceLandmarker của MediaPipe Tasks Vision và cung cấp
 * hàm detect() để chạy nhận diện trên từng frame video.
 */
export function useHandTracking() {
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState(null)
  const handLandmarkerRef = useRef(null)
  const faceLandmarkerRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_BASE)

        const [hand, face] = await Promise.all([
          HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: 2,
          }),
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
          }),
        ])

        if (cancelled) {
          hand.close()
          face.close()
          return
        }

        handLandmarkerRef.current = hand
        faceLandmarkerRef.current = face
        setStatus('ready')
      } catch (err) {
        if (!cancelled) {
          console.error('Không thể tải mô hình nhận diện MediaPipe:', err)
          setError(err)
          setStatus('error')
        }
      }
    }

    load()

    return () => {
      cancelled = true
      handLandmarkerRef.current?.close()
      faceLandmarkerRef.current?.close()
    }
  }, [])

  const detect = useCallback((video, timestamp) => {
    const hand = handLandmarkerRef.current
    const face = faceLandmarkerRef.current
    if (!hand || !face || video.readyState < 2) {
      return { handLandmarks: [], faceLandmarks: [] }
    }

    const handResult = hand.detectForVideo(video, timestamp)
    const faceResult = face.detectForVideo(video, timestamp)

    return {
      handLandmarks: handResult.landmarks ?? [],
      handedness: handResult.handedness ?? [],
      faceLandmarks: faceResult.faceLandmarks ?? [],
    }
  }, [])

  return { status, error, detect }
}
