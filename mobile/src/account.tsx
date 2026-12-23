import appConfig from '../app.json'
import React, { useState } from 'react'
import { View, Switch } from 'react-native'
import {
  Building2,
  UserRound,
  LockKeyhole,
  Settings,
  ShieldCheck,
  Users,
  LogOut,
  Headphones,
  Star,
  Bell,
  CalendarClock,
  BadgeInfo,
  Wallet,
  ChartColumn,
  Stethoscope,
  Tags,
  MessageCircle,
  Table2,
  HeartPulse,
  Languages,
  Smile,
  ChevronRight,
  Database,
} from 'lucide-react-native'
import {
  useApp,
  c,
  row,
  flex,
  Muted,
  Hit,
  T,
  Page,
  Hero,
  Avatar,
  Card,
  Btn,
  Section,
  Menu,
  Link,
  Field,
  KV,
  Brand,
  Pill,
  byId,
} from './ui'
export function Account() {
  const { data: d, screen: s, go, tab, back, logout, run, toast } = useApp()
  const u = d.me,
    admin = u.role === 'admin',
    doctor = u.role === 'doctor',
    patient = u.role === 'patient',
    superuser = u.info.level === 'Super admin',
    manager = admin && u.info.level !== 'Lễ tân'
  const [name, N] = useState(u.name),
    [phone, P] = useState(u.phone),
    [dob, D] = useState(u.info.dob || ''),
    [history, H] = useState(u.info.history || ''),
    [allergy, A] = useState(u.info.allergy || '')
  const [pass, W] = useState(''),
    [again, B] = useState(''),
    [old, O] = useState(''),
    [text, Z] = useState(''),
    [stars, F] = useState(5),
    [faq, Q] = useState(-1)
  const [key, setKey] = useState('')
  const mine = byId(d.doctors, u.id)
  const menu = (title: string, icon: any, screen: string, sub?: string) => (
    <Menu title={title} sub={sub} icon={icon} onPress={() => go(screen)} />
  )
  if (s === 'account')
    return (
      <Page root title={admin ? 'Cài đặt' : doctor ? 'Cá nhân' : 'Tài khoản'}>
        <Card style={row} onPress={() => go('profile')}>
          <Avatar size={61} name={u.name} photo={patient ? null : mine?.photo} />
          <View style={flex}>
            <T s={17} w={700}>
              {doctor ? 'BS. ' : ''}
              {u.name}
            </T>
            <Muted>{admin ? u.info.level : doctor ? mine?.specialty_name : 'Bệnh nhân'}</Muted>
            <Muted lines={1} s={12}>
              {u.email}
            </Muted>
          </View>
          <ChevronRight color={c.muted} size={18} />
        </Card>
        <Menu
          icon={ShieldCheck}
          title={u.site.name + ' · ' + u.site.code}
          sub="Đăng xuất để chọn cơ sở khác"
          onPress={() => go('logout')}
        />
        {manager && (
          <>
            <Section>Quản lý</Section>
            <Card>
              {superuser && u.site.id === 1 && menu('Quản lý cơ sở', Building2, 'sites')}
              {menu('Thanh toán', Wallet, 'payments')}
              {menu('Báo cáo', ChartColumn, 'report')}
              {menu('Chuyên khoa', Stethoscope, 'manageSpecialties')}
              {menu('Đánh giá và hỗ trợ', Star, 'reviews')}
              {menu('Khuyến mãi', Tags, 'promos')}
              {menu('Gửi thông báo', Bell, 'broadcast')}
              {superuser && menu('Phân quyền nhân viên', ShieldCheck, 'staff')}
              {superuser && menu('Cơ sở dữ liệu', Database, 'database', 'Công cụ thử nghiệm · PostgreSQL')}
            </Card>
          </>
        )}
        <Card>
          {menu('Thông tin cá nhân', UserRound, 'profile')}
          {patient && menu('Hồ sơ gia đình', Users, 'family')}
          {doctor && menu('Đánh giá của bệnh nhân', Star, 'doctorRatings')}
          {patient && menu('Đánh giá lượt khám', Star, 'myReviews')}
          {doctor && (
            <Menu title="Lịch làm việc" icon={CalendarClock} onPress={() => go('schedule', { id: u.id })} />
          )}
          {menu('Đổi mật khẩu', LockKeyhole, 'password')}
          {menu('Mã khôi phục', ShieldCheck, 'recovery')}
          {menu('Thông báo', Bell, 'notices')}
          {patient && menu('Ngôn ngữ và quyền riêng tư', Languages, 'privacy', 'Tiếng Việt')}
        </Card>
        <Card>
          {menu('Trung tâm hỗ trợ', Headphones, 'help')}
          {patient && menu('Đánh giá ứng dụng', Star, 'rating')}
          {menu('Giới thiệu ứng dụng', BadgeInfo, 'about')}
        </Card>
        <Btn kind="danger" icon={LogOut} onPress={() => go('logout')}>
          Đăng xuất
        </Btn>
        <Muted center>MediCare+ · Phiên bản {appConfig.expo.version}</Muted>
      </Page>
    )
  if (s === 'profile')
    return (
      <Page
        title="Cập nhật thông tin"
        footer={
          <Btn
            onPress={async () => {
              if (
                await run(
                  'profile',
                  { name, phone, dob, history, allergy, gender: u.info.gender },
                  'Đã lưu hồ sơ',
                )
              )
                back()
            }}
          >
            Lưu thay đổi
          </Btn>
        }
      >
        <Card>
          <Field label="Họ và tên" value={name} onChange={N} />
          <Field label="Số điện thoại" value={phone} onChange={P} keyboardType="phone-pad" />
          <Field label="Email" value={u.email} editable={false} />
          {patient && (
            <>
              <Field label="Ngày sinh" value={dob} onChange={D} placeholder="YYYY-MM-DD" />
              <Field label="Tiền sử bệnh" multi value={history} onChange={H} />
              <Field label="Dị ứng thuốc" value={allergy} onChange={A} />
            </>
          )}
          {doctor && <KV k="Chuyên khoa" v={mine?.specialty_name} />}
        </Card>
      </Page>
    )
  if (s === 'recovery')
    return (
      <Page title="Mã khôi phục">
        <Card>
          <ShieldCheck size={32} color={c.blue} />
          <T s={20} w={700}>
            {key ? 'Lưu mã ở nơi an toàn' : 'Dự phòng khi quên mật khẩu'}
          </T>
          {key ? (
            <>
              <T selectable w={700} color={c.blue} s={17}>
                {key}
              </T>
              <Muted>Mã chỉ hiện tại đây và dùng được một lần. Không chia sẻ mã này với người khác.</Muted>
              <Btn onPress={back}>Tôi đã lưu mã</Btn>
            </>
          ) : (
            <>
              <T>
                Dùng mã này cùng email để đặt lại mật khẩu tại {u.site.name}. Khi tạo mã mới hoặc đổi mật
                khẩu, mã cũ sẽ hết hiệu lực.
              </T>
              <Field
                label="Mật khẩu hiện tại"
                secret
                value={old}
                onChange={O}
                autoComplete="current-password"
              />
              <Btn
                disabled={!old}
                onPress={async () => {
                  const r = await run('makeRecovery', { old })
                  if (r) {
                    O('')
                    setKey(r.recovery)
                  }
                }}
              >
                Tạo mã khôi phục
              </Btn>
            </>
          )}
        </Card>
      </Page>
    )
  if (s === 'password')
    return (
      <Page title="Đổi mật khẩu">
        <Card>
          <Field label="Mật khẩu hiện tại" value={old} onChange={O} secret />
          <Muted>Đổi mật khẩu sẽ đăng xuất các thiết bị khác và hủy mã khôi phục cũ.</Muted>
          <Field label="Mật khẩu mới" value={pass} onChange={W} secret placeholder="Từ 8 ký tự" />
          <Field label="Xác nhận mật khẩu" value={again} onChange={B} secret />
          <Btn
            onPress={async () => {
              if (pass !== again) return toast('Mật khẩu không khớp.')
              if (await run('password', { old, password: pass }, 'Đã cập nhật mật khẩu')) back()
            }}
          >
            Cập nhật mật khẩu
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'logout')
    return (
      <Page title="Đăng xuất">
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Card>
            <LogOut color={c.red} size={35} />
            <T w={700} s={22}>
              Đăng xuất tài khoản?
            </T>
            <Muted>Bạn đang đăng nhập với tên {u.name}. Dữ liệu đã lưu vẫn được giữ trên máy chủ.</Muted>
            <Btn kind="danger" onPress={logout}>
              Đăng xuất
            </Btn>
            <Btn kind="light" onPress={back}>
              Ở lại
            </Btn>
          </Card>
        </View>
      </Page>
    )
  if (s === 'rating')
    return (
      <Page title="Đánh giá ứng dụng">
        <Card>
          <T w={700} center s={20}>
            Bạn thấy MediCare+ thế nào?
          </T>
          <View style={[row, { justifyContent: 'center', gap: 3 }]}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Hit label={i + ' sao'} key={i} style={{ padding: 6 }} onPress={() => F(i)}>
                <Star color="#F3A21A" fill={i <= stars ? '#F3A21A' : 'transparent'} size={31} />
              </Hit>
            ))}
          </View>
          <Field multi value={text} onChange={Z} placeholder="Chia sẻ cảm nhận của bạn…" />
          <Btn
            onPress={async () => {
              if (await run('appReview', { score: stars, content: text })) go('thanks')
            }}
          >
            Gửi đánh giá
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'thanks')
    return (
      <Page>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <Smile color={c.teal} size={70} />
          <T w={800} s={27}>
            Cảm ơn bạn!
          </T>
          <Muted>Đánh giá của bạn đã được ghi nhận.</Muted>
          <Btn onPress={() => tab('home')}>Về trang chủ</Btn>
        </View>
      </Page>
    )
  if (s === 'help')
    return (
      <Page title="Trung tâm hỗ trợ">
        <Section>Câu hỏi thường gặp</Section>
        <Card>
          {[
            [
              'Đổi lịch khám thế nào?',
              'Mở Lịch hẹn, chọn lịch và bấm Thay đổi lịch. Sau khi chọn giờ mới, lịch sẽ chờ duyệt lại.',
            ],
            ['Kết quả khám ở đâu?', 'Bác sĩ cần ký xác nhận trước khi bệnh nhân thấy kết quả trong Hồ sơ.'],
            ['Làm sao để cập nhật ca làm?', 'Bác sĩ mở Cá nhân → Lịch làm việc và chọn ngày cần thay đổi.'],
          ].map(([t, b], i) => (
            <Menu
              title={t}
              key={i}
              sub={faq === i ? b : ''}
              icon={MessageCircle}
              onPress={() => Q(i === faq ? -1 : i)}
            />
          ))}
        </Card>
        <Card>
          <Field label="Gửi phản hồi cho quản trị viên" value={text} onChange={Z} multi />
          <Btn
            onPress={async () => {
              if (await run('feedback', { content: text }, 'Đã gửi phản hồi')) Z('')
            }}
          >
            Gửi phản hồi
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'privacy')
    return (
      <Page title="Quyền riêng tư">
        <Card>
          <KV k="Ngôn ngữ" v="Tiếng Việt" />
          <T w={700}>Dữ liệu thử nghiệm</T>
          <Muted>
            Chỉ nhập thông tin giả lập. Bác sĩ có lịch được xác nhận với bạn có thể xem dữ liệu hồ sơ cần
            thiết. Nhân viên điều phối có thể xem thông tin liên hệ và lịch hẹn.
          </Muted>
          <Muted>
            Camera và micro chỉ được mở khi bạn tham gia cuộc gọi. Quản lý quyền trong cài đặt của thiết bị.
          </Muted>
        </Card>
      </Page>
    )
  return (
    <Page title="Giới thiệu ứng dụng">
      <Card>
        <Brand />
        <Pill>Phiên bản thử nghiệm {appConfig.expo.version}</Pill>
        <T>
          MediCare+ kết nối bệnh nhân, bác sĩ và quản trị viên để đặt lịch, tư vấn và quản lý kết quả khám.
        </T>
        <Muted>Bản trình diễn dùng dữ liệu mẫu. Không dùng để xử lý ca khám hoặc thanh toán thật.</Muted>
        <Link onPress={() => go('privacy')}>Quyền riêng tư</Link>
      </Card>
    </Page>
  )
}
