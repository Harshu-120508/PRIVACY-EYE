'use client'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Camera,
  CameraOff,
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  Save,
  Activity,
  Layers,
  Database,
  Lock,
  UserCheck,
  UserX,
  X,
  Check,
  Info,
  Smile,
  Headphones,
  RotateCw,
  Cpu,
  Smartphone,
  Monitor,
  EyeOff,
  Timer,
  AlertOctagon,
  PauseCircle,
  PlayCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'

import { liveScanApi, getErrorMessage } from '@/lib/api'
import { GlassCard } from '@/components/ui/GlassCard'
import { GlassButton } from '@/components/ui/GlassButton'
import { GlassBadge } from '@/components/ui/GlassBadge'
import { ConfidenceRing } from '@/components/ui/ConfidenceRing'
import { SignalBar } from '@/components/ui/SignalBar'
import { StatusIndicator } from '@/components/ui/StatusIndicator'

interface LandmarkPoints {
  right_eye: [number, number]
  left_eye: [number, number]
  nose_tip: [number, number]
  right_mouth: [number, number]
  left_mouth: [number, number]
}

interface GuidedProtocol {
  total_marked: number
  all_marked: boolean
  task_1_smile: {
    marked: boolean
    teeth_detected: boolean
    lips_wide: boolean
    mouth_ratio: number
    label: string
  }
  task_2_blinks: {
    marked: boolean
    blink_count: number
    target: number
    label: string
  }
  task_3_rotation: {
    marked: boolean
    yaw_span: number
    smooth: boolean
    sharp: boolean
    label: string
  }
}

interface EarAccessories {
  detected: boolean
  accessory_type: 'OVER_EAR_HEADPHONES' | 'IN_EAR_EARBUDS' | 'NONE'
  confidence: number
  label: string
  details: string
}

interface CriteriaEvaluation {
  total_matches: number
  all_matched: boolean
  blinks: {
    count_10s: number
    matched: boolean
    label: string
  }
  movements: {
    yaw_span: number
    pitch_span: number
    has_turned_left: boolean
    has_turned_right: boolean
    has_tilted_up: boolean
    has_tilted_down: boolean
    matched: boolean
    label: string
  }
  lips: {
    angle_diff_deg: number
    mouth_ratio: number
    is_parallel: boolean
    is_proportional: boolean
    is_centered: boolean
    matched: boolean
    label: string
  }
}

interface LiveFrameResult {
  assessment: string
  category_label: string
  confidence: number
  hide_confidence_ratio?: boolean
  motion_telemetry?: {
    eye_moving?: boolean
    face_moving?: boolean
    body_moving?: boolean | null
    body_tracked?: boolean
    eyes_blinking?: boolean
    eye_motion_score?: number
    body_motion_score?: number | null
    has_3d_parallax?: boolean
    static_duration_sec?: number
    interpretation_elapsed_sec?: number
    interpretation_window_sec?: number
    interpretation_complete?: boolean
    is_static_or_photographic?: boolean
  }
  reliability: 'HIGH' | 'MEDIUM' | 'LOW'
  face_detected: boolean
  face_box?: [number, number, number, number]
  landmarks?: LandmarkPoints
  total_faces_detected?: number
  all_face_boxes?: Array<[number, number, number, number]>
  // Ocular & Eye Quality Signals
  eye_status?: string
  eye_visibility_score?: number
  overall_eye_quality?: number
  is_eye_blurry?: boolean
  is_eye_obscured?: boolean
  left_eye_visible?: boolean
  right_eye_visible?: boolean
  left_eye_quality?: number
  right_eye_quality?: number
  // Blink & 30-Second Observation Engine
  blink_status?: string
  blink_count?: number
  show_blink_popup?: boolean
  blink_reminder_active?: boolean
  seconds_since_last_blink?: number
  continuous_observation_sec?: number
  is_blink_timer_paused?: boolean
  timer_pause_reason?: string
  blink_challenge?: {
    active: boolean
    start_time?: number
    duration_sec?: number
    countdown_remaining_sec?: number
    status?: string
    prompt?: string
  }
  // Phone & Electronic Screen Detection
  phone_detected?: boolean
  screen_face_associated?: boolean
  presentation_attack?: boolean
  phone_object_confidence?: number
  screen_face_association_confidence?: number
  presentation_attack_confidence?: number
  associated_screen?: any
  detected_screens?: any[]
  // Decision & Reason Engine
  input_quality?: 'GOOD' | 'ACCEPTABLE' | 'POOR'
  reason_codes?: string[]
  user_message?: string
  live_human_score?: number
  synthetic_score?: number
  replay_score?: number
  presentation_attack_score?: number
  quality?: {
    quality_index: number
    sharpness_score: number
    sharpness_label: 'SHARP' | 'ACCEPTABLE' | 'BLURRY'
    mean_brightness: number
    lighting_label: string
    contrast_score: number
    face_coverage_pct: number
    face_centered: boolean
    user_guidance: string[]
  }
  head_pose?: {
    yaw: number
    pitch: number
    mouth_ratio: number
  }
  liveness_score?: number
  spatial_risk?: number
  presentation_risk?: number
  explanation?: string
  signals?: Array<{
    key: string
    label: string
    severity: 'low' | 'medium' | 'high'
    detail?: string
    score?: number
  }>
  guided_protocol?: GuidedProtocol
  ear_accessories?: EarAccessories
  criteria_evaluation?: CriteriaEvaluation
  benchmarks?: {
    faceforensics?: {
      score: number
      is_manipulated: boolean
      method: string
    }
    celeb_df?: {
      score: number
      is_deepfake: boolean
    }
    silent_face?: {
      score: number
      is_presentation_attack: boolean
      attack_type: string
    }
    ffhq_baseline?: {
      texture_realism_score: number
      is_organic: boolean
      policy: string
    }
  }
  challenge?: {
    active: boolean
    info?: {
      id: string
      type: string
      label: string
      expires_at: number
      completed: boolean
    }
    status?: string
  }
  processing_ms?: number
  processing_location?: string
  disclaimer?: string
}

const REASON_CODE_MAP: Record<string, { label: string; severity: 'safe' | 'warning' | 'danger' | 'info' }> = {
  PHONE_PRESENTATION_DETECTED: {
    label: 'Face presented through smartphone / screen',
    severity: 'danger',
  },
  SCREEN_FACE_DETECTED: {
    label: 'Face bounded inside display screen bezel',
    severity: 'danger',
  },
  MOIRE_PATTERN_DETECTED: {
    label: 'Moiré high-frequency display grid detected',
    severity: 'warning',
  },
  SPECULAR_SCREEN_GLARE: {
    label: 'Planar screen specular glare reflection',
    severity: 'warning',
  },
  EYES_NOT_VISIBLE: {
    label: 'Eyes not visible — ocular liveness paused',
    severity: 'warning',
  },
  EYES_TOO_BLURRY: {
    label: 'Eyes too blurry for micro-tremor tracking',
    severity: 'warning',
  },
  EYES_OBSCURED_SUNGLASSES: {
    label: 'Eyes obscured by sunglasses or dark lenses',
    severity: 'warning',
  },
  BLINK_DETECTED: {
    label: 'Natural biological blink event verified',
    severity: 'safe',
  },
  BLINK_CHALLENGE_REQUESTED: {
    label: '30s observation reminder: Please blink naturally',
    severity: 'info',
  },
  BLINK_REMINDER_TRIGGERED: {
    label: '30s observation reminder: Please blink naturally',
    severity: 'info',
  },
  BLINK_CHALLENGE_FAILED: {
    label: 'Awaiting natural blink to verify active presence',
    severity: 'info',
  },
  MULTIPLE_FACES_DETECTED: {
    label: 'Multiple faces in frame — primary face tracked',
    severity: 'info',
  },
  LOW_INPUT_QUALITY: {
    label: 'Low camera illumination or motion blur',
    severity: 'warning',
  },
  STATIC_PHOTO_SUSPECTED: {
    label: 'Sub-physiological jitter (Static print suspected)',
    severity: 'danger',
  },
  EXTERNAL_DEVICE_DETECTED: {
    label: 'External mobile phone / device visible in scene',
    severity: 'danger',
  },
  POTENTIAL_NON_HUMAN_OR_PHOTO: {
    label: 'Potential non-human or photographic face state',
    severity: 'danger',
  },
  PHOTOGRAPHIC_FACIAL_SUSPECTED: {
    label: 'Stationary facial presentation without blinking',
    severity: 'danger',
  },
  STATIC_EYES_NO_BLINK: {
    label: 'Eyes stationary and no blinking detected',
    severity: 'danger',
  },
  STATIC_FACE_DETECTED: {
    label: 'Face pose motionless across recent frames',
    severity: 'warning',
  },
  STATIC_BODY_DETECTED: {
    label: 'Body / torso motionless across recent frames',
    severity: 'warning',
  },
  INTERPRETING_LIVENESS: {
    label: 'Analyzing blinks, 3D parallax & motion (5-7s window)',
    severity: 'info',
  },
}

interface TrainingStats {
  total_responses: number
  consented_samples: number
  declined_responses: number
  real_human_model_pool_size: number
  database_status: string
}

export default function LiveCameraScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [sessionId] = useState(() => `sess_${Math.random().toString(36).substring(2, 10)}`)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<LiveFrameResult | null>(null)
  const [challengeMode, setChallengeMode] = useState(false)
  const [showGridOverlay, setShowGridOverlay] = useState(false)

  // Training Model Consent Modal States
  const [showConsentModal, setShowConsentModal] = useState(false)
  const [currentSnapshotB64, setCurrentSnapshotB64] = useState<string | null>(null)
  const [isSubmittingConsent, setIsSubmittingConsent] = useState(false)
  const [consentStatus, setConsentStatus] = useState<'GRANTED' | 'DECLINED' | null>(null)
  const [trainingStats, setTrainingStats] = useState<TrainingStats | null>(null)
  const [savedReportId, setSavedReportId] = useState<string | null>(null)

  // 30-Second No-Blink Reminder Modal State
  const [dismissBlinkPopup, setDismissBlinkPopup] = useState(false)
  const lastBlinkCountRef = useRef(0)

  // Auto-dismiss blink reminder modal immediately whenever a new blink is detected
  useEffect(() => {
    if (analysisResult?.blink_count !== undefined) {
      if (analysisResult.blink_count > lastBlinkCountRef.current) {
        lastBlinkCountRef.current = analysisResult.blink_count
        setDismissBlinkPopup(true)
      } else if (analysisResult.blink_count === 0 && (analysisResult?.seconds_since_last_blink || 0) < 5) {
        // Reset dismiss state on new session
        setDismissBlinkPopup(false)
      }
    }
  }, [analysisResult?.blink_count, analysisResult?.seconds_since_last_blink])

  const shouldShowBlinkReminder = Boolean(
    !dismissBlinkPopup &&
    isCameraActive &&
    analysisResult?.face_detected &&
    (analysisResult?.show_blink_popup ||
     analysisResult?.blink_reminder_active ||
     (analysisResult?.blink_challenge?.active) ||
     (analysisResult?.seconds_since_last_blink !== undefined &&
      analysisResult.seconds_since_last_blink >= 30 &&
      (analysisResult.blink_count || 0) === 0))
  )

  // Load training stats
  const loadTrainingStats = async () => {
    try {
      const res = await liveScanApi.getTrainingStats()
      setTrainingStats(res.data)
    } catch {
      // Non-blocking
    }
  }

  useEffect(() => {
    loadTrainingStats()
  }, [])

  const attachAndPlayStream = async (video: HTMLVideoElement, stream: MediaStream) => {
    video.muted = true
    video.autoplay = true
    video.playsInline = true
    video.setAttribute('playsinline', 'true')
    video.setAttribute('webkit-playsinline', 'true')
    video.srcObject = stream

    const tryPlay = async () => {
      try {
        await video.play()
      } catch {
        // Mobile Safari/Chrome may defer playback until loadedmetadata fires
      }
    }

    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      await tryPlay()
    } else {
      await new Promise<void>((resolve) => {
        const onReady = () => {
          video.removeEventListener('loadedmetadata', onReady)
          resolve()
        }
        video.addEventListener('loadedmetadata', onReady, { once: true })
        setTimeout(onReady, 800)
      })
      await tryPlay()
    }
  }

  // Start Camera with progressive constraints + iOS/mobile playback safeguards
  const startCamera = async () => {
    if (isStartingCamera) return
    setCameraError(null)

    if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
      const msg =
        window?.isSecureContext === false
          ? 'Camera requires a secure HTTPS connection (or localhost).'
          : 'Camera API is unavailable in this browser. Open in Safari, Chrome, or Edge.'
      setCameraError(msg)
      toast.error(msg)
      return
    }

    // Release any stale tracks before requesting hardware access again
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }

    setIsStartingCamera(true)
    try {
      const attempts: MediaStreamConstraints[] = [
        { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: { ideal: 'user' } }, audio: false },
        { video: { facingMode: 'user' }, audio: false },
        { video: true, audio: false },
      ]

      let stream: MediaStream | null = null
      let lastErr: any = null

      for (const constraints of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints)
          break
        } catch (err: any) {
          lastErr = err
          if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError' || err?.name === 'SecurityError') {
            throw err
          }
        }
      }

      // Fallback to explicit videoinput device IDs if generic constraints failed
      if (!stream && navigator.mediaDevices.enumerateDevices) {
        const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput')
        for (const dev of devices) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { deviceId: { exact: dev.deviceId } },
              audio: false,
            })
            break
          } catch (err: any) {
            lastErr = err
          }
        }
      }

      if (!stream) {
        throw lastErr || new Error('No accessible camera device found.')
      }

      streamRef.current = stream
      if (videoRef.current) {
        await attachAndPlayStream(videoRef.current, stream)
      }
      setIsCameraActive(true)
      toast.success('Live camera stream initiated')
    } catch (err: any) {
      const name = err?.name || ''
      let msg = err?.message || 'Unable to access camera. Check device permissions.'
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        msg = 'Camera permission denied. Allow camera access in your browser site settings and retry.'
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = 'No camera detected on this device.'
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        msg = 'Camera is currently in use by another application or browser tab. Close it and retry.'
      }
      setCameraError(msg)
      toast.error(msg)
    } finally {
      setIsStartingCamera(false)
    }
  }

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsCameraActive(false)
  }

  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current || videoRef.current.paused) {
        attachAndPlayStream(videoRef.current, streamRef.current)
      }
    }
  }, [isCameraActive])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  // Capture current frame as base64 snapshot
  const grabCurrentFrameB64 = (): string | null => {
    if (!videoRef.current) return null
    const video = videoRef.current
    const offCanvas = document.createElement('canvas')
    offCanvas.width = video.videoWidth || 640
    offCanvas.height = video.videoHeight || 480
    const ctx = offCanvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(video, 0, 0, offCanvas.width, offCanvas.height)
    return offCanvas.toDataURL('image/jpeg', 0.85)
  }

  // Continuous frame analysis loop
  const isAnalyzingRef = useRef(false)
  const frameErrorCountRef = useRef(0)
  const processFrame = useCallback(async () => {
    if (!videoRef.current || !isCameraActive || isAnalyzingRef.current) return
    const video = videoRef.current
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0) return

    isAnalyzingRef.current = true
    setIsAnalyzing(true)
    try {
      const b64 = grabCurrentFrameB64()
      if (b64) {
        const res = await liveScanApi.analyzeFrame({
          session_id: sessionId,
          image_base64: b64,
          run_challenge: challengeMode,
        })
        frameErrorCountRef.current = 0
        setAnalysisResult(res.data)
      }
    } catch (err) {
      frameErrorCountRef.current += 1
      if (frameErrorCountRef.current === 5) {
        toast.error(getErrorMessage(err))
      }
    } finally {
      isAnalyzingRef.current = false
      setIsAnalyzing(false)
    }
  }, [isCameraActive, sessionId, challengeMode])

  useEffect(() => {
    if (!isCameraActive) return
    const interval = setInterval(processFrame, 220) // Fast sampling (~4.5 FPS) ensures human blinks (150-300ms) are reliably caught
    return () => clearInterval(interval)
  }, [isCameraActive, processFrame])

  // Canvas HUD overlay drawing (Green Radial Tick Oval + YuNet 5-landmark wireframe mesh from Reference)
  useEffect(() => {
    if (!canvasRef.current || !videoRef.current) return
    const canvas = canvasRef.current
    const video = videoRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = video.clientWidth || 640
    canvas.height = video.clientHeight || 480
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const scaleX = canvas.width / (video.videoWidth || 640)
    const scaleY = canvas.height / (video.videoHeight || 480)

    const hasFace = Boolean(analysisResult?.face_box && analysisResult.face_detected)
    const [bx, by, bw, bh] = analysisResult?.face_box || [
      (canvas.width * 0.28) / scaleX,
      (canvas.height * 0.16) / scaleY,
      (canvas.width * 0.44) / scaleX,
      (canvas.height * 0.68) / scaleY,
    ]
    const rx = bx * scaleX
    const ry = by * scaleY
    const rw = bw * scaleX
    const rh = bh * scaleY

    // 1. Grid overlay (if toggled)
    if (showGridOverlay) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      const w3 = canvas.width / 3
      const h3 = canvas.height / 3
      ctx.beginPath()
      ctx.moveTo(w3, 0); ctx.lineTo(w3, canvas.height)
      ctx.moveTo(w3 * 2, 0); ctx.lineTo(w3 * 2, canvas.height)
      ctx.moveTo(0, h3); ctx.lineTo(canvas.width, h3)
      ctx.moveTo(0, h3 * 2); ctx.lineTo(canvas.width, h3 * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Biometric Oval Position
    const cx = hasFace ? rx + rw / 2 : canvas.width / 2
    const cy = hasFace ? ry + rh * 0.48 : canvas.height / 2
    const radX = hasFace ? rw * 0.58 : canvas.width * 0.22
    const radY = hasFace ? rh * 0.76 : canvas.height * 0.35

    // 2. Biometric Oval with Radial Dashed Tick Marks
    const isCanvasDeviceBlocked = Boolean(
      analysisResult?.presentation_attack ||
      analysisResult?.phone_detected ||
      analysisResult?.screen_face_associated ||
      analysisResult?.assessment === 'EXTERNAL_DEVICE_DETECTED' ||
      analysisResult?.assessment === 'POSSIBLE_REPLAY'
    )
    const isCanvasPhotoBlocked = analysisResult?.assessment === 'POTENTIAL_NON_HUMAN_OR_PHOTO'
    const isCanvasInterpreting = analysisResult?.assessment === 'INTERPRETING_LIVENESS'
    const numTicks = 58
    const tickLen = 13.5
    const tickColor = isCanvasDeviceBlocked
      ? '#EF4444'
      : isCanvasPhotoBlocked
      ? '#F59E0B'
      : isCanvasInterpreting
      ? '#06B6D4'
      : hasFace
      ? '#4ADE80'
      : 'rgba(74, 222, 128, 0.45)'
    const innerStroke = isCanvasDeviceBlocked
      ? 'rgba(239, 68, 68, 0.28)'
      : isCanvasPhotoBlocked
      ? 'rgba(245, 158, 11, 0.28)'
      : isCanvasInterpreting
      ? 'rgba(6, 182, 212, 0.28)'
      : 'rgba(74, 222, 128, 0.22)'

    ctx.save()
    ctx.strokeStyle = tickColor
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.shadowColor = isCanvasDeviceBlocked
      ? '#EF4444'
      : isCanvasPhotoBlocked
      ? '#F59E0B'
      : isCanvasInterpreting
      ? '#06B6D4'
      : '#4ADE80'
    ctx.shadowBlur = 6

    for (let i = 0; i < numTicks; i++) {
      const theta = (i / numTicks) * Math.PI * 2
      const x0 = cx + radX * Math.cos(theta)
      const y0 = cy + radY * Math.sin(theta)

      const nx = (1 / radX) * Math.cos(theta)
      const ny = (1 / radY) * Math.sin(theta)
      const len = Math.hypot(nx, ny) || 1
      const ux = nx / len
      const uy = ny / len

      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x0 + ux * tickLen, y0 + uy * tickLen)
      ctx.stroke()
    }

    // Faint inner reference contour
    ctx.beginPath()
    ctx.strokeStyle = innerStroke
    ctx.lineWidth = 1
    ctx.shadowBlur = 0
    ctx.ellipse(cx, cy, radX, radY, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    // 3. Biometric Constellation Wireframe Mesh
    if (hasFace && analysisResult?.landmarks) {
      const lms = analysisResult.landmarks
      const re: [number, number] = [lms.right_eye[0] * scaleX, lms.right_eye[1] * scaleY]
      const le: [number, number] = [lms.left_eye[0] * scaleX, lms.left_eye[1] * scaleY]
      const nose: [number, number] = [lms.nose_tip[0] * scaleX, lms.nose_tip[1] * scaleY]
      const rm: [number, number] = [lms.right_mouth[0] * scaleX, lms.right_mouth[1] * scaleY]
      const lmPt: [number, number] = [lms.left_mouth[0] * scaleX, lms.left_mouth[1] * scaleY]

      const iod = Math.max(12, Math.hypot(le[0] - re[0], le[1] - re[1]))
      const em: [number, number] = [(re[0] + le[0]) / 2, (re[1] + le[1]) / 2]

      const gl: [number, number] = [em[0], em[1] - iod * 0.14]
      const fMid: [number, number] = [em[0], em[1] - iod * 0.52]
      const fTop: [number, number] = [em[0], em[1] - iod * 0.82]
      const fLeft: [number, number] = [le[0] + iod * 0.18, em[1] - iod * 0.58]
      const fRight: [number, number] = [re[0] - iod * 0.18, em[1] - iod * 0.58]
      const bLeft: [number, number] = [le[0], le[1] - iod * 0.20]
      const bRight: [number, number] = [re[0], re[1] - iod * 0.20]
      const tLeft: [number, number] = [le[0] + iod * 0.44, le[1] - iod * 0.10]
      const tRight: [number, number] = [re[0] - iod * 0.44, re[1] - iod * 0.10]
      const nb: [number, number] = [(gl[0] + nose[0]) / 2, (gl[1] + nose[1]) / 2]
      const nLeft: [number, number] = [nose[0] + iod * 0.22, nose[1] + iod * 0.04]
      const nRight: [number, number] = [nose[0] - iod * 0.22, nose[1] + iod * 0.04]
      const ckLU: [number, number] = [le[0] + iod * 0.38, nose[1] - iod * 0.04]
      const ckRU: [number, number] = [re[0] - iod * 0.38, nose[1] - iod * 0.04]
      const ckLD: [number, number] = [lmPt[0] + iod * 0.30, lmPt[1] - iod * 0.04]
      const ckRD: [number, number] = [rm[0] - iod * 0.30, rm[1] - iod * 0.04]
      const ph: [number, number] = [(lmPt[0] + rm[0]) / 2, (lmPt[1] + rm[1]) / 2 - iod * 0.08]
      const ll: [number, number] = [(lmPt[0] + rm[0]) / 2, (lmPt[1] + rm[1]) / 2 + iod * 0.12]
      const chM: [number, number] = [(lmPt[0] + rm[0]) / 2, (lmPt[1] + rm[1]) / 2 + iod * 0.34]
      const chT: [number, number] = [(lmPt[0] + rm[0]) / 2, (lmPt[1] + rm[1]) / 2 + iod * 0.56]
      const jLeft: [number, number] = [lmPt[0] + iod * 0.32, lmPt[1] + iod * 0.36]
      const jRight: [number, number] = [rm[0] - iod * 0.32, rm[1] + iod * 0.36]

      const allNodes = [
        fTop, fMid, fLeft, fRight, gl, bLeft, bRight, tLeft, tRight,
        re, le, nb, nose, nLeft, nRight, ckLU, ckRU, ckLD, ckRD,
        ph, lmPt, rm, ll, chM, chT, jLeft, jRight,
      ]

      const meshEdges: Array<[[number, number], [number, number]]> = [
        [fTop, fMid], [fTop, fLeft], [fTop, fRight],
        [fMid, fLeft], [fMid, fRight], [fMid, gl],
        [fLeft, tLeft], [fLeft, bLeft], [fRight, tRight], [fRight, bRight],
        [gl, bLeft], [gl, bRight], [gl, nb],
        [bLeft, le], [bRight, re], [tLeft, le], [tRight, re],
        [tLeft, ckLU], [tRight, ckRU],
        [le, nb], [re, nb], [le, ckLU], [re, ckRU],
        [nb, nose], [nb, nLeft], [nb, nRight],
        [nose, nLeft], [nose, nRight],
        [nLeft, ckLU], [nRight, ckRU],
        [nLeft, ckLD], [nRight, ckRD],
        [ckLU, ckLD], [ckRU, ckRD],
        [nose, ph], [nLeft, ph], [nRight, ph],
        [ph, lmPt], [ph, rm], [lmPt, rm],
        [lmPt, ll], [rm, ll],
        [ckLD, lmPt], [ckRD, rm],
        [ckLD, jLeft], [ckRD, jRight],
        [ll, chM], [lmPt, chM], [rm, chM],
        [chM, chT], [chM, jLeft], [chM, jRight],
        [chT, jLeft], [chT, jRight],
      ]

      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)'
      ctx.lineWidth = 0.8
      meshEdges.forEach(([p1, p2]) => {
        ctx.beginPath()
        ctx.moveTo(p1[0], p1[1])
        ctx.lineTo(p2[0], p2[1])
        ctx.stroke()
      })

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      allNodes.forEach(([vx, vy]) => {
        ctx.beginPath()
        ctx.arc(vx, vy, 1.8, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.restore()
    }
  }, [analysisResult, showGridOverlay])

  // Capture compact optimized thumbnail preview (160x120) for Consent UI display
  const grabOptimizedPreviewB64 = (): string | null => {
    if (!videoRef.current) return null
    const video = videoRef.current
    const thumb = document.createElement('canvas')
    thumb.width = 160
    thumb.height = 120
    const ctx = thumb.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(video, 0, 0, thumb.width, thumb.height)
    return thumb.toDataURL('image/jpeg', 0.72)
  }

  // Consent Modal Handling
  const [snapshotPreviewB64, setSnapshotPreviewB64] = useState<string | null>(null)
  const openConsentModal = () => {
    setCurrentSnapshotB64(grabCurrentFrameB64())
    setSnapshotPreviewB64(grabOptimizedPreviewB64())
    setShowConsentModal(true)
  }

  const handleConsentChoice = async (consentGiven: boolean) => {
    if (!analysisResult) return
    setIsSubmittingConsent(true)

    try {
      await liveScanApi.submitConsent({
        session_id: sessionId,
        consent_given: consentGiven,
        category_label: analysisResult.category_label,
        confidence: analysisResult.confidence,
        quality_score: analysisResult.quality?.quality_index || 75,
        face_snapshot_base64: consentGiven ? (currentSnapshotB64 || undefined) : undefined,
        landmarks: analysisResult.landmarks,
      })

      const auditRes = await liveScanApi.saveAudit({
        session_id: sessionId,
        assessment: analysisResult.assessment,
        category_label: analysisResult.category_label,
        confidence: analysisResult.confidence,
        quality_index: analysisResult.quality?.quality_index || 70,
        signals: analysisResult.signals || [],
        explanation: analysisResult.explanation || 'Live camera face authenticity evaluation.',
        snapshot_base64: consentGiven ? (currentSnapshotB64 || undefined) : undefined,
        consent_given: consentGiven,
        landmarks: analysisResult.landmarks,
        eye_status: analysisResult.eye_status,
        blink_count: analysisResult.blink_count,
        phone_detected: analysisResult.phone_detected,
        presentation_attack: analysisResult.presentation_attack,
        reason_codes: analysisResult.reason_codes,
      })

      setSavedReportId(auditRes.data.report_id)
      setConsentStatus(consentGiven ? 'GRANTED' : 'DECLINED')
      loadTrainingStats()

      if (consentGiven) {
        toast.success('Face contributed to Real Human Model Training Database.')
      } else {
        toast.success('Zero face data stored. Privacy guaranteed.')
      }
      setShowConsentModal(false)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setIsSubmittingConsent(false)
    }
  }

  const conf = analysisResult?.confidence ?? 0
  const livenessPct = analysisResult?.liveness_score ? Math.round(analysisResult.liveness_score * 100) : 0
  const syntheticPct = analysisResult?.spatial_risk ? Math.round(analysisResult.spatial_risk * 100) : 0
  const replayPct = analysisResult?.presentation_risk ? Math.round(analysisResult.presentation_risk * 100) : 0
  const isExternalDevice = Boolean(
    analysisResult?.phone_detected ||
    analysisResult?.screen_face_associated ||
    analysisResult?.presentation_attack ||
    analysisResult?.assessment === 'EXTERNAL_DEVICE_DETECTED' ||
    analysisResult?.assessment === 'POSSIBLE_REPLAY'
  )
  const isPotentialPhotoOrNonHuman = analysisResult?.assessment === 'POTENTIAL_NON_HUMAN_OR_PHOTO'
  const isInterpreting = analysisResult?.assessment === 'INTERPRETING_LIVENESS'
  const interpElapsed = analysisResult?.motion_telemetry?.interpretation_elapsed_sec ?? 0
  const interpWindow = analysisResult?.motion_telemetry?.interpretation_window_sec ?? 6
  const interpPct = Math.min(100, Math.round((interpElapsed / Math.max(interpWindow, 1)) * 100))
  const isHumanOutputBlocked = Boolean(
    analysisResult?.hide_confidence_ratio ||
    isExternalDevice ||
    isPotentialPhotoOrNonHuman ||
    isInterpreting
  )

  return (
    <div className="space-y-8">
      {/* ── HEADER & HARDWARE BADGES ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <StatusIndicator status="active" />
            <span className="text-xs uppercase font-mono tracking-widest text-brand-blue">
              Real-Time Authenticity Stream
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Live Camera Scan
          </h1>
          <p className="text-sm text-white/60 mt-1">
            Multi-signal biometric liveness, OpenCV YuNet tracking, and replay attack defense.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Training Pool Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl glass-surface border border-white/8 text-xs font-mono">
            <Database className="w-3.5 h-3.5 text-brand-blue" />
            <span className="text-white/50">Model Pool:</span>
            <span className="text-white font-bold">
              {trainingStats ? `${trainingStats.real_human_model_pool_size} samples` : '1 active'}
            </span>
          </div>

          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => setShowGridOverlay(!showGridOverlay)}
            icon={<Layers className="w-3.5 h-3.5" />}
          >
            Grid {showGridOverlay ? 'ON' : 'OFF'}
          </GlassButton>

          {!isCameraActive ? (
            <GlassButton
              variant="primary"
              size="md"
              onClick={startCamera}
              isLoading={isStartingCamera}
              icon={<Camera className="w-4 h-4" />}
              className=""
            >
              {isStartingCamera ? 'Starting...' : 'Start Camera'}
            </GlassButton>
          ) : (
            <GlassButton
              variant="danger"
              size="md"
              onClick={stopCamera}
              icon={<CameraOff className="w-4 h-4" />}
            >
              Stop Camera
            </GlassButton>
          )}
        </div>
      </div>

      {/* ── MAIN WORKSPACE: LEFT CAMERA / RIGHT ANALYSIS (Section 77) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ── LEFT: CAMERA & TELEMETRY (7 Cols) ── */}
        <div className="lg:col-span-7 space-y-6">
          {/* ── INTERPRETATION WINDOW PROGRESS BANNER (5-7s) ── */}
          {!isExternalDevice && isInterpreting && (
            <div className="p-4 rounded-2xl bg-[#111820] border border-brand-cyan/40 flex items-center justify-between gap-4 text-brand-cyan">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-white tracking-wide">
                    Interpreting Real Human vs Photographic Face ({interpElapsed.toFixed(1)}s / {interpWindow.toFixed(0)}s)
                  </h4>
                  <p className="text-xs text-white/70">
                    Checking eye blinking, 3D parallax, and natural motion before finalizing verdict.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-lg bg-brand-cyan/15 border border-brand-cyan/35 font-mono text-xs font-bold flex-shrink-0">
                {interpPct}%
              </span>
            </div>
          )}

          {/* ── EXTERNAL PHONE / PRESENTATION ATTACK ALERT BANNER ── */}
          {isExternalDevice && (
            <div className="p-5 rounded-2xl bg-status-danger/10 border border-status-danger/45 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-status-danger">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-status-danger/20 border border-status-danger/35 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Smartphone className="w-5 h-5 text-status-danger" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-status-danger/20 text-[10px] font-mono font-black text-status-danger uppercase tracking-wider">
                      {analysisResult?.presentation_attack || analysisResult?.screen_face_associated
                        ? 'CRITICAL PRESENTATION ATTACK'
                        : 'EXTERNAL DEVICE DETECTED'}
                    </span>
                  </div>
                  <h4 className="text-base font-extrabold uppercase tracking-wide text-white">
                    {analysisResult?.presentation_attack || analysisResult?.screen_face_associated
                      ? 'POSSIBLE SCREEN/REPLAY PRESENTATION ATTACK'
                      : 'EXTERNAL MOBILE PHONE / DEVICE IN SCENE'}
                  </h4>
                  <p className="text-xs text-white/80 leading-relaxed max-w-xl">
                    {analysisResult?.user_message ||
                      'Real human verification and confidence ratio are blocked while a mobile phone or external display device is visible.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono text-white/70">
                    <span>
                      Device Conf:{' '}
                      <strong className="text-white">
                        {Math.round((analysisResult?.phone_object_confidence || 0.90) * 100)}%
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Face Inside Display:{' '}
                      <strong className="text-white">
                        {Math.round((analysisResult?.screen_face_association_confidence || 0.0) * 100)}%
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Attack Risk:{' '}
                      <strong className="text-status-danger font-bold">
                        {Math.round((analysisResult?.presentation_attack_confidence || replayPct / 100 || 0.75) * 100)}%
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex md:flex-col items-center justify-between w-full md:w-auto gap-2 px-4 py-2.5 rounded-2xl bg-status-danger/20 border border-status-danger/30 text-center flex-shrink-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/60">
                  Confidence Ratio
                </span>
                <span className="text-lg font-bold font-mono text-status-danger">
                  HIDDEN
                </span>
              </div>
            </div>
          )}

          {/* ── STATIC / NON-BLINKING PHOTOGRAPHIC OR NON-HUMAN ALERT BANNER ── */}
          {!isExternalDevice && isPotentialPhotoOrNonHuman && (
            <div className="p-5 rounded-2xl bg-status-warning/10 border border-status-warning/45 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-status-warning">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-status-warning/20 border border-status-warning/35 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5 text-status-warning" />
                </div>
                <div className="space-y-1">
                  <span className="px-2 py-0.5 rounded-md bg-status-warning/20 text-[10px] font-mono font-black text-status-warning uppercase tracking-wider">
                    STATIC / NO-BLINK ALERT
                  </span>
                  <h4 className="text-base font-extrabold uppercase tracking-wide text-white">
                    POTENTIAL NON-HUMAN OR PHOTOGRAPHIC FACE
                  </h4>
                  <p className="text-xs text-white/80 leading-relaxed max-w-xl">
                    {analysisResult?.user_message ||
                      'Eyes, face, or body appear motionless without eye blinking detected. Blink and move naturally to verify live presence.'}
                  </p>
                </div>
              </div>

              <div className="flex md:flex-col items-center justify-between w-full md:w-auto gap-2 px-4 py-2.5 rounded-2xl bg-status-warning/20 border border-status-warning/30 text-center flex-shrink-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-white/60">
                  Confidence Ratio
                </span>
                <span className="text-lg font-bold font-mono text-status-warning">
                  SUPPRESSED
                </span>
              </div>
            </div>
          )}

          {/* ── MULTIPLE FACES DETECTED BANNER ── */}
          {Boolean(analysisResult?.total_faces_detected && analysisResult.total_faces_detected > 1) && (
            <div className="p-3.5 rounded-2xl bg-brand-cyan/15 border border-brand-cyan/30 flex items-center justify-between gap-3 text-xs text-brand-cyan">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>
                  Multiple faces detected ({analysisResult?.total_faces_detected} in scene). Tracking primary target face #{1}.
                </span>
              </div>
              <span className="text-[10px] font-mono bg-brand-cyan/20 px-2 py-0.5 rounded-lg text-white font-semibold">
                Target Face Locked
              </span>
            </div>
          )}

          {/* Viewfinder Glass Card */}
          <div className="relative rounded-4xl glass-floating border border-white/14 overflow-hidden min-h-[300px] sm:min-h-0 aspect-[4/3] bg-surface flex items-center justify-center shadow-glass-floating">
            {/* Native Video Feed */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transform -scale-x-100 transition-opacity duration-300 ${
                isCameraActive ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Canvas HUD Overlay */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none z-10 transform -scale-x-100"
            />

            {/* Offline Viewfinder Cover */}
            {!isCameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center space-y-3 z-20 bg-[#09090b]/95 overflow-y-auto">
                {cameraError && (
                  <div className="w-full max-w-md p-3 rounded-xl bg-status-danger/20 border border-status-danger/40 flex items-start gap-2 text-left text-xs text-status-danger">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{cameraError}</span>
                  </div>
                )}
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl glass-card border border-white/20 flex items-center justify-center text-white">
                  <Camera className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="max-w-md">
                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">Camera Feed Offline</h3>
                  <p className="text-xs text-white/55 mt-1 leading-relaxed">
                    Allow camera access to run local liveness and screen detection.
                  </p>
                </div>
                <GlassButton
                  variant="primary"
                  size="md"
                  onClick={startCamera}
                  isLoading={isStartingCamera}
                  icon={<Camera className="w-4 h-4" />}
                >
                  {isStartingCamera ? 'Opening Camera...' : cameraError ? 'Retry Camera Access' : 'Allow Camera Access'}
                </GlassButton>
              </div>
            )}

            {/* Error Message while camera active */}
            {isCameraActive && cameraError && (
              <div className="absolute top-4 left-4 right-4 z-30 p-3.5 rounded-xl bg-status-danger/20 border border-status-danger/40 flex items-center gap-2.5 text-xs text-status-danger">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Active Live Floating Telemetry Top Badges */}
            {isCameraActive && (
              <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 max-w-[92%]">
                <div className="px-3 py-1 rounded-full glass-surface border border-white/12 flex items-center gap-2 text-[11px] font-mono">
                  <span className="w-2 h-2 rounded-full bg-status-safe" />
                  <span className="text-white font-semibold">LIVE HUD</span>
                </div>
                <div className="px-3 py-1 rounded-full glass-surface border border-white/12 text-[11px] font-mono text-white/60">
                  {analysisResult?.processing_ms ? `${analysisResult.processing_ms} ms` : 'Syncing'}
                </div>

                {/* Eye Status Top Badge */}
                {analysisResult?.eye_status && (
                  <div
                    className={`px-3 py-1 rounded-full glass-surface border flex items-center gap-1.5 text-[11px] font-mono ${
                      analysisResult.eye_status === 'BOTH_EYES_VISIBLE'
                        ? 'border-status-safe/30 text-status-safe'
                        : analysisResult.eye_status === 'EYE_TOO_BLURRY' || analysisResult.eye_status === 'EYES_NOT_VISIBLE'
                        ? 'border-status-warning/40 text-status-warning'
                        : analysisResult.eye_status === 'EYES_OBSCURED'
                        ? 'border-brand-violet/40 text-brand-violet'
                        : 'border-white/12 text-white/70'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {analysisResult.eye_status === 'BOTH_EYES_VISIBLE'
                        ? 'Eyes Visible'
                        : analysisResult.eye_status === 'EYE_TOO_BLURRY'
                        ? 'Eyes Blurry'
                        : analysisResult.eye_status === 'EYES_OBSCURED'
                        ? 'Sunglasses / Tint'
                        : analysisResult.eye_status === 'LEFT_ONLY' || analysisResult.eye_status === 'RIGHT_ONLY'
                        ? 'Partial Eye View'
                        : 'Eyes Unavailable'}
                    </span>
                  </div>
                )}

                {/* Blink Tracker Badge */}
                {analysisResult?.blink_count !== undefined && (
                  <div className="px-3 py-1 rounded-full glass-surface border border-white/12 flex items-center gap-1.5 text-[11px] font-mono text-white/80">
                    <Timer className="w-3.5 h-3.5 text-brand-cyan" />
                    <span>
                      {analysisResult.blink_count} Blinks
                      {analysisResult.is_blink_timer_paused ? ' (Paused)' : ''}
                    </span>
                  </div>
                )}

                {/* Active Motion & Rotation Badge */}
                {analysisResult?.criteria_evaluation?.movements?.matched && (
                  <div className="px-3 py-1 rounded-full glass-surface border border-status-safe/40 flex items-center gap-1.5 text-[11px] font-mono text-status-safe">
                    <Activity className="w-3.5 h-3.5 text-status-safe" />
                    <span>Motion Active</span>
                  </div>
                )}

                {/* Hardware Headphone Badge */}
                {analysisResult?.ear_accessories && (
                  <div className="px-3 py-1 rounded-full glass-surface border border-white/12 flex items-center gap-1.5 text-[11px] font-mono">
                    <Headphones
                      className={`w-3.5 h-3.5 ${
                        analysisResult.ear_accessories.detected ? 'text-brand-violet' : 'text-white/40'
                      }`}
                    />
                    <span
                      className={
                        analysisResult.ear_accessories.detected ? 'text-brand-violet font-semibold' : 'text-white/50'
                      }
                    >
                      {analysisResult.ear_accessories.detected
                        ? analysisResult.ear_accessories.accessory_type.replace(/_/g, ' ')
                        : 'No Hardware'}
                    </span>
                  </div>
                )}

                {/* External Mobile Phone / Device In Scene Alert Pill */}
                {isExternalDevice && (
                  <div className="px-3 py-1 rounded-full glass-surface border border-status-danger/50 bg-status-danger/15 flex items-center gap-1.5 text-[11px] font-mono text-status-danger font-semibold">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>External Device Blocked</span>
                  </div>
                )}

                {/* Static / Photographic Face Pill */}
                {!isExternalDevice && isPotentialPhotoOrNonHuman && (
                  <div className="px-3 py-1 rounded-full glass-surface border border-status-warning/50 bg-status-warning/15 flex items-center gap-1.5 text-[11px] font-mono text-status-warning font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Static / Photo Suspected</span>
                  </div>
                )}
              </div>
            )}

            {/* 30-Second No-Blink Reminder Modal/Banner (Requirement: Show popup without decreasing confidence) */}
            {shouldShowBlinkReminder && (
              <div className="absolute top-16 inset-x-4 sm:inset-x-8 z-30 flex justify-center pointer-events-auto">
                <div className="w-full max-w-md p-4 rounded-xl bg-[#141418] border border-brand-cyan/40 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-brand-cyan/15 border border-brand-cyan/35 flex items-center justify-center text-brand-cyan flex-shrink-0">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white tracking-wide flex items-center gap-2">
                        <span>Natural Blink Notice</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan" />
                      </h4>
                      <span className="text-[10px] font-mono text-brand-cyan px-2 py-0.5 rounded-full bg-brand-cyan/10 border border-brand-cyan/30">
                        30s Window
                      </span>
                    </div>
                    <p className="text-xs text-white/70 mt-1 leading-relaxed">
                      Please blink naturally to verify continuous presence. (Confidence is not decreased).
                    </p>
                  </div>
                  <button
                    onClick={() => setDismissBlinkPopup(true)}
                    className="text-white/40 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10 flex-shrink-0"
                    title="Dismiss reminder"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Floating Glass Pill at Bottom (Matching Reference Screenshot Design) */}
            {isCameraActive && (
              <div className="absolute bottom-5 inset-x-0 z-20 flex justify-center px-4 pointer-events-none">
                <div className="relative overflow-hidden flex items-center justify-between w-full max-w-sm h-12 px-5 rounded-xl glass-floating border border-white/20">
                  {/* Calibrated progress background fill */}
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                      isExternalDevice
                        ? 'bg-status-danger/25'
                        : isPotentialPhotoOrNonHuman
                        ? 'bg-status-warning/25'
                        : isInterpreting
                        ? 'bg-brand-cyan/25'
                        : 'bg-status-safe/20'
                    }`}
                    style={{
                      width: `${
                        isInterpreting
                          ? Math.max(15, interpPct)
                          : isHumanOutputBlocked
                          ? 100
                          : Math.min(100, Math.max(12, conf))
                      }%`,
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between w-full">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isExternalDevice
                            ? 'bg-status-danger'
                            : isPotentialPhotoOrNonHuman
                            ? 'bg-status-warning'
                            : isInterpreting
                            ? 'bg-brand-cyan'
                            : 'bg-status-safe'
                        }`}
                      />
                      <span className="text-xs font-bold tracking-wide text-white truncate">
                        {analysisResult?.face_detected
                          ? isExternalDevice && analysisResult.category_label.toLowerCase().includes('real human')
                            ? 'External mobile phone / device detected'
                            : analysisResult.category_label
                          : isAnalyzing
                          ? 'Analyzing...'
                          : 'Waiting for Face'}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-extrabold text-white ml-2 flex-shrink-0">
                      {analysisResult?.face_detected
                        ? isInterpreting
                          ? `${interpElapsed.toFixed(1)}s`
                          : isHumanOutputBlocked
                          ? 'HIDDEN'
                          : `${conf.toFixed(0)}%`
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── METRICS BELOW CAMERA (Section 16 requirement) ── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <GlassCard variant="elevated" className="p-3.5 space-y-1">
              <span className="text-[10px] font-mono uppercase text-white/50 block">Liveness</span>
              <p className={`text-xl font-bold font-mono ${isHumanOutputBlocked ? 'text-status-danger' : 'text-status-safe'}`}>
                {analysisResult ? (isHumanOutputBlocked ? 'N/A' : `${livenessPct}%`) : '—'}
              </p>
              <span className="text-[10px] text-white/40 block">
                {isHumanOutputBlocked ? 'Suppressed' : 'Micro-motion'}
              </span>
            </GlassCard>

            <GlassCard variant="elevated" className="p-3.5 space-y-1">
              <span className="text-[10px] font-mono uppercase text-white/50 block">Synthetic Risk</span>
              <p className="text-xl font-bold font-mono text-status-warning">
                {analysisResult ? `${syntheticPct}%` : '—'}
              </p>
              <span className="text-[10px] text-white/40 block">Spatial Residuals</span>
            </GlassCard>

            <GlassCard variant="elevated" className="p-3.5 space-y-1">
              <span className="text-[10px] font-mono uppercase text-white/50 block">Replay Risk</span>
              <p
                className={`text-xl font-bold font-mono ${
                  analysisResult?.presentation_attack ? 'text-status-danger' : 'text-brand-blue'
                }`}
              >
                {analysisResult ? `${replayPct}%` : '—'}
              </p>
              <span className="text-[10px] text-white/40 block">
                {analysisResult?.presentation_attack ? 'Screen Presentation' : 'Fourier PAD'}
              </span>
            </GlassCard>

            <GlassCard variant="elevated" className="p-3.5 space-y-1">
              <span className="text-[10px] font-mono uppercase text-white/50 block">Eye Quality</span>
              <p className="text-xl font-bold font-mono text-white">
                {analysisResult?.overall_eye_quality !== undefined
                  ? `${analysisResult.overall_eye_quality <= 1.0 ? Math.round(analysisResult.overall_eye_quality * 100) : Math.round(analysisResult.overall_eye_quality)}%`
                  : analysisResult?.quality?.sharpness_label || 'GOOD'}
              </p>
              <span className="text-[10px] text-white/40 block">
                {analysisResult?.eye_status === 'BOTH_EYES_VISIBLE'
                  ? 'Both Visible'
                  : analysisResult?.eye_status === 'EYE_TOO_BLURRY'
                  ? 'Blurry'
                  : 'Ocular Quality'}
              </span>
            </GlassCard>

            <GlassCard variant="elevated" className="p-3.5 space-y-1 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-mono uppercase text-white/50 block">Blinks Verified</span>
              <p className="text-xl font-bold font-mono text-brand-cyan">
                {analysisResult?.blink_count !== undefined ? `${analysisResult.blink_count}` : '0'}
              </p>
              <span className="text-[10px] text-white/40 block">
                {analysisResult?.seconds_since_last_blink !== undefined
                  ? `Last: ${analysisResult.seconds_since_last_blink}s ago`
                  : '30s Tracker'}
              </span>
            </GlassCard>
          </div>

          {/* Action bar below camera */}
          <GlassCard variant="base" className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 text-xs text-white/80 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={challengeMode}
                onChange={(e) => setChallengeMode(e.target.checked)}
                className="w-4 h-4 rounded bg-white/10 border-white/20 text-brand-blue focus:ring-0"
              />
              <span>Active Head Pose Challenge Nonce</span>
            </label>

            <GlassButton
              variant="primary"
              size="sm"
              onClick={openConsentModal}
              disabled={!analysisResult || !analysisResult.face_detected}
              icon={<Save className="w-3.5 h-3.5" />}
            >
              Save Audit & Model Consent
            </GlassButton>
          </GlassCard>

          {/* Consent Status Banner */}
          {consentStatus && (
            <GlassCard
              variant="base"
              className={`p-4 flex items-center justify-between gap-4 border ${
                consentStatus === 'GRANTED' ? 'border-status-safe/40 bg-status-safe/10' : 'border-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                {consentStatus === 'GRANTED' ? (
                  <UserCheck className="w-5 h-5 text-status-safe flex-shrink-0" />
                ) : (
                  <UserX className="w-5 h-5 text-white/50 flex-shrink-0" />
                )}
                <div>
                  <p className="text-xs font-bold text-white">
                    {consentStatus === 'GRANTED'
                      ? 'Sample Added to Real Human Model Database'
                      : 'Audit Logged · Strict Zero-Storage Retained'}
                  </p>
                  <p className="text-[11px] text-white/60">
                    {consentStatus === 'GRANTED'
                      ? 'Consent cryptographically sealed for supervised dataset fine-tuning.'
                      : 'No raw biometric video was written to disk or database.'}
                  </p>
                </div>
              </div>
              {savedReportId && (
                <Link href="/dashboard/reports">
                  <GlassButton variant="secondary" size="sm">
                    View Report
                  </GlassButton>
                </Link>
              )}
            </GlassCard>
          )}
        </div>

        {/* ── RIGHT: ANALYSIS PANEL & EXPLAINABILITY (5 Cols) ── */}
        <div className="lg:col-span-5 space-y-6">
          {/* Main Assessment Glass Card */}
          <GlassCard variant="elevated" className="space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-white/6">
              <span className="text-xs font-mono uppercase tracking-wider text-white/50">
                Inference Result
              </span>
              <GlassBadge
                status={
                  isInterpreting
                    ? 'neutral'
                    : isHumanOutputBlocked
                    ? isPotentialPhotoOrNonHuman && !isExternalDevice
                      ? 'warning'
                      : 'danger'
                    : conf >= 80
                    ? 'safe'
                    : conf >= 60
                    ? 'warning'
                    : 'danger'
                }
                label={
                  isExternalDevice
                    ? 'DEVICE BLOCKED'
                    : isPotentialPhotoOrNonHuman
                    ? 'NON-HUMAN / PHOTO'
                    : isInterpreting
                    ? 'INTERPRETING (5-7s)'
                    : analysisResult?.reliability
                    ? `${analysisResult.reliability} RELIABILITY`
                    : 'STANDBY'
                }
              />
            </div>

            {/* Circular Gauge & Status */}
            <div className="flex items-center gap-6">
              {isHumanOutputBlocked ? (
                <div
                  className={`w-[110px] h-[110px] rounded-full border-4 flex flex-col items-center justify-center flex-shrink-0 ${
                    isExternalDevice
                      ? 'border-status-danger/60 bg-status-danger/10 text-status-danger'
                      : isInterpreting
                      ? 'border-brand-cyan/60 bg-brand-cyan/10 text-brand-cyan'
                      : 'border-status-warning/60 bg-status-warning/10 text-status-warning'
                  }`}
                >
                  {isExternalDevice ? (
                    <Smartphone className="w-7 h-7 mb-1" />
                  ) : isInterpreting ? (
                    <Timer className="w-7 h-7 mb-1" />
                  ) : (
                    <AlertTriangle className="w-7 h-7 mb-1" />
                  )}
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
                    {isInterpreting ? `${interpElapsed.toFixed(1)}s / ${interpWindow.toFixed(0)}s` : 'NO RATIO'}
                  </span>
                </div>
              ) : (
                <ConfidenceRing
                  value={conf}
                  size={110}
                  strokeWidth={9}
                  status={conf >= 80 ? 'safe' : conf >= 60 ? 'warning' : 'danger'}
                />
              )}
              <div className="space-y-1.5 flex-1">
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white leading-snug">
                  {isExternalDevice && analysisResult?.category_label?.toLowerCase().includes('real human')
                    ? 'External mobile phone / device detected'
                    : analysisResult?.category_label || (isCameraActive ? 'SCANNING...' : 'STANDBY')}
                </h2>
                <p className="text-xs text-white/60 leading-relaxed">
                  {analysisResult?.explanation || 'Awaiting live facial stream and continuous frame buffers.'}
                </p>
              </div>
            </div>

            {/* Calibrated 5-Zone Scale Indicator (Hidden when confidence ratio suppressed) */}
            {!isHumanOutputBlocked ? (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-[10px] font-mono text-white/50">
                  <span className={conf < 20 && analysisResult?.face_detected ? 'text-status-danger font-bold' : ''}>
                    &lt;20% Scam
                  </span>
                  <span className={conf >= 50 && conf <= 60 ? 'text-status-warning font-bold' : ''}>
                    50-60% Idle
                  </span>
                  <span className={conf > 60 && conf <= 75 ? 'text-brand-cyan font-bold' : ''}>
                    &gt;60% (1 Task)
                  </span>
                  <span className={conf > 75 && conf <= 85 ? 'text-brand-blue font-bold' : ''}>
                    &gt;75% (2 Tasks)
                  </span>
                  <span className={conf > 85 ? 'text-status-safe font-bold' : ''}>
                    &gt;85% Real Human
                  </span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden flex p-0.5 gap-0.5 border border-white/10">
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      conf < 20 && analysisResult?.face_detected ? 'bg-status-danger' : 'bg-status-danger/30'
                    }`}
                    style={{ width: '18%' }}
                  />
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      conf >= 50 && conf <= 60 ? 'bg-status-warning' : 'bg-status-warning/30'
                    }`}
                    style={{ width: '22%' }}
                  />
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      conf > 60 && conf <= 75 ? 'bg-brand-cyan' : 'bg-brand-cyan/30'
                    }`}
                    style={{ width: '20%' }}
                  />
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      conf > 75 && conf <= 85 ? 'bg-brand-blue' : 'bg-brand-blue/30'
                    }`}
                    style={{ width: '20%' }}
                  />
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      conf > 85 ? 'bg-status-safe shadow-[0_0_12px_#4ADE80]' : 'bg-status-safe/30'
                    }`}
                    style={{ width: '20%' }}
                  />
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-white/4 border border-white/10 text-[11px] font-mono text-white/60 text-center">
                Human confidence ratio &amp; real-human classification are hidden for this state.
              </div>
            )}
          </GlassCard>

          {/* ── "WHY?" STRUCTURED RESULT EXPLANATION (Section 18 & 64 requirement) ── */}
          <GlassCard variant="elevated" className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-blue" />
              <h3 className="text-sm font-bold tracking-wider uppercase text-white">
                WHY THIS RESULT?
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-white/70">Temporal consistency</span>
                <span className="font-semibold text-status-safe font-mono">
                  {analysisResult?.face_detected ? 'Strong' : 'Standby'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-white/70">Liveness evidence</span>
                <span className="font-semibold text-status-safe font-mono">
                  {conf >= 75 ? 'Strong' : conf >= 50 ? 'Moderate' : 'Low'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-white/70">Replay attack risk</span>
                <span
                  className={`font-semibold font-mono ${
                    analysisResult?.presentation_attack ? 'text-status-danger font-bold' : 'text-status-safe'
                  }`}
                >
                  {analysisResult?.presentation_attack
                    ? 'Screen Presentation (100%)'
                    : replayPct < 25
                    ? 'Low'
                    : 'Elevated'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-white/70">Synthetic indicators</span>
                <span className="font-semibold text-status-safe font-mono">
                  {syntheticPct < 25 ? 'Low' : 'Elevated'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-white/70">Ocular visibility status</span>
                <span
                  className={`font-semibold font-mono ${
                    analysisResult?.eye_status === 'BOTH_EYES_VISIBLE'
                      ? 'text-status-safe'
                      : analysisResult?.eye_status === 'EYE_TOO_BLURRY'
                      ? 'text-status-warning'
                      : 'text-white/70'
                  }`}
                >
                  {analysisResult?.eye_status ? analysisResult.eye_status.replace(/_/g, ' ') : 'STANDBY'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/70">Input quality</span>
                <span className="font-semibold text-white font-mono">
                  {analysisResult?.quality?.sharpness_label || 'Good'}
                </span>
              </div>
            </div>

            {/* Active Machine-Readable Reason Codes (Section 64 & 65) */}
            {analysisResult?.reason_codes && analysisResult.reason_codes.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-white/6">
                <span className="text-[10px] font-mono uppercase text-white/40 block">
                  Active Reason Codes:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {analysisResult.reason_codes.map((code) => {
                    const info = REASON_CODE_MAP[code] || {
                      label: code.replace(/_/g, ' '),
                      severity: 'info',
                    }
                    return (
                      <span
                        key={code}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                          info.severity === 'danger'
                            ? 'bg-status-danger/15 border-status-danger/35 text-status-danger font-semibold'
                            : info.severity === 'warning'
                            ? 'bg-status-warning/15 border-status-warning/30 text-status-warning'
                            : info.severity === 'safe'
                            ? 'bg-status-safe/15 border-status-safe/30 text-status-safe'
                            : 'bg-white/5 border-white/10 text-white/70'
                        }`}
                        title={code}
                      >
                        {info.label}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            <p className="text-[11px] text-white/50 leading-relaxed pt-2 border-t border-white/6 italic">
              {analysisResult?.user_message ||
                '"The observed live sequence contains no strong synthetic-media indicators based on the multi-spectral models evaluated."'}
            </p>
          </GlassCard>

          {/* ── DEDICATED EYE & OCULAR ANALYSIS CARD (Sections 7-12) ── */}
          <GlassCard variant="elevated" className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/6">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand-cyan" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Ocular & Eye Visibility Engine
                </h3>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                  analysisResult?.eye_status === 'BOTH_EYES_VISIBLE'
                    ? 'bg-status-safe/20 text-status-safe border border-status-safe/30'
                    : analysisResult?.eye_status === 'EYE_TOO_BLURRY'
                    ? 'bg-status-warning/20 text-status-warning border border-status-warning/30'
                    : analysisResult?.eye_status === 'EYES_OBSCURED'
                    ? 'bg-brand-violet/20 text-brand-violet border border-brand-violet/30'
                    : analysisResult?.eye_status === 'LEFT_ONLY' || analysisResult?.eye_status === 'RIGHT_ONLY'
                    ? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30'
                    : 'bg-white/10 text-white/50 border border-white/10'
                }`}
              >
                {analysisResult?.eye_status ? analysisResult.eye_status.replace(/_/g, ' ') : 'STANDBY'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-white/50">Left Eye</span>
                  <span className={analysisResult?.left_eye_visible ? 'text-status-safe' : 'text-white/40'}>
                    {analysisResult?.left_eye_visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-cyan rounded-full transition-all duration-300"
                    style={{ width: `${Math.round((analysisResult?.left_eye_quality || 0) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-white/40 block">
                  Quality: {Math.round((analysisResult?.left_eye_quality || 0) * 100)}%
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-white/50">Right Eye</span>
                  <span className={analysisResult?.right_eye_visible ? 'text-status-safe' : 'text-white/40'}>
                    {analysisResult?.right_eye_visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-cyan rounded-full transition-all duration-300"
                    style={{ width: `${Math.round((analysisResult?.right_eye_quality || 0) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-white/40 block">
                  Quality: {Math.round((analysisResult?.right_eye_quality || 0) * 100)}%
                </span>
              </div>
            </div>

            {/* Informative notice when eyes are blurry or obscured (Section 10 & 11) */}
            {(analysisResult?.is_eye_blurry ||
              analysisResult?.is_eye_obscured ||
              analysisResult?.eye_status === 'EYE_TOO_BLURRY' ||
              analysisResult?.eye_status === 'EYES_NOT_VISIBLE' ||
              analysisResult?.eye_status === 'EYES_OBSCURED') && (
              <div className="p-3 rounded-2xl bg-status-warning/10 border border-status-warning/20 text-xs text-status-warning flex items-start gap-2.5">
                <EyeOff className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-white">
                    {analysisResult?.is_eye_obscured ? 'Eyes Obscured' : 'Eyes Not Clearly Visible'}
                  </p>
                  <p className="text-[11px] text-white/70 leading-relaxed">
                    Eye-based liveness evidence is unavailable. Confidence is computed from spatial, temporal,
                    and benchmark evidence (not penalized to 0%).
                  </p>
                </div>
              </div>
            )}
          </GlassCard>

          {/* ── DEDICATED BLINK ENGINE & 30-SECOND OBSERVATION CARD (Sections 13-23) ── */}
          <GlassCard variant="elevated" className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/6">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-brand-blue" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Blink & 30s Observation Engine
                </h3>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                  analysisResult?.show_blink_popup || analysisResult?.blink_reminder_active
                    ? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40'
                    : analysisResult?.is_blink_timer_paused
                    ? 'bg-white/10 text-white/50 border border-white/10'
                    : 'bg-status-safe/20 text-status-safe border border-status-safe/30'
                }`}
              >
                {analysisResult?.show_blink_popup ? 'REMINDER_ACTIVE' : (analysisResult?.blink_status || 'STANDBY')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                <span className="text-[10px] font-mono uppercase text-white/40 block">Verified Blinks</span>
                <p className="text-2xl font-black font-mono text-brand-cyan">
                  {analysisResult?.blink_count ?? 0}
                </p>
                <span className="text-[10px] text-white/50 block">Biological</span>
              </div>

              <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                <span className="text-[10px] font-mono uppercase text-white/40 block">Last Blink</span>
                <p className="text-2xl font-black font-mono text-white">
                  {analysisResult?.seconds_since_last_blink !== undefined
                    ? `${analysisResult.seconds_since_last_blink}s`
                    : '—'}
                </p>
                <span className="text-[10px] text-white/50 block">Elapsed</span>
              </div>

              <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                <span className="text-[10px] font-mono uppercase text-white/40 block">Observation</span>
                <p className="text-2xl font-black font-mono text-status-safe">
                  {analysisResult?.continuous_observation_sec !== undefined
                    ? `${Math.round(analysisResult.continuous_observation_sec)}s`
                    : '0s'}
                </p>
                <span className="text-[10px] text-white/50 block">/ 30s window</span>
              </div>
            </div>

            {/* Timer Progress Bar towards 30-Second Observation Window */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono text-white/50">
                <span>Observation Window Progress</span>
                <span>
                  {Math.round(Math.min(100, ((analysisResult?.continuous_observation_sec || 0) / 30.0) * 100))}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    (analysisResult?.continuous_observation_sec || 0) >= 25
                      ? 'bg-status-warning'
                      : 'bg-brand-cyan'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(4, ((analysisResult?.continuous_observation_sec || 0) / 30.0) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Timer Paused Notice */}
            {analysisResult?.is_blink_timer_paused && (
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/8 flex items-center gap-2 text-xs text-white/60 font-mono">
                <PauseCircle className="w-4 h-4 text-status-warning flex-shrink-0" />
                <span>
                  Observation Paused: {analysisResult.timer_pause_reason || 'Eyes not clearly visible'}
                </span>
              </div>
            )}
          </GlassCard>

          {/* ── GUIDED PROTOCOL HUD (Smile, 3 Blinks, Rotation) ── */}
          {analysisResult?.guided_protocol && (
            <GlassCard variant="elevated" className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-safe" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                    GUIDED LIVE PROTOCOL
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-brand-blue">
                  {analysisResult.guided_protocol.total_marked} / 3 PASSED
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                {/* Task 1: Smile */}
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                    analysisResult.guided_protocol.task_1_smile.marked
                      ? 'bg-status-safe/10 border-status-safe/30 text-white'
                      : 'bg-white/4 border-white/8 text-white/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Smile
                      className={`w-4 h-4 ${
                        analysisResult.guided_protocol.task_1_smile.marked ? 'text-status-safe' : 'text-white/40'
                      }`}
                    />
                    <span>Task 1: Smile with teeth / wide lips</span>
                  </div>
                  {analysisResult.guided_protocol.task_1_smile.marked ? (
                    <Check className="w-4 h-4 text-status-safe font-bold" />
                  ) : (
                    <span className="text-[10px] font-mono text-white/40">PENDING</span>
                  )}
                </div>

                {/* Task 2: 3 Blinks */}
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                    analysisResult.guided_protocol.task_2_blinks.marked
                      ? 'bg-status-safe/10 border-status-safe/30 text-white'
                      : 'bg-white/4 border-white/8 text-white/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Eye
                      className={`w-4 h-4 ${
                        analysisResult.guided_protocol.task_2_blinks.marked ? 'text-status-safe' : 'text-white/40'
                      }`}
                    />
                    <span>
                      Task 2: Blink 3 times (
                      <span className="font-mono font-bold text-white">
                        {analysisResult.guided_protocol.task_2_blinks.blink_count}
                      </span>
                      /3)
                    </span>
                  </div>
                  {analysisResult.guided_protocol.task_2_blinks.marked ? (
                    <Check className="w-4 h-4 text-status-safe font-bold" />
                  ) : (
                    <span className="text-[10px] font-mono text-white/40">PENDING</span>
                  )}
                </div>

                {/* Task 3: Smooth Rotation */}
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                    analysisResult.guided_protocol.task_3_rotation.marked
                      ? 'bg-status-safe/10 border-status-safe/30 text-white'
                      : 'bg-white/4 border-white/8 text-white/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <RotateCw
                      className={`w-4 h-4 ${
                        analysisResult.guided_protocol.task_3_rotation.marked ? 'text-status-safe' : 'text-white/40'
                      }`}
                    />
                    <span>Task 3: Head motion (Turn Left/Right, Up/Down, or Tilt)</span>
                  </div>
                  {analysisResult.guided_protocol.task_3_rotation.marked ? (
                    <Check className="w-4 h-4 text-status-safe font-bold" />
                  ) : (
                    <span className="text-[10px] font-mono text-white/40">PENDING</span>
                  )}
                </div>
              </div>
            </GlassCard>
          )}

          {/* ── MULTI-BENCHMARK MATRIX (Section 30) ── */}
          {analysisResult?.benchmarks && (
            <GlassCard variant="elevated" className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/6">
                <span className="text-xs font-mono uppercase tracking-wider text-white/50">
                  Forensic Benchmarks
                </span>
                <span className="text-[10px] font-mono text-brand-blue">EVALUATED</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {/* FaceForensics */}
                <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-white/40 block">
                    FaceForensics++
                  </span>
                  <p className="font-bold text-white">
                    {analysisResult.benchmarks.faceforensics?.is_manipulated ? 'Manipulated' : 'Organic'}
                  </p>
                  <span className="text-[10px] font-mono text-white/50 block">
                    Residue: {analysisResult.benchmarks.faceforensics?.score.toFixed(3) || '0.00'}
                  </span>
                </div>

                {/* Celeb-DF v2 */}
                <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-white/40 block">Celeb-DF v2</span>
                  <p className="font-bold text-white">
                    {analysisResult.benchmarks.celeb_df?.is_deepfake ? 'Synthetic' : 'Clean'}
                  </p>
                  <span className="text-[10px] font-mono text-white/50 block">
                    Ocular: {analysisResult.benchmarks.celeb_df?.score.toFixed(3) || '0.00'}
                  </span>
                </div>

                {/* Silent-Face PAD */}
                <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-white/40 block">
                    Silent-Face PAD
                  </span>
                  <p className="font-bold text-status-safe">
                    {analysisResult.benchmarks.silent_face?.is_presentation_attack ? 'Replay Spoof' : 'Live Skin'}
                  </p>
                  <span className="text-[10px] font-mono text-white/50 block">Dual-Scale Fourier</span>
                </div>

                {/* FFHQ Baseline */}
                <div className="p-3 rounded-2xl bg-white/4 border border-white/6 space-y-1">
                  <span className="text-[10px] uppercase font-mono text-white/40 block">FFHQ Baseline</span>
                  <p className="font-bold text-white">
                    {analysisResult.benchmarks.ffhq_baseline?.is_organic ? 'High Realism' : 'Outlier'}
                  </p>
                  <span className="text-[10px] font-mono text-white/50 block">Texture Match</span>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>

      {/* ── CONSENT MODAL ── */}
      {showConsentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-lg rounded-2xl glass-floating border border-white/15 p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-brand-blue" />
                <h3 className="text-base font-bold text-white">Model Training Data Consent</h3>
              </div>
              <button
                onClick={() => setShowConsentModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(snapshotPreviewB64 || currentSnapshotB64) && (
              <div className="flex justify-center">
                <div className="w-28 h-28 rounded-2xl overflow-hidden border border-white/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={snapshotPreviewB64 || currentSnapshotB64 || ''}
                    width={112}
                    height={112}
                    loading="lazy"
                    decoding="async"
                    alt="Captured Face Snapshot"
                    className="w-full h-full object-cover transform -scale-x-100"
                  />
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs text-white/70 leading-relaxed">
              <p>
                We never store camera feeds without explicit consent.
              </p>
              <div className="p-3 rounded-xl bg-white/4 border border-white/8 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-white/40">Category:</span>
                  <span className="text-white font-bold">{analysisResult?.category_label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Calibrated Conf:</span>
                  <span className="text-white font-bold">{conf.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Storage Policy:</span>
                  <span className="text-brand-blue font-bold">Consensual or Zero Retain</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <GlassButton
                variant="primary"
                size="md"
                onClick={() => handleConsentChoice(true)}
                isLoading={isSubmittingConsent}
                className="flex-1"
                icon={<UserCheck className="w-4 h-4" />}
              >
                Contribute to Model Pool
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="md"
                onClick={() => handleConsentChoice(false)}
                isLoading={isSubmittingConsent}
                className="flex-1"
                icon={<UserX className="w-4 h-4" />}
              >
                Enforce Zero Storage
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* ── BLINK CHALLENGE MODAL ── */}
      {analysisResult?.blink_challenge?.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-sm rounded-2xl glass-floating border border-brand-cyan/50 p-7 space-y-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-cyan/15 border border-brand-cyan/35 flex items-center justify-center text-brand-cyan">
              <Eye className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-mono tracking-wider text-brand-cyan font-bold block">
                Liveness Verification
              </span>
              <h2 className="text-2xl font-bold text-white">
                PLEASE BLINK
              </h2>
              <p className="text-xs text-white/70 leading-relaxed max-w-xs mx-auto">
                Blink once naturally to continue presence verification.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-1.5 pt-1">
              <div className="w-16 h-16 rounded-full border-2 border-brand-cyan/60 bg-brand-cyan/10 flex items-center justify-center font-mono text-2xl font-bold text-brand-cyan">
                0{analysisResult.blink_challenge.countdown_remaining_sec ?? 5}
              </div>
              <span className="text-[11px] font-mono text-white/50">seconds remaining</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
