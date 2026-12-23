import React, { useState, useEffect, useRef } from 'react'
import { View } from 'react-native'
import { toQR } from 'toqr'
import Svg, { Path } from 'react-native-svg'
import { QrCode, ScanLine } from 'lucide-react-native'
import { useApp, Btn, Card, Field, Muted, KV, T, Page, c, byId, Empty } from './ui'
import { Scanner } from './scanner'

function QR({ code }: { code: string }) {
  const bits = toQR('MCQR-' + code),
    side = Math.sqrt(bits.length)
  const path = Array.from(bits, (dark, i) =>
    dark ? 'M' + (i % side) + ' ' + Math.floor(i / side) + 'h1v1h-1z' : '',
  ).join('')
  return (
    <View style={{ alignSelf: 'center', backgroundColor: 'white' }}>
      <Svg width={203} height={203} viewBox={[-4, -4, side + 8, side + 8].join(' ')}>
        <Path d={path} fill="#0D3344" />
      </Svg>
    </View>
  )
}
export function Arrival() {
  const { screen, p, data, run, back } = useApp()
  const [pass, setPass] = useState<{ code: string; until: number }>()
  const [seconds, tick] = useState(0)
  const [scan, camera] = useState(false)
  const [code, input] = useState('')
  const [error, warn] = useState('')
  const [preview, setPreview] = useState<any>()
  const lock = useRef(false)
  const a = byId(data.appointments, p.id)
  useEffect(() => {
    if (!pass) return
    const id = setInterval(() => {
      const n = Math.max(0, Math.ceil((pass.until - Date.now()) / 1000))
      tick(n)
      if (!n) clearInterval(id)
    }, 500)
    return () => clearInterval(id)
  }, [pass])
  if (screen === 'arrival') {
    const ready =
      a?.status === 'confirmed' &&
      !a.affected &&
      a.day === data.day &&
      (!a.queue_state || a.queue_state === 'withdrawn')
    return (
      <Page title="Mã tiếp nhận">
        {!ready ? (
          <Empty action="Về phiếu khám" onPress={back}>
            Lượt đã được xử lý hoặc lịch đã đổi. Kiểm tra lại phiếu khám.
          </Empty>
        ) : (
          <>
            <View style={{ backgroundColor: c.navy, padding: 18, borderRadius: 20, gap: 5 }}>
              <T color="#A5F2D1" w={700}>
                MC-{a.id} · {a.hour}
              </T>
              <T s={21} w={700} color="white">
                {a.patient_name}
              </T>
              <T color="white">BS. {a.doctor_name}</T>
            </View>
            {pass && seconds > 0 ? (
              <Card>
                <QR code={pass.code} />
                <T center s={24} w={700} style={{ letterSpacing: 2 }}>
                  {pass.code.slice(0, 5)} {pass.code.slice(5)}
                </T>
                <T center color={c.blue} w={600}>
                  Còn {Math.floor(seconds / 60)} phút {seconds % 60} giây
                </T>
              </Card>
            ) : (
              <Muted center>
                {pass ? 'Mã đã hết hạn. Hãy tạo mã mới.' : 'Tạo mã tại quầy khi bạn đã đến nơi.'}
              </Muted>
            )}
            <Btn
              icon={QrCode}
              kind={seconds ? 'light' : 'primary'}
              onPress={async () => {
                const start = Date.now()
                const result = await run('issuePass', { id: p.id })
                if (result) {
                  tick(result.seconds)
                  setPass({ code: result.code, until: start + result.seconds * 1000 })
                }
              }}
            >
              {pass ? 'Tạo mã mới' : 'Tạo mã QR'}
            </Btn>
            <Muted>
              Đưa mã QR hoặc đọc 10 chữ số cho nhân viên. Mã dùng một lần trong 5 phút. Tạo mã mới sẽ hủy mã
              cũ.
            </Muted>
          </>
        )}
      </Page>
    )
  }
  async function lookup(raw: string) {
    if (lock.current) return
    camera(false)
    warn('')
    setPreview(undefined)
    const value = raw
      .trim()
      .replace(/^MCQR-/, '')
      .replace(/\s/g, '')
    if (!/^\d{10}$/.test(value)) {
      warn('Mã không hợp lệ. Nhập 10 chữ số trên phiếu.')
      return
    }
    lock.current = true
    input(value)
    try {
      const info = await run('previewPass', { code: value })
      if (info) setPreview(info)
      else warn('Không đối chiếu được mã. Kiểm tra kết nối hoặc yêu cầu mã mới.')
    } finally {
      lock.current = false
    }
  }
  return (
    <Page title="Tiếp nhận bằng QR">
      <Muted>Quét mã hoặc nhập 10 chữ số. Đối chiếu thông tin trước khi cấp số khám.</Muted>
      {scan && (
        <Scanner
          read={lookup}
          failed={() => {
            camera(false)
            warn('Không mở được camera. Hãy nhập mã bên dưới.')
          }}
        />
      )}
      {!preview && (
        <Btn
          kind={scan ? 'light' : 'primary'}
          icon={ScanLine}
          onPress={() => {
            warn('')
            camera(!scan)
          }}
        >
          {scan ? 'Tắt camera' : 'Mở camera'}
        </Btn>
      )}
      {!preview ? (
        <Card>
          <Field
            label="Mã tiếp nhận"
            value={code}
            keyboardType="number-pad"
            maxLength={11}
            onChange={(v: string) => {
              warn('')
              input(v)
            }}
            error={error}
            placeholder="00000 00000"
          />
          <Btn kind="light" onPress={() => lookup(code)}>
            Đối chiếu mã
          </Btn>
        </Card>
      ) : (
        <Card>
          <T s={20} w={700}>
            {preview.patient}
          </T>
          <KV k="Mã lịch" v={'MC-' + preview.id} />
          <KV k="Giờ khám" v={preview.hour} />
          <KV k="Bác sĩ" v={preview.doctor} />
          <Btn
            onPress={async () => {
              const res = await run('acceptPass', { code, id: preview.id }, 'Đã cấp số khám')
              if (res) back()
              else {
                setPreview(undefined)
                warn('Không thể tiếp nhận. Kiểm tra hàng chờ trước khi thử lại.')
              }
            }}
          >
            Xác nhận cấp số
          </Btn>
          <Btn
            kind="light"
            onPress={() => {
              setPreview(undefined)
              input('')
            }}
          >
            Dùng mã khác
          </Btn>
        </Card>
      )}
    </Page>
  )
}
