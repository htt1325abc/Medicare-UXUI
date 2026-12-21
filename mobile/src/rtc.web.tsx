import React from 'react'
export function tools() {
  return {
    RTCPeerConnection,
    RTCSessionDescription,
    RTCIceCandidate,
    media: () => navigator.mediaDevices.getUserMedia({ audio: true, video: true }),
  }
}
export function RenderVideo({ stream, mini }: any) {
  return (
    <video
      autoPlay
      playsInline
      muted={mini}
      ref={(el) => {
        if (el) el.srcObject = stream
      }}
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
    />
  )
}
