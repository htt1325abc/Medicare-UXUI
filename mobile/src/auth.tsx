import React, { useState } from 'react'
import { SitePicker } from './sites'
import { initialInvite } from './invitation'
import { View, Image, Platform } from 'react-native'
import {
  Mail,
  LockKeyhole,
  ArrowRight,
  CalendarHeart,
  HeartPulse,
  ShieldCheck,
  CircleCheck,
  Stethoscope,
  UserRound,
  Shield,
  Users,
} from 'lucide-react-native'
import {
  T,
  Muted,
  Btn,
  Field,
  Page,
  Hit,
  Hero,
  Card,
  Link,
  Brand,
  IconBtn,
  photos,
  row,
  c,
  flex,
  useApp,
  useScreenValue,
  Row,
  useValidation,
} from './ui'
const team = process.env.EXPO_PUBLIC_TEAM_DEMO === '1'
export function Auth({ enter }: any) {
  const { screen: s, go, back, p, run, toast } = useApp()
  const [site, chooseSite] = useScreenValue<Row>(
    'selectedSite',
    p.site || { id: 1, code: 'DN', name: 'Cơ sở chính' },
  )
  const [showDemo, toggleDemo] = useScreenValue('showDemo', team)
  const [invite, setInvite] = useScreenValue('invite', p.invite || initialInvite)
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(location.origin + '/#invite=' + encodeURIComponent(invite.trim()))
      toast('Đã sao chép link mời. Chỉ chia sẻ trong nhóm.')
    } catch {
      toast('Trình duyệt chưa cho phép sao chép. Hãy kiểm tra quyền clipboard.')
    }
  }
  const [email, E] = useState(p.email || ''),
    [pass, P] = useState(''),
    [name, N] = useState(''),
    [phone, F] = useState(''),
    [code, C] = useState(''),
    [again, A] = useState('')
  const signup = s === 'register'
  const { field, valid } = useValidation({
    name: signup && !name.trim() && 'Nhập họ và tên của bạn.',
    invite: team && !invite.trim() && 'Nhập mã mời hoặc mở liên kết của nhóm.',
    email:
      (signup
        ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        : s === 'login' && !showDemo && !email.trim()) && 'Kiểm tra lại tài khoản đăng nhập.',
    pass:
      (s === 'login' ? !showDemo && !pass.trim() : pass.trim().length < 8) &&
      (s === 'login' ? 'Nhập mật khẩu.' : 'Mật khẩu cần ít nhất 8 ký tự.'),
    again: s !== 'login' && pass !== again && 'Mật khẩu không khớp.',
  })
  const inviteField = team && (
    <Field
      {...field('invite')}
      label="Mã mời nhóm"
      icon={ShieldCheck}
      value={invite}
      onChange={setInvite}
      secret
      placeholder="Nhập mã riêng của nhóm"
    />
  )
  async function tryRole(role: string) {
    if (!team) return login(role + '@medicare.test', 'Medicare2026!', 'DN')
    if (!valid()) return
    const res = await run('teamLogin', { role, invite: invite.trim() })
    if (res) enter(res.token)
  }
  if (['start', 'intro1', 'intro2', 'intro3'].includes(s)) {
    const index = ['start', 'intro1', 'intro2', 'intro3'].indexOf(s)
    const steps = [
      ['Sức khỏe hôm nay,\ncuộc sống ngày mai', 'MediCare+ đồng hành cùng bạn và gia đình.'],
      ['Đặt lịch khám\ndễ dàng', 'Chọn bác sĩ, ngày và giờ khám phù hợp.'],
      ['Đa dạng\nchuyên khoa', 'Tìm bác sĩ theo chuyên khoa và lịch trống.'],
      ['Hồ sơ sức khỏe\ntrong tầm tay', 'Xem kết quả, đơn thuốc và lịch tái khám ở cùng một nơi.'],
    ]
    return (
      <Page
        plain
        hero={
          <Hero style={{ paddingBottom: 0 }}>
            <View style={[row, { justifyContent: 'space-between' }]}>
              <Brand light />
              <Link color="white" onPress={() => go('login')}>
                Đăng nhập
              </Link>
            </View>
            <Image
              source={photos[[2, 4, 6, 0][index]]}
              resizeMode="cover"
              style={{
                width: '100%',
                height: 280,
                borderTopLeftRadius: 100,
                borderTopRightRadius: 24,
                marginTop: 20,
              }}
            />
          </Hero>
        }
        footer={
          <Btn icon={ArrowRight} onPress={() => go(['intro1', 'intro2', 'intro3', 'login'][index])}>
            {index === 3 ? 'Đăng nhập' : 'Tiếp tục'}
          </Btn>
        }
      >
        <View style={{ gap: 14, padding: 26, flex: 1, justifyContent: 'center' }}>
          <View style={row}>
            {steps.map((_, i) => (
              <View
                key={i}
                style={{
                  height: 6,
                  borderRadius: 6,
                  width: i === index ? 26 : 7,
                  backgroundColor: i === index ? c.blue : '#CCDFEB',
                }}
              />
            ))}
          </View>
          <T s={29} w={800}>
            {steps[index][0]}
          </T>
          <Muted s={15}>{steps[index][1]}</Muted>
          <Link onPress={() => go('login')}>Bỏ qua giới thiệu</Link>
        </View>
      </Page>
    )
  }
  async function login(user = email, password = pass, selected = site.code) {
    const res = await run('login', { email: user, password, site: selected, invite: invite.trim() })
    if (res) enter(res.token)
  }
  if (s === 'login')
    return (
      <Page
        hero={
          <Hero>
            <Brand light />
            <View>
              <T w={800} color="white" s={27}>
                Chào mừng trở lại
              </T>
              <T color="#CDEAF4">Đăng nhập để tiếp tục chăm sóc sức khỏe.</T>
            </View>
          </Hero>
        }
      >
        {team && (
          <Card>
            <View style={[row, { backgroundColor: c.bg, borderRadius: 16, padding: 4, gap: 3 }]}>
              {['Bệnh nhân mẫu', 'Tài khoản riêng'].map((title, i) => {
                const on = showDemo === (i === 0)
                return (
                  <Hit
                    key={title}
                    onPress={() => toggleDemo(i === 0)}
                    accessibilityState={{ selected: on }}
                    style={[
                      flex,
                      {
                        minHeight: 46,
                        justifyContent: 'center',
                        borderRadius: 13,
                        backgroundColor: on ? c.navy : 'transparent',
                      },
                    ]}
                  >
                    <T w={600} center s={14} color={on ? 'white' : c.muted}>
                      {title}
                    </T>
                  </Hit>
                )
              })}
            </View>
            <Muted>
              {showDemo
                ? 'Dùng chung hồ sơ mẫu của nhóm. Chỉ nhập dữ liệu giả lập.'
                : 'Bác sĩ, quản trị và bệnh nhân đã đăng ký dùng tài khoản riêng cùng mã mời nhóm.'}
            </Muted>
            {inviteField}
            {showDemo && (
              <Btn icon={UserRound} onPress={() => tryRole('patient')}>
                Trải nghiệm bệnh nhân
              </Btn>
            )}
            {Platform.OS === 'web' && invite.trim().length >= 20 && (
              <>
                <Link onPress={copyInvite}>Sao chép link mời nhóm</Link>
              </>
            )}
          </Card>
        )}
        {(!team || !showDemo) && (
          <>
            <Card>
              <SitePicker site={site} choose={chooseSite} invite={invite} />
              <Field
                {...field('email')}
                label="Số điện thoại hoặc email"
                icon={Mail}
                value={email}
                onChange={E}
                keyboardType="email-address"
                placeholder="Nhập tài khoản"
              />
              <Field
                {...field('pass')}
                label="Mật khẩu"
                icon={LockKeyhole}
                value={pass}
                onChange={P}
                secret
                placeholder="Nhập mật khẩu"
              />
              {!team && (
                <View style={{ alignSelf: 'flex-end' }}>
                  <Link onPress={() => go('forgot', { email, site })}>Quên mật khẩu?</Link>
                </View>
              )}
              <Btn onPress={() => valid() && login()}>Đăng nhập</Btn>
            </Card>
            <View style={[row, { justifyContent: 'center' }]}>
              <Muted>Chưa có tài khoản?</Muted>
              <Link onPress={() => go('register', { invite, site })}>Đăng ký</Link>
            </View>
          </>
        )}
        {!team && (
          <Btn kind="light" onPress={() => toggleDemo(!showDemo)}>
            {showDemo ? 'Ẩn tài khoản thử' : 'Dùng thử theo vai trò'}
          </Btn>
        )}
        {!team && showDemo && (
          <>
            <Muted center>Tài khoản trải nghiệm · Dữ liệu giả lập</Muted>
            <View style={[row, { gap: 8 }]}>
              {[
                ['Bệnh nhân', 'patient', UserRound],
                ['Bác sĩ', 'doctor', Stethoscope],
                ['Quản trị', 'admin', Shield],
              ].map(([label, key, I]: any) => (
                <Hit
                  key={key}
                  onPress={() => tryRole(key)}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    paddingVertical: 15,
                    gap: 9,
                    backgroundColor: 'white',
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: c.line,
                  }}
                >
                  <I size={24} color={c.blue} />
                  <T s={13} color={c.blue} w={700}>
                    {label}
                  </T>
                </Hit>
              ))}
            </View>
          </>
        )}
      </Page>
    )
  if (s === 'welcome')
    return (
      <Page>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 24 }}>
          <CircleCheck size={84} color={c.teal} />
          <T w={800} s={25}>
            Đăng ký thành công!
          </T>
          <Btn onPress={() => enter(p.token)}>Khám phá MediCare+</Btn>
        </View>
      </Page>
    )
  async function otp() {
    const res = await run('otp', { email, site: site.code })
    if (res) go('otp', { email, site, code: res.code }, s === 'otp')
  }
  const reg = s === 'register'
  return (
    <Page
      title={
        (
          {
            register: 'Tạo tài khoản',
            forgot: 'Quên mật khẩu',
            otp: 'Xác thực tài khoản',
            reset: 'Đặt lại mật khẩu',
          } as any
        )[s]
      }
    >
      <Card>
        <Brand />
        <T w={700} s={20}>
          {reg
            ? 'Bắt đầu hành trình chăm sóc'
            : s === 'otp'
              ? 'Nhập mã xác thực'
              : s === 'reset'
                ? 'Tạo mật khẩu mới'
                : 'Khôi phục tài khoản'}
        </T>
        {reg && (
          <>
            <Field {...field('name')} label="Họ và tên" value={name} onChange={N} />
            <Field label="Số điện thoại" value={phone} onChange={F} keyboardType="phone-pad" />
          </>
        )}
        {(reg || s === 'forgot') && (
          <Field
            {...field('email')}
            label={reg ? 'Email' : 'Email hoặc số điện thoại'}
            value={email}
            onChange={E}
            keyboardType="email-address"
          />
        )}
        {reg && inviteField}
        {reg && <SitePicker site={site} choose={chooseSite} invite={invite} />}
        {(s === 'reset' || reg) && (
          <>
            <Field
              {...field('pass')}
              label="Mật khẩu"
              value={pass}
              onChange={P}
              placeholder="Từ 8 ký tự"
              secret
            />
            <Field {...field('again')} label="Nhập lại mật khẩu" value={again} onChange={A} secret />
          </>
        )}
        {s === 'otp' && (
          <>
            <Muted>
              Mã thử nghiệm cho {email} là {p.code}. Mã hết hạn sau 5 phút.
            </Muted>
            <Field label="Mã 6 chữ số" value={code} onChange={C} keyboardType="number-pad" />
            <Link onPress={otp}>Gửi lại mã</Link>
          </>
        )}
        <Btn
          onPress={async () => {
            if (s === 'forgot') return otp()
            if (s === 'otp')
              return code === p.code ? go('reset', { email, code, site }) : toast('Mã không chính xác.')
            if (!valid()) return
            if (reg) {
              const r = await run('register', {
                site: site.code,
                email,
                password: pass,
                name,
                phone,
                invite: invite.trim(),
              })
              if (r) go('welcome', r)
            } else if (
              await run(
                'reset',
                { site: site.code, email, password: pass, code: p.code },
                'Đã đặt lại mật khẩu',
              )
            )
              go('login', { email, site })
          }}
        >
          {reg ? 'Đăng ký' : s === 'forgot' ? 'Gửi mã xác thực' : s === 'otp' ? 'Xác thực' : 'Lưu mật khẩu'}
        </Btn>
      </Card>
    </Page>
  )
}
