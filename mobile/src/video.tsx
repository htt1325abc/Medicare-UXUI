import React, { useState, useEffect } from 'react'
import { View } from 'react-native'
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react-native'
import { API, load } from './net'
import { tools, RenderVideo } from './rtc'
import { Page, T, c, IconBtn, row, Btn, Muted, Card, useApp } from './ui'
export function Call() {
  const { back, data, p } = useApp()
  const [join, J] = useState(false),
    [local, L] = useState<any>(),
    [remote, R] = useState<any>(),
    [msg, M] = useState('Đang kết nối…'),
    [muted, A] = useState(false),
    [hidden, H] = useState(false)
  useEffect(() => {
    if (!join) return
    let stopped = false,
      conn: any,
      stream: any,
      ws: WebSocket
    const candidates: any[] = []
    const signal = (signal: any) => {
      if (ws?.readyState === 1) ws.send(JSON.stringify({ to: p.id, signal }))
    }
    const fail = () => M('Không thể kết nối. Kiểm tra quyền camera, micro và mạng nội bộ.')
    async function start() {
      const rtc = tools()
      stream = await rtc.media()
      if (stopped) {
        stream.getTracks().forEach((x: any) => x.stop())
        return
      }
      L(stream)
      conn = new rtc.RTCPeerConnection({ iceServers: [] })
      stream.getTracks().forEach((x: any) => conn.addTrack(x, stream))
      conn.ontrack = (e: any) => {
        if (e.streams[0]) R(e.streams[0])
      }
      conn.onicecandidate = (e: any) => {
        if (e.candidate) signal({ ice: e.candidate })
      }
      conn.onconnectionstatechange = () => {
        if (conn.connectionState === 'failed') fail()
      }
      const token = await load('session')
      if (stopped) return
      ws = new WebSocket(API.replace(/^http/, 'ws') + '/updates')
      ws.onopen = () => {
        ws.send(JSON.stringify({ token }))
        signal({ ready: true })
        M('Đang chờ người kia mở cuộc gọi trong cùng hội thoại…')
      }
      ws.onerror = fail
      ws.onmessage = async ({ data: raw }) => {
        if (raw === 'refresh' || stopped) return
        const { from, signal: m } = JSON.parse(raw)
        if (from !== p.id || !m) return
        try {
          if (m.end) {
            R(null)
            M('Cuộc gọi kết thúc.')
            stream.getTracks().forEach((x: any) => x.stop())
            L(null)
            conn.close()
            return
          }
          if (m.ready) {
            if (data.me.id > p.id) {
              signal({ ready: true })
              return
            }
            await conn.setLocalDescription(await conn.createOffer())
            signal({ sdp: conn.localDescription })
          }
          if (m.sdp) {
            await conn.setRemoteDescription(new rtc.RTCSessionDescription(m.sdp))
            if (m.sdp.type === 'offer') {
              await conn.setLocalDescription(await conn.createAnswer())
              signal({ sdp: conn.localDescription })
            }
            for (const x of candidates.splice(0)) await conn.addIceCandidate(x)
          }
          if (m.ice) {
            const x = new rtc.RTCIceCandidate(m.ice)
            if (conn.remoteDescription) await conn.addIceCandidate(x)
            else candidates.push(x)
          }
        } catch {
          fail()
        }
      }
    }
    start().catch(fail)
    return () => {
      stopped = true
      signal({ end: true })
      ws?.close()
      conn?.close()
      stream?.getTracks().forEach((x: any) => x.stop())
    }
  }, [join])
  return (
    <Page title="Tư vấn video">
      {!join ? (
        <Card>
          <T w={700} s={17}>
            Tham gia cuộc gọi
          </T>
          <Muted>
            Hai bên cần mở cuộc gọi trong cùng hội thoại và cho phép camera, micro. Bản thử hoạt động trên
            mạng nội bộ.
          </Muted>
          <Btn icon={Video} onPress={() => J(true)}>
            Bật camera và tham gia
          </Btn>
        </Card>
      ) : (
        <>
          <View
            style={{
              backgroundColor: c.navy,
              borderRadius: 22,
              overflow: 'hidden',
              height: 410,
              justifyContent: 'center',
            }}
          >
            {remote ? (
              <RenderVideo stream={remote} />
            ) : (
              <T center color="white" style={{ padding: 22 }}>
                {msg}
              </T>
            )}
            {!!local && !hidden && (
              <View
                style={{
                  position: 'absolute',
                  bottom: 12,
                  right: 12,
                  width: 100,
                  height: 140,
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <RenderVideo mini stream={local} />
              </View>
            )}
          </View>
          <View style={[row, { justifyContent: 'center', gap: 20 }]}>
            <IconBtn
              label="Micro"
              icon={muted ? MicOff : Mic}
              onPress={() => {
                local?.getAudioTracks().forEach((x: any) => (x.enabled = muted))
                A(!muted)
              }}
            />
            <IconBtn label="Kết thúc" size={60} icon={PhoneOff} tone="white" bg={c.red} onPress={back} />
            <IconBtn
              label="Camera"
              icon={hidden ? VideoOff : Video}
              onPress={() => {
                local?.getVideoTracks().forEach((x: any) => (x.enabled = hidden))
                H(!hidden)
              }}
            />
          </View>
        </>
      )}
    </Page>
  )
}
