import React, { useEffect, useRef } from 'react'
import jsQR from 'jsqr'

// Decode frames locally. No photos or video leave the device.
export function Scanner({ read, failed }: { read: (value: string) => void; failed: () => void }) {
  const player = useRef<HTMLVideoElement>(null)
  const callbacks = useRef({ read, failed })
  callbacks.current = { read, failed }
  useEffect(() => {
    let live = true,
      stream: MediaStream | undefined,
      timer: ReturnType<typeof setTimeout>
    const video = player.current!,
      canvas = document.createElement('canvas')
    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop())
      video.srcObject = null
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (!live) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        if (!live) return
        const context = canvas.getContext('2d', { willReadFrequently: true })!
        function decode() {
          if (!live) return
          try {
            if (video.videoWidth && video.videoHeight) {
              const w = (canvas.width = Math.min(video.videoWidth, 720)),
                h = (canvas.height = Math.round((w * video.videoHeight) / video.videoWidth))
              context.drawImage(video, 0, 0, w, h)
              const result = jsQR(context.getImageData(0, 0, w, h).data, w, h)
              if (result) {
                callbacks.current.read(result.data)
                return
              }
            }
            timer = setTimeout(decode, 220)
          } catch {
            callbacks.current.failed()
          }
        }
        decode()
      } catch {
        if (live) callbacks.current.failed()
      }
    }
    start()
    return () => {
      live = false
      clearTimeout(timer)
      stop()
    }
  }, [])
  return (
    <video
      ref={player}
      muted
      playsInline
      aria-label="Camera quét mã"
      style={{ width: '100%', height: 250, borderRadius: 16, objectFit: 'cover', background: '#0D3344' }}
    />
  )
}
