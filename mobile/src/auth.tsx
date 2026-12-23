import React, { useState, useEffect, useRef } from 'react'
import { View, Platform, useWindowDimensions, KeyboardAvoidingView, ScrollView, Keyboard } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  KeyRound,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react-native'
import { SitePicker } from './sites'
import { ClinicScene } from './clinic-scene'
import { request, save, load } from './net'
import {
  Brand,
  Btn,
  Field,
  T,
  Muted,
  Hit,
  IconBtn,
  c,
  flex,
  row,
  useApp,
  Row,
  useValidation,
  useScreenValue,
} from './ui'

const mail = /^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i
const phonePattern = /^\+?\d{9,15}$/
const digits = (s: string) => s.replace(/[ ().-]/g, '')
const initial = { name: 'Cơ sở chính', code: 'DN', id: 1 }
const rememberKey = 'last-account'
// Opt-in autofill stores only a login identifier and clinic code, never a password.
async function remember(email: string, site: Row, on: boolean) {
  const value = on ? JSON.stringify({ email, code: site.code }) : ''
  if (Platform.OS === 'web') {
    if (value) localStorage.setItem(rememberKey, value)
    else localStorage.removeItem(rememberKey)
  } else await save(rememberKey, value)
}
async function readSaved() {
  const raw = Platform.OS === 'web' ? localStorage.getItem(rememberKey) : await load(rememberKey)
  return raw ? JSON.parse(raw) : null
}

function Banner({ wide, short }: { wide: boolean; short: boolean }) {
  const { top } = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const sceneHeight = Math.ceil((Math.min(width, 540) * 212) / 480)
  if (short && !wide)
    return (
      <LinearGradient
        colors={['#EFFBF6', '#CEF3E9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          row,
          { justifyContent: 'space-between', paddingTop: top + 18, paddingHorizontal: 22, paddingBottom: 16 },
        ]}
      >
        <Brand />
        {fontScale < 1.35 && (
          <Svg width={width < 365 ? 82 : 122} height={40} viewBox="0 0 120 40" accessible={false}>
            <Path
              d="M2 21H23L30 10L40 34L50 4L58 21H79C94 9 80 2 79 14C75 3 63 12 79 21H117"
              fill="none"
              stroke="#32A692"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        )}
      </LinearGradient>
    )
  return (
    <LinearGradient
      colors={['#EFFBF6', '#C3EFE6', '#98DED8']}
      style={
        wide
          ? { flex: 1, justifyContent: 'space-between' }
          : { height: sceneHeight + top + 35 + Math.max(0, fontScale - 1) * 35 }
      }
    >
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }} pointerEvents="none">
        <ClinicScene height={wide ? 250 : sceneHeight} />
      </View>
      <View style={{ paddingTop: wide ? 48 : top + 21, paddingHorizontal: wide ? 42 : 22, gap: 40 }}>
        <Brand />
        {wide && (
          <View style={{ gap: 16, paddingBottom: 246 }}>
            <T w={800} s={35} color={c.navy}>
              Chăm sóc sức khỏe{'\n'}cho cả gia đình
            </T>
            <T s={16} color="#2D5F65">
              Đặt lịch, xem kết quả và theo dõi lịch tái khám tại cùng một nơi.
            </T>
          </View>
        )}
      </View>
    </LinearGradient>
  )
}

export function Auth({ enter }: { enter: (token: string) => Promise<void> }) {
  const { screen: s, go, tab, p, memory, back, toast } = useApp()
  const login = s === 'login',
    reg = s === 'register',
    reset = s === 'forgot'
  const { width, height } = useWindowDimensions()
  const wide = width >= 900 && Platform.OS === 'web'
  const { bottom } = useSafeAreaInsets()
  const [site, select] = useScreenValue<Row>('selectedSite', p.site || initial)
  const [email, E] = useScreenValue<string>('identifier', p.email || '')
  const [remembered, R] = useScreenValue<boolean>('remember', false)
  const [pass, P] = useState(''),
    [again, A] = useState(''),
    [name, N] = useState(''),
    [phone, F] = useState(''),
    [key, K] = useState('')
  const [error, warn] = useState(''),
    [pending, busy] = useState(false)
  const alive = useRef(true),
    locked = useRef(false)
  const identity = email.trim()
  const { valid, field } = useValidation({
    name: reg && !name.trim() && 'Nhập họ và tên của bạn.',
    email:
      !mail.test(identity) &&
      !(login && phonePattern.test(digits(identity))) &&
      (login ? 'Nhập đúng email hoặc số điện thoại.' : 'Nhập email hợp lệ, ví dụ ban@example.com.'),
    phone:
      reg && !!phone.trim() && !phonePattern.test(digits(phone)) && 'Số điện thoại cần từ 9 đến 15 chữ số.',
    key: reset && !/^[a-f0-9]{32}$/i.test(key.replace(/[\s-]/g, '')) && 'Nhập đủ 32 ký tự trên mã đã lưu.',
    pass: !pass.trim()
      ? 'Nhập mật khẩu.'
      : !login &&
        (pass.trim().length < 8
          ? 'Mật khẩu cần ít nhất 8 ký tự.'
          : pass.trim() !== pass && 'Bỏ khoảng trắng ở đầu và cuối mật khẩu.'),
    again: !login && pass !== again && 'Hai mật khẩu chưa khớp.',
  })
  useEffect(() => {
    alive.current = true
    let active = true
    if (login && !memory.initialized) {
      memory.initialized = true
      const saved = readSaved().catch(() => null)
      const directory = request('siteDirectory').catch(() => null)
      saved.then((item) => {
        if (!active || !item || p.email || memory.touched || typeof item.email !== 'string') return
        E(item.email)
        R(true)
        if (item.code && item.code !== 'DN') select({ code: item.code, name: 'Cơ sở đã lưu' })
      })
      Promise.all([directory, saved]).then(([d, item]) => {
        if (!active || memory.chose) return
        const current = d?.sites.find((x: Row) => x.code === (p.site?.code || item?.code || 'DN'))
        if (current) select(current)
      })
    }
    return () => {
      active = false
      alive.current = false
    }
  }, [])
  async function submit() {
    if (locked.current) return
    warn('')
    if (!valid()) return
    locked.current = true
    busy(true)
    Keyboard.dismiss()
    try {
      const params = { email: identity, password: pass, site: site.code }
      const r = await request(
        reg ? 'register' : reset ? 'reset' : 'login',
        reg ? { ...params, name: name.trim(), phone } : reset ? { ...params, recovery: key } : params,
      )
      if (!alive.current) {
        if (r.token) request('logout', {}, r.token).catch(() => {})
        return
      }
      if (reset) {
        tab('login', { email: identity, site, changed: true })
        return
      }
      if (login) await remember(identity, site, remembered).catch(() => {})
      await enter(r.token)
      if (reg) toast('Đã tạo tài khoản bệnh nhân.')
    } catch (e: any) {
      if (alive.current) warn(e.message)
    } finally {
      locked.current = false
      if (alive.current) busy(false)
    }
  }
  const short = !login || height < 740
  const space = short ? 12 : 18
  const link = (label: string, action: () => void) => (
    <Hit disabled={pending} onPress={action} style={{ minHeight: 44, justifyContent: 'center' }}>
      <T color={c.blue} s={14} w={700}>
        {label}
      </T>
    </Hit>
  )
  return (
    <KeyboardAvoidingView
      style={[flex, { backgroundColor: wide ? '#E5F2F1' : 'white' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: wide ? 'center' : 'flex-start',
          padding: wide ? 24 : 0,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: wide ? 990 : 540,
            backgroundColor: 'white',
            overflow: 'hidden',
            borderRadius: wide ? 32 : 0,
            flexDirection: wide ? 'row' : 'column',
            minHeight: wide ? 650 : undefined,
          }}
        >
          <Banner wide={wide} short={!login} />
          <View
            style={{
              width: wide ? 488 : '100%',
              justifyContent: 'center',
              paddingHorizontal: wide ? 42 : width < 365 ? 20 : 25,
              paddingTop: wide ? 32 : short ? 16 : 26,
              paddingBottom: (wide ? 30 : 12) + bottom,
              gap: space,
            }}
          >
            <View>
              <View style={row}>
                {!login && (
                  <IconBtn icon={ChevronLeft} label="Quay lại" onPress={back} disabled={pending} size={40} />
                )}
                <T accessibilityRole="header" style={flex} w={800} s={wide ? 29 : login ? 27 : 24}>
                  {login ? 'Chào mừng trở lại' : reg ? 'Tạo tài khoản' : 'Đặt lại mật khẩu'}
                </T>
              </View>
              {reg && <Muted style={{ marginTop: 10 }}>Đăng ký bệnh nhân tại cơ sở bạn muốn đến khám.</Muted>}
              {reset && (
                <Muted style={{ marginTop: 10 }}>
                  Nhập email và mã bạn đã lưu trong mục Mã khôi phục của tài khoản.
                </Muted>
              )}
              <SitePicker
                site={site}
                choose={(x) => {
                  memory.chose = true
                  select(x)
                  warn('')
                }}
              />
            </View>
            {p.changed && (
              <View style={[row, { padding: 12, backgroundColor: c.light, borderRadius: 12 }]}>
                <CircleCheck color={c.blue} size={20} />
                <T style={flex} s={14}>
                  Đã đổi mật khẩu. Hãy đăng nhập lại.
                </T>
              </View>
            )}
            {reg && (
              <Field
                {...field('name')}
                icon={UserRound}
                label="Họ và tên"
                autoComplete="name"
                autoCapitalize="words"
                placeholder="Nguyễn Minh An"
                value={name}
                onChange={N}
                maxLength={80}
              />
            )}
            <Field
              {...field('email')}
              icon={login ? UserRound : Mail}
              label={login ? 'Số điện thoại hoặc email' : 'Email'}
              value={email}
              onChange={(v: string) => {
                memory.touched = true
                E(v)
                warn('')
              }}
              autoComplete={login ? 'username' : 'email'}
              keyboardType={login ? 'default' : 'email-address'}
              maxLength={240}
              placeholder={login ? 'Nhập tài khoản' : 'ban@example.com'}
            />
            {reg && (
              <Field
                {...field('phone')}
                icon={Phone}
                label="Số điện thoại (tùy chọn)"
                keyboardType="phone-pad"
                autoComplete="tel"
                maxLength={20}
                value={phone}
                onChange={F}
                placeholder="Có thể dùng để đăng nhập"
              />
            )}
            {reset && (
              <Field
                {...field('key')}
                label="Mã khôi phục"
                icon={KeyRound}
                autoComplete="off"
                value={key}
                onChange={K}
                maxLength={48}
                placeholder="Dán mã 32 ký tự"
                secret
              />
            )}
            <View style={{ gap: 6 }}>
              <Field
                {...field('pass')}
                label={reset ? 'Mật khẩu mới' : 'Mật khẩu'}
                icon={LockKeyhole}
                secret
                value={pass}
                onChange={(v: string) => {
                  P(v)
                  warn('')
                }}
                autoComplete={login ? 'current-password' : 'new-password'}
                placeholder={login ? 'Nhập mật khẩu' : 'Ít nhất 8 ký tự'}
                maxLength={240}
                returnKeyType={login ? 'go' : undefined}
                onSubmitEditing={login ? submit : undefined}
              />
              {login && (
                <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }]}>
                  <Hit
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: remembered }}
                    disabled={pending}
                    onPress={() => {
                      memory.touched = true
                      R(!remembered)
                      if (remembered) remember('', site, false).catch(() => {})
                    }}
                    style={[row, { minHeight: 44, gap: 7 }]}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 6,
                        backgroundColor: remembered ? c.blue : 'white',
                        borderColor: remembered ? c.blue : '#96AEAE',
                        borderWidth: 1.5,
                      }}
                    >
                      {remembered && <Check color="white" size={15} strokeWidth={3} />}
                    </View>
                    <T s={13} w={500}>
                      Nhớ tài khoản
                    </T>
                  </Hit>
                  {link('Quên mật khẩu?', () =>
                    go('forgot', { email: identity.includes('@') ? identity : '', site }),
                  )}
                </View>
              )}
            </View>
            {!login && (
              <Field
                {...field('again')}
                icon={LockKeyhole}
                secret
                autoComplete="new-password"
                label="Nhập lại mật khẩu"
                value={again}
                onChange={A}
                maxLength={240}
                placeholder="Nhập lại để xác nhận"
                returnKeyType="go"
                onSubmitEditing={submit}
              />
            )}
            {!!error && (
              <View style={[row, { padding: 12, borderRadius: 12, backgroundColor: '#FFF1F1' }]}>
                <CircleAlert size={19} color={c.red} />
                <T accessibilityRole="alert" style={flex} s={14} color={c.red}>
                  {error}
                </T>
              </View>
            )}
            <Btn
              disabled={pending}
              onPress={submit}
              icon={pending ? undefined : ArrowRight}
              style={{ flexDirection: 'row-reverse', minHeight: 56 }}
            >
              {pending ? 'Đang xử lý…' : login ? 'Đăng nhập' : reg ? 'Đăng ký' : 'Lưu mật khẩu mới'}
            </Btn>
            {reset && (
              <Muted>Chưa tạo mã hoặc đã mất mã? Liên hệ cơ sở đã đăng ký để được hỗ trợ xác minh.</Muted>
            )}
            <View style={[row, { justifyContent: 'center', gap: 6, flexWrap: 'wrap' }]}>
              {!reset && <Muted s={14}>{login ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}</Muted>}
              {login
                ? link('Đăng ký', () =>
                    go('register', { site, email: identity.includes('@') ? identity : '' }),
                  )
                : link(reset ? 'Về đăng nhập' : 'Đăng nhập', back)}
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
