import React from 'react'
import { PermissionsAndroid, Platform } from 'react-native'
export function tools() {
  const rtc = require('react-native-webrtc')
  return {
    ...rtc,
    media: async () => {
      if (Platform.OS === 'android') {
        const v = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ])
        if (Object.values(v).some((r) => r !== 'granted')) throw Error('Permission denied')
      }
      return rtc.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
    },
  }
}
export function RenderVideo({ stream, mini }: any) {
  const { RTCView } = require('react-native-webrtc')
  return (
    <RTCView
      objectFit="cover"
      zOrder={mini ? 1 : 0}
      mirror={!!mini}
      streamURL={stream.toURL()}
      style={{ width: '100%', height: '100%' }}
    />
  )
}
