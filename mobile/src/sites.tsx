import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Building2, Check, ChevronDown, Plus, ShieldCheck } from 'lucide-react-native'
import {
  Btn,
  Card,
  Field,
  Hit,
  Menu,
  Muted,
  Page,
  Pill,
  Row,
  T,
  c,
  flex,
  row,
  useApp,
  useValidation,
} from './ui'

export function SitePicker({
  site,
  choose,
  invite,
}: {
  site: Row
  choose: (s: Row) => void
  invite: string
}) {
  const { run } = useApp()
  const [options, setOptions] = useState<Row[]>()
  return (
    <View style={{ gap: 10 }}>
      <Hit
        style={[row, { borderRadius: 16, padding: 14, backgroundColor: c.light }]}
        accessibilityState={{ expanded: !!options }}
        onPress={async () => {
          if (options) {
            setOptions(undefined)
            return
          }
          const r = await run('siteDirectory', { invite: invite.trim() })
          if (r) setOptions(r.sites)
        }}
      >
        <Building2 size={22} color={c.blue} />
        <View style={flex}>
          <T s={12} w={600} color={c.blue}>
            Chọn cơ sở
          </T>
          <T w={600}>
            {site.name} · {site.code}
          </T>
        </View>
        <ChevronDown color={c.blue} size={18} />
      </Hit>
      {options?.map((x) => (
        <Hit
          key={x.id}
          style={[row, { minHeight: 56, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 }]}
          onPress={() => {
            choose(x)
            setOptions(undefined)
          }}
        >
          <View style={flex}>
            <T w={600}>{x.name}</T>
            <Muted>
              {x.code} · {x.address}
            </Muted>
          </View>
          {x.code === site.code && <Check color={c.teal} size={18} />}
        </Hit>
      ))}
    </View>
  )
}

export function Facilities() {
  const { data, go, run, screen, p, back, memory } = useApp()
  const sites = data.sites
  const [current] = useState<Row | undefined>(() => sites.find((x) => x.id === p.id))
  const [name, N] = useState<string>(current?.name || ''),
    [address, A] = useState<string>(current?.address || ''),
    [code, C] = useState<string>(current?.code || ''),
    [email, E] = useState(''),
    [password, P] = useState(''),
    [manager, M] = useState('')
  const [confirm, V] = useState(false)
  const { valid, field } = useValidation({
    code:
      !current &&
      !/^[A-Z][A-Z0-9]{1,11}$/.test(code.trim().toUpperCase()) &&
      'Dùng 2–12 chữ và số, bắt đầu bằng chữ.',
    name: !name.trim() && 'Nhập tên cơ sở.',
    address: !address.trim() && 'Nhập địa chỉ.',
    manager: !current && !manager.trim() && 'Nhập tên người phụ trách.',
    email: !current && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && 'Email chưa hợp lệ.',
    password: !current && password.trim().length < 8 && 'Mật khẩu cần ít nhất 8 ký tự.',
  })
  const dirty =
    name !== (current?.name || '') ||
    address !== (current?.address || '') ||
    code !== (current?.code || '') ||
    !!(email || manager || password)
  useEffect(() => {
    memory.dirty = dirty
    return () => {
      memory.dirty = false
    }
  }, [dirty, memory])
  if (screen === 'sites')
    return (
      <Page
        title="Quản lý cơ sở"
        footer={
          <Btn icon={Plus} onPress={() => go('siteForm')}>
            Thêm cơ sở
          </Btn>
        }
      >
        <View style={{ gap: 6, backgroundColor: c.navy, padding: 18, borderRadius: 19 }}>
          <T s={13} color="#A5F2D1" w={700}>
            MẠNG LƯỚI MEDICARE+
          </T>
          <T w={700} s={22} color="white">
            {sites.filter((x) => x.active).length} / {sites.length} cơ sở hoạt động
          </T>
          <T color="white" s={13}>
            Mỗi cơ sở có tài khoản, lịch khám và sổ quầy riêng.
          </T>
        </View>
        {sites.map((x) => (
          <Card key={x.id}>
            <View style={row}>
              <T w={700} style={flex}>
                {x.code}
                {x.id === 1 ? ' · Trung tâm' : ''}
              </T>
              <Pill color={x.active ? c.blue : c.orange} bg={x.active ? c.light : '#FFF2D5'}>
                {x.active ? 'Đang hoạt động' : 'Tạm ngừng'}
              </Pill>
            </View>
            <Menu
              title={x.name}
              sub={x.address}
              icon={Building2}
              onPress={() => go('siteForm', { id: x.id })}
            />
          </Card>
        ))}
      </Page>
    )
  const stale = current && current.version !== sites.find((x) => x.id === p.id)?.version
  const toggle = current?.active ? 'Tạm ngừng cơ sở' : 'Mở lại cơ sở'
  async function save() {
    if (!valid()) return
    const r = await run(
      current ? 'editSite' : 'createSite',
      { id: current?.id, version: current?.version, name, address, code, email, password, manager },
      current ? 'Đã lưu cơ sở' : 'Đã tạo cơ sở và quản trị viên',
    )
    if (r) {
      memory.dirty = false
      back()
    }
  }
  return (
    <Page
      title={current ? 'Cơ sở ' + current.code : 'Thêm cơ sở'}
      footer={
        !confirm && (
          <Btn disabled={stale || !dirty} onPress={save}>
            {current ? 'Lưu cơ sở' : 'Tạo cơ sở và tài khoản'}
          </Btn>
        )
      }
    >
      {stale && <T color={c.red}>Dữ liệu đã thay đổi. Quay lại danh sách và mở lại cơ sở.</T>}
      <Card>
        <Field
          {...field('code')}
          label="Mã cơ sở"
          required
          editable={!current}
          value={code}
          maxLength={12}
          onChange={C}
          placeholder="Ví dụ AH"
        />
        <Field {...field('name')} label="Tên cơ sở" required value={name} maxLength={90} onChange={N} />
        <Field
          {...field('address')}
          label="Địa chỉ"
          required
          multi
          compact
          value={address}
          maxLength={180}
          onChange={A}
        />
      </Card>
      {!current ? (
        <Card>
          <View style={row}>
            <ShieldCheck color={c.blue} size={22} />
            <T w={700} style={flex}>
              Quản trị viên cơ sở
            </T>
          </View>
          <Muted>
            Cơ sở mới chỉ nhận danh mục chuyên khoa đang hoạt động. Đăng nhập đúng cơ sở để thêm bác sĩ và mở
            lịch.
          </Muted>
          <Field
            {...field('manager')}
            label="Tên quản trị viên"
            required
            value={manager}
            onChange={M}
            maxLength={80}
          />
          <Field
            {...field('email')}
            label="Email cơ sở"
            required
            value={email}
            onChange={E}
            keyboardType="email-address"
            maxLength={200}
          />
          <Field
            {...field('password')}
            label="Mật khẩu ban đầu"
            secret
            required
            value={password}
            maxLength={240}
            onChange={P}
          />
        </Card>
      ) : (
        current.id !== 1 && (
          <Card>
            <T w={700}>{toggle}</T>
            <Muted>
              {current.active
                ? 'Các phiên tại cơ sở này sẽ kết thúc. Dữ liệu và lịch hẹn vẫn được giữ lại.'
                : 'Nhân viên và bệnh nhân có thể đăng nhập trở lại bằng tài khoản tại cơ sở.'}
            </Muted>
            {dirty && <T color={c.orange}>Lưu thay đổi trước khi chuyển trạng thái.</T>}
            {confirm ? (
              <>
                <Btn
                  kind={current.active ? 'danger' : 'primary'}
                  disabled={dirty || stale}
                  onPress={async () => {
                    if (
                      await run(
                        'toggleSite',
                        { id: current.id, version: current.version },
                        'Đã cập nhật trạng thái',
                      )
                    )
                      back()
                  }}
                >
                  {current.active ? 'Xác nhận tạm ngừng' : 'Xác nhận mở lại'}
                </Btn>
                <Btn kind="light" onPress={() => V(false)}>
                  Hủy
                </Btn>
              </>
            ) : (
              <Btn kind="light" disabled={dirty || stale} onPress={() => V(true)}>
                Đổi trạng thái
              </Btn>
            )}
          </Card>
        )
      )}
    </Page>
  )
}
