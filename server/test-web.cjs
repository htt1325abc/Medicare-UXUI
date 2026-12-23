const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const assert = require('node:assert/strict')
// Run an isolated, in-memory clinic at a predictable local appointment time.
const fixture = `
  import {mock} from 'node:test'
  mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-21T11:17:00+07:00')})
  await import('./api.mjs')
`
const server = spawn(process.execPath, ['--input-type=module', '-e', fixture], {
  cwd: __dirname,
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0', MED_DB: 'memory://', DATABASE_URL: '' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const find = (p, label) => p.getByText(label, { exact: true }).first()
const click = (p, label) => find(p, label).click()
const see = (p, label) => find(p, label).waitFor()
const shot = async (p, name) => {
  if (process.env.SCREENSHOTS) await p.waitForTimeout(260)
  if (process.env.SCREENSHOTS)
    await p.screenshot({ path: require('node:path').join(process.env.SCREENSHOTS, name + '.png') })
}
;(async () => {
  const [ready] = await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Clinic stopped')
    }),
  ])
  const base = 'http://127.0.0.1:' + String(ready).match(/port: (\d+)/)[1]
  const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' })
  const pages = [],
    errors = []
  try {
    async function session(width, role) {
      const page = await b.newPage({ viewport: { width, height: 855 } })
      pages.push(page)
      page.setDefaultTimeout(15000)
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(base)
      const user = { 'Bệnh nhân': 'patient', 'Bác sĩ': 'doctor', 'Quản trị': 'admin' }[role]
      await page.getByLabel('Số điện thoại hoặc email', { exact: true }).fill(user + '@medicare.test')
      await page.getByLabel('Mật khẩu', { exact: true }).fill('Medicare2026!')
      await click(page, 'Đăng nhập')
      return page
    }
    const [p, d, a] = await Promise.all([
      session(390, 'Bệnh nhân'),
      session(360, 'Bác sĩ'),
      session(430, 'Quản trị'),
    ])
    if (process.argv.includes('--access')) {
      await Promise.all([see(p, 'Tất cả lịch hẹn'), see(d, 'Hàng chờ hôm nay'), see(a, 'Tổng quan')])
      for (const [staff, tab, user, home] of [
        [d, 'Cá nhân', 'doctor', 'Hàng chờ hôm nay'],
        [a, 'Cài đặt', 'admin', 'Tổng quan'],
      ]) {
        const fill = (label, value) => staff.getByLabel(label, { exact: true }).fill(value)
        await click(staff, tab)
        await see(staff, 'Mã khôi phục')
        await click(staff, 'Đổi mật khẩu')
        await fill('Mật khẩu hiện tại', 'Medicare2026!')
        await fill('Mật khẩu mới', 'StaffNext45!')
        await fill('Xác nhận mật khẩu', 'StaffNext45!')
        await click(staff, 'Cập nhật mật khẩu')
        await click(staff, 'Đăng xuất')
        await staff.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
        await fill('Số điện thoại hoặc email', user + '@medicare.test')
        await fill('Mật khẩu', 'StaffNext45!')
        await click(staff, 'Đăng nhập')
        await see(staff, home)
      }
      const page = await b.newPage({ viewport: { width: 390, height: 844 } })
      page.setDefaultTimeout(10000)
      pages.push(page)
      page.on('pageerror', (e) => errors.push(e.message))
      const fill = (label, v) => page.getByLabel(label, { exact: true }).fill(v)
      const button = (label) => page.getByRole('button', { name: label, exact: true }).click()
      const fit = async () =>
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.goto(base)
      await see(page, 'Đăng nhập')
      await see(page, 'Bệnh viện Đà Nẵng · DN')
      assert.equal(await page.getByText(/mã mời|Dùng thử theo vai trò|Bệnh nhân mẫu/i).count(), 0)
      for (const width of [320, 360, 1280, 390]) {
        await page.setViewportSize({ width, height: width === 320 ? 665 : 844 })
        await shot(page, 'login-' + width)
        await fit()
      }
      await click(page, 'Đăng nhập')
      await see(page, 'Nhập mật khẩu.')
      await fill('Số điện thoại hoặc email', 'wrong@example.test')
      await fill('Mật khẩu', 'bad-pass')
      await click(page, 'Đăng nhập')
      await see(page, /Thông tin đăng nhập chưa đúng/)
      await fill('Số điện thoại hoặc email', '')
      await click(page, 'Đăng ký')
      await shot(page, 'register')
      await fill('Họ và tên', 'Ngọc Anh')
      await fill('Email', 'a@@invalid.vn')
      await fill('Mật khẩu', 'Example45!')
      await fill('Nhập lại mật khẩu', 'Example44!')
      await click(page, 'Đăng ký')
      await see(page, 'Hai mật khẩu chưa khớp.')
      await see(page, /Nhập email hợp lệ/)
      await fit()
      await fill('Email', 'NGOC@example.test')
      await fill('Số điện thoại (tùy chọn)', '0912 111 225')
      await fill('Nhập lại mật khẩu', 'Example45!')
      await click(page, 'Đăng ký')
      await see(page, 'Đặt lịch khám')
      await click(page, 'Tài khoản')
      await click(page, 'Mã khôi phục')
      await fill('Mật khẩu hiện tại', 'Example45!')
      await click(page, 'Tạo mã khôi phục')
      const recovery = await find(page, /^[A-F0-9]{8}(-[A-F0-9]{8}){3}$/).innerText()
      await click(page, 'Tôi đã lưu mã')
      await click(page, 'Đăng xuất')
      await button('Đăng xuất')
      await click(page, 'Quên mật khẩu?')
      await shot(page, 'forgot')
      await fill('Email', 'ngoc@example.test')
      await fill('Mã khôi phục', recovery)
      await fill('Mật khẩu mới', 'Changed45!')
      await fill('Nhập lại mật khẩu', 'Changed45!')
      await click(page, 'Lưu mật khẩu mới')
      await see(page, 'Đã đổi mật khẩu. Hãy đăng nhập lại.')
      await fill('Số điện thoại hoặc email', '0912111225')
      await click(page, 'Nhớ tài khoản')
      await fill('Mật khẩu', 'Changed45!')
      await page.getByLabel('Mật khẩu', { exact: true }).press('Enter')
      await see(page, 'Đặt lịch khám')
      await page.reload()
      await see(page, 'Đặt lịch khám')
      await click(page, 'Tài khoản')
      await click(page, 'Đăng xuất')
      await button('Đăng xuất')
      await page.waitForFunction(() =>
        [...document.querySelectorAll('input')].some((input) => input.value === '0912111225'),
      )
      assert.ok(
        await page.evaluate(() => !JSON.stringify([sessionStorage, localStorage]).includes('Changed45!')),
      )
      assert.equal(await page.getByLabel('Mật khẩu', { exact: true }).inputValue(), '')
      assert.deepEqual(errors, [])
      console.log(
        'V4.5 direct sign-in, 3 roles, form errors, registration, one-time recovery, phone, remembered login and logout passed',
      )
      return
    }
    if (process.argv.includes('--sites')) {
      const branch = async () => {
        const page = await b.newPage({ viewport: { width: 360, height: 820 } })
        page.on('pageerror', (e) => errors.push(e.message))
        pages.push(page)
        page.setDefaultTimeout(12000)
        await page.goto(base)
        await see(page, 'Đăng nhập')
        return page
      }
      const fill = async (page, fields) => {
        for (const [label, value] of fields) await page.getByLabel(label, { exact: true }).fill(value)
      }
      await click(a, 'Cài đặt')
      await click(a, 'Quản lý cơ sở')
      await click(a, 'Thêm cơ sở')
      await fill(a, [
        ['Mã cơ sở', 'AH'],
        ['Tên cơ sở', 'Phòng khám An Hải'],
        ['Địa chỉ', 'Số 2, An Hải'],
        ['Tên quản trị viên', 'Quản lý An Hải'],
        ['Email cơ sở', 'admin@medicare.test'],
        ['Mật khẩu ban đầu', 'BranchTest2026!'],
      ])
      await click(a, 'Tạo cơ sở và tài khoản')
      await see(a, 'Phòng khám An Hải')
      await shot(a, 'sites-admin')
      const staff = await branch()
      await click(staff, 'Chọn cơ sở')
      await shot(staff, 'sites-picker')
      await click(staff, 'Phòng khám An Hải')
      await fill(staff, [
        ['Số điện thoại hoặc email', 'admin@medicare.test'],
        ['Mật khẩu', 'BranchTest2026!'],
      ])
      await click(staff, 'Đăng nhập')
      await see(staff, 'PHÒNG KHÁM AN HẢI')
      await click(staff, 'Bác sĩ')
      await see(staff, '0 bác sĩ phù hợp')
      await click(staff, '＋ Thêm')
      await fill(staff, [
        ['Họ và tên', 'Lê An'],
        ['Email đăng nhập', 'doctor@medicare.test'],
        ['Mật khẩu ban đầu', 'BranchDoc2026!'],
      ])
      await click(staff, 'Lưu bác sĩ')
      await click(staff, 'Mở ca sáng và chiều')
      await see(staff, '08:00')
      const patient = await branch()
      await click(patient, 'Đăng ký')
      await click(patient, 'Chọn cơ sở')
      await click(patient, 'Phòng khám An Hải')
      await fill(patient, [
        ['Họ và tên', 'Ngọc Mai'],
        ['Email', 'patient@medicare.test'],
        ['Mật khẩu', 'NewPatient!'],
        ['Nhập lại mật khẩu', 'NewPatient!'],
      ])
      await click(patient, 'Đăng ký')
      await see(patient, 'BS. Lê An')
      await shot(patient, 'sites-patient')
      await click(patient, '08:00')
      await click(patient, 'Xem lại lịch hẹn')
      await see(patient, 'Phòng khám An Hải')
      await click(patient, 'Tiếp tục thanh toán')
      await click(patient, 'Xác nhận đặt lịch')
      await see(patient, 'Đã gửi yêu cầu đặt lịch')
      await staff.reload()
      await click(staff, 'Duyệt lịch hẹn')
      await see(staff, 'Ngọc Mai')
      await click(staff, 'Xác nhận')
      await click(patient, 'Về trang chủ')
      await see(patient, 'Đã xác nhận')
      await shot(patient, 'sites-booked')
      await click(p, 'Tìm bác sĩ, chuyên khoa')
      await see(p, '6 bác sĩ phù hợp')
      assert.equal(await find(p, 'BS. Lê An').count(), 0)
      await click(a, 'Phòng khám An Hải')
      await click(a, 'Đổi trạng thái')
      await click(a, 'Xác nhận tạm ngừng')
      await see(a, 'Tạm ngừng')
      await see(patient, 'Số điện thoại hoặc email')
      await see(staff, 'Số điện thoại hoặc email')
      await see(d, 'Hàng chờ hôm nay')
      assert.deepEqual(errors, [])
      console.log(
        'Branch creation, sign-in, staff roster, signup, appointment, isolation, live suspension passed',
      )
      return
    }
    if (process.argv.includes('--reviews')) {
      await click(p, 'Hồ sơ')
      await click(p, 'Kết quả khám')
      await click(p, 'Khám sức khỏe định kỳ')
      await click(p, 'Đánh giá lượt khám')
      await p.getByRole('button', { name: '4 sao' }).click()
      await click(p, 'Lắng nghe')
      await p.getByLabel('Nhận xét riêng cho quản lý', { exact: true }).fill('Nhận xét riêng thử nghiệm')
      await shot(p, 'review-write')
      await click(p, 'Gửi đánh giá')
      await see(p, '4 ★ · Đã gửi đánh giá')
      await click(d, 'Cá nhân')
      await click(d, 'Đánh giá của bệnh nhân')
      await see(d, 'Lắng nghe')
      assert.equal(await find(d, 'Nhận xét riêng thử nghiệm').count(), 0)
      await shot(d, 'review-stats')
      await click(a, 'Đánh giá chưa trả lời')
      await see(a, 'Nhận xét riêng thử nghiệm')
      await click(a, 'Phản hồi')
      await a.getByLabel('Phản hồi', { exact: true }).fill('Cảm ơn bạn đã góp ý')
      await click(a, 'Gửi')
      await see(p, 'Cảm ơn bạn đã góp ý')
      await shot(p, 'review-response')
      await p.reload()
      await click(p, 'Tài khoản')
      await click(p, 'Đánh giá lượt khám')
      await click(p, 'Đánh giá của bạn · 4 ★')
      await see(p, 'Cảm ơn bạn đã góp ý')
      assert.deepEqual(errors, [])
      console.log('Post-visit review, anonymous totals, reply, realtime and history passed')
      return
    }
    if (process.argv.includes('--ledger')) {
      await click(a, 'Cài đặt')
      await click(a, 'Thanh toán')
      await click(a, 'Sổ thu hoàn và chốt ca')
      await click(a, 'Mở ca thu ngân')
      await a.getByLabel('Tiền đầu ca (đ)', { exact: true }).fill('100000')
      await click(a, 'Đối chiếu số tiền')
      await click(a, 'Xác nhận mở ca')
      await click(a, 'Thu tiền mặt')
      await click(a, 'Xác nhận giao dịch')
      await click(a, 'Sổ thu hoàn và chốt ca')
      await see(a, '300.000 đ')
      await see(a, /GD-1 · Tiền mặt/)
      await shot(a, 'ledger')
      await click(a, 'Kiểm đếm và chốt ca')
      await a.getByLabel('Tiền mặt kiểm đếm (đ)', { exact: true }).fill('295000')
      await see(a, 'Thiếu 5.000 đ')
      await a.getByLabel('Lý do chênh lệch', { exact: true }).fill('Kiểm thử cuối ngày')
      await click(a, 'Đối chiếu số tiền')
      await shot(a, 'closing')
      await click(a, 'Xác nhận chốt ca')
      await click(a, 'Ca 1 · Đã chốt')
      await see(a, 'Kiểm thử cuối ngày')
      await shot(a, 'receipt')
      assert.deepEqual(errors, [])
      console.log('Counter opening, receipt, counted discrepancy, closing, shift history passed')
      return
    }
    if (process.argv.includes('--arrival')) {
      await click(d, 'Hàng chờ hôm nay')
      await click(a, 'Tiếp nhận hôm nay')
      await click(a, 'Tạo hoặc mở lịch mẫu giờ này')
      await click(p, 'Mã tiếp nhận QR')
      await click(p, 'Tạo mã QR')
      await see(p, 'Tạo mã mới')
      await shot(p, 'arrival-pass')
      const code = await p.getByText(/^\d{5} \d{5}$/).innerText()
      const png = await p.locator('svg[viewBox^="-4 -4"]').first().screenshot()
      await click(a, 'Quét hoặc nhập mã')
      await a.getByLabel('Mã tiếp nhận', { exact: true }).fill(code)
      await click(a, 'Đối chiếu mã')
      await see(a, 'Xác nhận cấp số')
      await click(a, 'Dùng mã khác')
      // Feed the actual rendered QR through the web camera path.
      await a.evaluate(async (base64) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + base64
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 480
        const g = canvas.getContext('2d')
        g.fillStyle = 'white'
        g.fillRect(0, 0, 480, 480)
        const paint = () => g.drawImage(img, 37, 37, 406, 406)
        paint()
        navigator.mediaDevices.getUserMedia = async () => {
          const stream = canvas.captureStream(5)
          const timer = setInterval(() => (stream.active ? paint() : clearInterval(timer)), 200)
          return stream
        }
      }, png.toString('base64'))
      await click(a, 'Mở camera')
      await see(a, 'Xác nhận cấp số')
      await shot(a, 'arrival-match')
      await click(a, 'Xác nhận cấp số')
      await see(d, 'Gọi A-001')
      await see(p, /Lượt đã được xử lý/)
      await click(p, 'Về phiếu khám')
      await see(p, 'Bạn đang đầu hàng chờ')
      assert.deepEqual(errors, [])
      console.log('Numeric fallback and QR camera decoding, review, single check-in and realtime passed')
      return
    }
    if (process.argv.includes('--large')) {
      await Promise.all([see(d, 'Hàng chờ hôm nay'), see(a, 'Tổng quan'), see(p, 'Tất cả lịch hẹn')])
      for (const [page, role] of [
        [p, 'patient'],
        [d, 'doctor'],
        [a, 'admin'],
      ]) {
        for (const width of [360, 390, 430]) {
          await page.setViewportSize({ width, height: 840 })
          await page.reload()
          await see(
            page,
            role === 'patient' ? 'Tất cả lịch hẹn' : role === 'doctor' ? 'Hàng chờ hôm nay' : 'Tổng quan',
          )
          await page.evaluate(() => {
            const labels = [...document.querySelectorAll('div,span')].filter((el) =>
              [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
            )
            const sizes = labels.map((el) => [
              el,
              parseFloat(getComputedStyle(el).fontSize),
              parseFloat(getComputedStyle(el).lineHeight),
            ])
            for (const [el, size, line] of sizes) {
              el.style.fontSize = size * 1.25 + 'px'
              el.style.lineHeight = line * 1.25 + 'px'
            }
          })
          await shot(page, role + '-large-' + width)
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        }
      }
      assert.deepEqual(errors, [])
      console.log('Three home screens at 125% text size across 360, 390, 430 px passed')
      return
    }
    if (process.argv.includes('--v4')) {
      await Promise.all([see(d, 'Hàng chờ hôm nay'), see(a, 'Tổng quan'), see(p, 'Tất cả lịch hẹn')])
      await Promise.all([shot(p, 'patient-booked'), shot(d, 'doctor-home'), shot(a, 'admin-home')])
      const back = (page) => page.getByRole('button', { name: 'Quay lại', exact: true }).click()
      await click(a, 'Đổi ngày')
      await click(a, '22')
      await shot(a, 'admin-tomorrow')
      await click(a, 'Duyệt 1 lịch ngày 22/12')
      await see(a, '1 lịch hẹn · 22/12/2026')
      await shot(a, 'admin-filter')
      await click(a, 'Bộ lọc')
      await click(a, 'Lịch trong ngày')
      await see(a, '2 lịch hẹn · 22/12/2026')
      await click(a, 'Tổng quan')
      await click(a, 'Duyệt lịch hẹn')
      await see(a, '2 lịch hẹn')
      await click(a, 'Bác sĩ')
      await shot(a, 'admin-doctors')
      await a.getByRole('button', { name: 'Sửa bác sĩ Nguyễn Văn Minh' }).click()
      const name = a.getByLabel('Họ và tên', { exact: true })
      await name.fill('Thay đổi thử')
      await back(a)
      await shot(a, 'admin-guard')
      await click(a, 'Tiếp tục chỉnh sửa')
      assert.equal(await name.inputValue(), 'Thay đổi thử')
      await back(a)
      await click(a, 'Bỏ thay đổi')
      await see(a, 'BS. Nguyễn Văn Minh')
      await click(a, '＋ Thêm')
      await click(a, 'Lưu bác sĩ')
      await see(a, 'Mật khẩu cần ít nhất 8 ký tự.')
      await shot(a, 'admin-errors')
      const fresh = await b.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
      pages.push(fresh)
      fresh.setDefaultTimeout(10000)
      await fresh.goto(base)
      await click(fresh, 'Đăng ký')
      for (const [label, value] of [
        ['Họ và tên', 'Ngọc Anh'],
        ['Email', 'new@example.test'],
        ['Mật khẩu', 'Test1234!'],
        ['Nhập lại mật khẩu', 'Test1234!'],
      ])
        await fresh.getByLabel(label, { exact: true }).fill(value)
      await click(fresh, 'Đăng ký')
      await see(fresh, 'Đặt lịch khám')
      await shot(fresh, 'patient-new')
      await click(fresh, 'Đặt lịch khám')
      await click(fresh, 'Nội khoa')
      await click(fresh, 'BS. Nguyễn Văn Minh')
      await click(fresh, '13:00')
      await see(fresh, 'Xem lại lịch hẹn')
      const note = fresh.getByLabel('Lý do khám (tùy chọn)', { exact: true })
      await note.fill('private-test-note')
      await click(fresh, 'Xem lại lịch hẹn')
      await back(fresh)
      assert.equal(await note.inputValue(), 'private-test-note')
      assert.ok(!fresh.url().includes('private-test-note'))
      assert.ok(!(await fresh.evaluate(() => JSON.stringify(sessionStorage).includes('private-test-note'))))
      await fresh.reload()
      await see(fresh, 'Xem lại lịch hẹn')
      await see(fresh, /^13:00 · T2/)
      assert.equal(await note.inputValue(), '')
      await shot(fresh, 'patient-restored')
      const stored = await fresh.evaluate(() => sessionStorage.getItem('booking'))
      assert.deepEqual(Object.keys(JSON.parse(stored)).sort(), ['day', 'id', 'slot'])
      await fresh.evaluate(() =>
        sessionStorage.setItem(
          'booking',
          JSON.stringify({ ...JSON.parse(sessionStorage.getItem('booking')), slot: -1 }),
        ),
      )
      await fresh.reload()
      await see(fresh, /Khung giờ cũ không còn trống/)
      await see(fresh, 'Chưa chọn giờ')
      await click(fresh, '13:00')
      await click(fresh, 'Xem lại lịch hẹn')
      await click(fresh, 'Tiếp tục thanh toán')
      await click(fresh, 'Xác nhận đặt lịch')
      await see(fresh, 'Đã gửi yêu cầu đặt lịch')
      await click(fresh, 'Về trang chủ')
      await see(fresh, 'Xem yêu cầu')
      assert.deepEqual(errors, [])
      console.log(
        'V4 scoped dashboard, quick edit, discard, validation, signup, booking recovery, submission passed',
      )
      return
    }
    if (process.argv.includes('--portraits')) {
      await click(a, 'Bác sĩ')
      await click(a, 'BS. Nguyễn Văn Minh')
      await click(a, 'Chỉnh sửa')
      await see(a, 'Ảnh đại diện')
      await a.setViewportSize({ width: 360, height: 812 })
      await shot(a, 'portrait-original')
      await click(a, 'Gỡ ảnh')
      await see(a, 'Ảnh sẽ được gỡ khi lưu.')
      await click(a, 'Hoàn tác')
      const choosePortrait = async (label, file) => {
        const fc = a.waitForEvent('filechooser')
        await click(a, label)
        await (await fc).setFiles(require('node:path').join(__dirname, '../mobile/assets', file))
        await see(a, 'Ảnh mới chưa được lưu.')
      }
      await choosePortrait('Đổi ảnh', 'p-094.jpg')
      await a.getByRole('button', { name: 'Quay lại', exact: true }).click()
      await click(a, 'Tiếp tục chỉnh sửa')
      await see(a, 'Ảnh mới chưa được lưu.')
      await shot(a, 'portrait-preview')
      const img = (page) => page.locator('img[src^="data:image/jpeg;base64,"]').first()
      await click(p, 'Tìm bác sĩ, chuyên khoa')
      await click(d, 'Cá nhân')
      await click(a, 'Lưu bác sĩ')
      await see(a, 'Hồ sơ bác sĩ')
      for (const page of [a, p, d]) await img(page).waitFor({ state: 'attached' })
      await shot(a, 'portrait-saved')
      await p.reload()
      await click(p, 'Tìm bác sĩ, chuyên khoa')
      await img(p).waitFor({ state: 'attached' })
      await click(a, 'Chỉnh sửa')
      await click(a, 'Gỡ ảnh')
      await click(a, 'Lưu bác sĩ')
      await see(a, 'Hồ sơ bác sĩ')
      for (const page of [a, p, d]) await img(page).waitFor({ state: 'detached' })
      await a.getByRole('button', { name: 'Quay lại' }).click()
      await click(a, '＋ Thêm')
      await see(a, 'Chọn ảnh')
      await shot(a, 'portrait-add')
      await choosePortrait('Chọn ảnh', 'p-068.jpg')
      for (const [label, value] of [
        ['Họ và tên', 'Bác sĩ thử ảnh'],
        ['Số điện thoại', '0991234567'],
        ['Email đăng nhập', 'test-portrait@medicare.test'],
        ['Mật khẩu ban đầu', 'PhotoTest123!'],
      ])
        await a.getByRole('textbox', { name: label, exact: true }).fill(value)
      await click(a, 'Lưu bác sĩ')
      await see(a, 'Lịch làm việc')
      await see(p, 'BS. Bác sĩ thử ảnh')
      await img(p).waitFor({ state: 'attached' })
      assert.deepEqual(errors, [])
      console.log('Admin photo add, preview, edit, undo, remove, live patient and doctor views passed')
      return
    }
    await click(d, 'Hàng chờ hôm nay')
    await click(a, 'Tiếp nhận hôm nay')
    await click(a, 'Tạo hoặc mở lịch mẫu giờ này')
    await see(p, 'Đưa mã lịch tại quầy')
    await shot(a, 'admin')
    await click(a, 'Xác nhận đã đến')
    await Promise.all([see(d, 'Gọi A-001'), see(p, 'Bạn đang đầu hàng chờ')])
    await shot(p, 'patient')
    await shot(d, 'doctor')
    const elapsed = []
    for (let i = 0; i < 10; i++) {
      const start = Date.now()
      await click(d, 'Gọi A-001')
      await Promise.all([see(p, 'Mời vào phòng A'), a.getByText('Đã gọi', { exact: true }).nth(1).waitFor()])
      elapsed.push(Date.now() - start)
      const skip = Date.now()
      await click(d, 'Tạm bỏ lượt')
      await Promise.all([see(p, 'Tạm bỏ lượt'), see(a, 'Tạm bỏ lượt')])
      elapsed.push(Date.now() - skip)
      await click(d, 'Đưa lại vào hàng')
      await Promise.all([see(p, 'Bạn đang đầu hàng chờ'), see(d, 'Gọi A-001')])
    }
    console.log('20 queue transitions, milliseconds', elapsed)
    assert.ok(elapsed.filter((n) => n <= 2000).length >= 19)
    await p.context().setOffline(true)
    await click(d, 'Gọi A-001')
    await see(d, 'Bắt đầu khám')
    await p.context().setOffline(false)
    await see(p, 'Mời vào phòng A')
    await click(d, 'Bắt đầu khám')
    await see(p, 'Đang khám')
    await d.getByLabel('Chẩn đoán', { exact: true }).fill('Kết quả mẫu V3')
    await click(d, 'Nhập kết luận và hướng dẫn')
    assert.ok(
      await d
        .getByLabel('Kết luận và hướng dẫn', { exact: true })
        .evaluate((el) => document.activeElement === el),
    )
    await shot(d, 'exam')
    await d.getByLabel('Kết luận và hướng dẫn', { exact: true }).fill('Kết thúc ca mẫu')
    await see(d, /Đã lưu nháp lúc/)
    await d.reload()
    await click(d, 'Hàng chờ hôm nay')
    await click(d, 'Tiếp tục khám')
    await see(d, /Đã lưu nháp lúc/)
    assert.equal(await d.getByLabel('Kết luận và hướng dẫn', { exact: true }).inputValue(), 'Kết thúc ca mẫu')
    await click(d, 'Trích từ hồ sơ trước')
    await click(d, /^MC-.* · Lý do khám$/)
    await see(d, /Đoạn gốc/)
    await shot(d, 'citations')
    await click(d, 'Thêm câu vào nháp')
    await click(d, 'Ẩn nguồn trích')
    await click(d, 'Xét nghiệm')
    await click(d, 'Hẹn trả ngày mai')
    await click(d, 'Hẹn tái khám')
    await click(d, 'Sau 7 ngày')
    await click(d, 'Đơn thuốc')
    await d.getByLabel('Tên thuốc', { exact: true }).fill('Mẫu A')
    await d.getByLabel('Cách dùng do bác sĩ chỉ định', { exact: true }).fill('Dữ liệu mẫu')
    await click(d, 'Thêm vào đơn')
    await click(d, 'Lưu đơn thuốc')
    await click(d, 'Ký xác nhận và hoàn tất khám')
    await see(p, /Kết quả · /)
    await click(p, /Kết quả · /)
    await see(p, 'Kết quả mẫu V3')
    await a.getByText('Đã khám', { exact: true }).nth(1).waitFor()
    assert.equal(await a.getByText('Kết quả mẫu V3').count(), 0)
    await see(p, 'Dự kiến trả ngày 22/12/2026')
    await d.reload()
    await click(d, /MC-.* · 22\/12\/2026/)
    for (const text of ['Bản kết quả mẫu', 'Cập nhật lần hai']) {
      await d.getByLabel('Nội dung bổ sung', { exact: true }).fill(text)
      await click(d, 'Xem trước khi phát hành')
      await click(d, 'Duyệt và phát hành')
      await see(p, text)
    }
    await click(p, 'Lịch sử phiên bản')
    await see(p, 'Bản kết quả mẫu')
    await shot(p, 'versions')
    await see(p, 'Đặt tái khám')
    await click(p, 'Xem đơn thuốc')
    await click(p, 'Tạo lời nhắc')
    await click(p, 'Lưu lời nhắc')
    await click(p, 'Đã thực hiện')
    await see(p, '1 / 1 lời nhắc đã ghi')
    if (process.env.SCREENSHOTS) await find(p, 'Đã cập nhật nhật ký').waitFor({ state: 'hidden' })
    await shot(p, 'aftercare')
    await click(p, 'Bỏ qua')
    await click(p, 'Nhật ký')
    await see(p, 'Mẫu A · Bỏ qua')
    await click(p, 'Hôm nay')
    await click(p, '08:00 · 28/12')
    await click(p, 'Tiếp tục thanh toán')
    await click(p, 'Xác nhận đặt lịch')
    await see(p, 'Đã gửi yêu cầu đặt lịch')
    await Promise.all(pages.map((page) => page.reload()))
    await click(d, 'Ca làm và nghỉ phép')
    await click(d, 'Xin nghỉ')
    for (const [label, value] of [
      ['Từ ngày', '2026-12-28'],
      ['Đến hết ngày', '2026-12-28'],
      ['Lượt đầu', '08:00'],
      ['Lượt cuối', '08:00'],
    ])
      await d.getByLabel(label, { exact: true }).fill(value)
    await click(d, 'Gửi yêu cầu nghỉ')
    await click(a, 'Điều phối lịch')
    await see(a, 'Duyệt nghỉ và đóng ca')
    await shot(a, 'leave')
    await click(a, 'Duyệt nghỉ và đóng ca')
    await click(a, 'Chờ xếp lại')
    await click(a, '08:30 · 28/12/2026')
    await click(a, 'Gửi giờ thay thế')
    await click(p, /^Chờ xếp lại · MC-/)
    await see(p, 'Đổi sang 08:30 · 28/12/2026')
    await shot(p, 'replacement')
    await click(p, 'Đổi sang 08:30 · 28/12/2026')
    await see(p, '08:30 · 30 phút')
    await Promise.all([d.reload(), p.reload()])
    await click(p, 'Đợi giờ trống')
    await click(p, 'Buổi tối')
    await click(p, 'Đăng ký đợi giờ')
    await see(p, 'Rời danh sách chờ')
    await click(d, 'Ca làm và nghỉ phép')
    await click(d, 'Mẫu tuần')
    await click(d, 'T3')
    await click(d, '18:00')
    await click(d, 'Áp dụng lịch tuần')
    await see(p, 'Nhận giờ và xem phí')
    await shot(p, 'offer')
    await click(p, 'Nhận giờ và xem phí')
    await click(p, 'Xác nhận đặt lịch')
    await see(p, 'Đã gửi yêu cầu đặt lịch')
    await click(p, 'Về trang chủ')
    await click(p, 'Tài khoản')
    const version = require('../mobile/app.json').expo.version
    await see(p, 'MediCare+ · Phiên bản ' + version)
    await click(p, 'Giới thiệu ứng dụng')
    await see(p, 'Phiên bản thử nghiệm ' + version)
    assert.deepEqual(errors, [])
    console.log(
      'Web sample, checkin, call, skip, requeue, reconnect, draft recovery, citations, results, reminders, follow-up, shift replacement, weekly shifts, waitlist passed',
    )
  } catch (e) {
    if (!process.argv.includes('--access'))
      for (const p of pages) console.log((await p.locator('body').innerText()).slice(0, 670))
    console.log(errors)
    throw e
  } finally {
    await b.close()
  }
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => {
    server.kill('SIGTERM')
  })
