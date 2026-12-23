import { randomBytes } from 'node:crypto'
import { digest, verify, rows, one } from './db.mjs'
import { team, sessionHash } from './hosting.mjs'

// A failed login should also incur the password check for an unknown identifier.
const missing = digest(randomBytes(32).toString('hex'))
const normalize = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')
const accountEmail = /^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i
const password = (value) => (typeof value === 'string' && value.length <= 240 ? value.trim() : '')
const compactPhone = (value) => value.replace(/[ ().-]/g, '')
export function phoneValue(value, check) {
  const phone = compactPhone(normalize(value))
  check(!phone || /^\+?\d{9,15}$/.test(phone), 'Số điện thoại cần từ 9 đến 15 chữ số.', 400)
  return phone
}
function newPassword(b, check) {
  const pass = password(b.password)
  check(
    pass.length >= 8 && pass === b.password,
    'Mật khẩu cần 8–240 ký tự, không có khoảng trắng ở hai đầu.',
    400,
  )
  return pass
}

async function issue(u, site) {
  const token = (site.id === 1 ? '' : 'site' + site.id + '.') + randomBytes(32).toString('hex')
  await rows('insert into sessions(token,owner) values($1,$2)', sessionHash(token), u.id)
  return { token, role: u.role }
}
export async function authenticate(op, b, site, check) {
  const identity = normalize(b.email)
  check(identity && identity.length <= 240, 'Nhập email hoặc số điện thoại.', 400)
  if (op === 'login') {
    const byEmail = identity.includes('@')
    const u = byEmail
      ? await one('select * from accounts where email=$1 and active', identity)
      : await one(
          "select * from accounts where (phone=$1 or phone=$2) and phone<>'' and active order by (phone=$1) desc limit 1",
          identity,
          compactPhone(identity),
        )
    const matches = verify(password(b.password), u?.password || missing)
    check(u && matches, 'Thông tin đăng nhập chưa đúng. Kiểm tra lại cơ sở, tài khoản và mật khẩu.', 400)
    return issue(u, site)
  }
  check(accountEmail.test(identity), 'Nhập địa chỉ email hợp lệ.', 400)
  const pass = newPassword(b, check)
  if (op === 'register') {
    check(!b.role || b.role === 'patient', 'Chỉ bệnh nhân có thể tự đăng ký.', 403)
    const name = typeof b.name === 'string' ? b.name.trim() : ''
    check(name && name.length <= 80, 'Nhập họ và tên, tối đa 80 ký tự.', 400)
    const phone = phoneValue(b.phone, check)
    const u = await one(
      "insert into accounts(name,email,phone,role,password) values($1,$2,$3,'patient',$4) on conflict do nothing returning id,role",
      name,
      identity,
      phone,
      digest(pass),
    )
    check(u, 'Email hoặc số điện thoại đã được dùng tại cơ sở này. Hãy đăng nhập hoặc kiểm tra lại.', 409)
    return issue(u, site)
  }
  const key = normalize(b.recovery).replace(/[\s-]/g, '')
  check(/^[a-f0-9]{32}$/.test(key), 'Nhập đủ 32 ký tự của mã khôi phục.', 400)
  // Consuming the recovery key and revoking all old sessions are one transaction.
  const user = await one(
    'update accounts set password=$1,recovery_hash=null where active and email=$2 and recovery_hash=$3 returning id',
    digest(pass),
    identity,
    sessionHash('recovery:' + key),
  )
  check(user, 'Không thể đặt lại mật khẩu. Kiểm tra email, cơ sở và mã khôi phục.', 400)
  await rows('delete from sessions where owner=$1', user.id)
  return {}
}
export async function changeAccess(op, b, u, token, check) {
  const old = await one('select password from accounts where id=$1 for update', u.id)
  check(verify(password(b.old), old.password), 'Mật khẩu hiện tại chưa đúng.', 400)
  if (op === 'makeRecovery') {
    const code = randomBytes(16).toString('hex')
    await rows('update accounts set recovery_hash=$1 where id=$2', sessionHash('recovery:' + code), u.id)
    return { recovery: code.match(/.{8}/g).join('-').toUpperCase() }
  }
  const pass = newPassword(b, check)
  if (op === 'initializeSample') {
    // Only provision the original shared fixture while it still has its inaccessible seed hash.
    check(
      (team || !process.env.DATABASE_URL || process.env.SEED_DEMO === '1') &&
        u.role === 'admin' &&
        u.info.level === 'Super admin' &&
        u.site.id === 1,
    )
    const sample = await one(
      `update accounts set password=$1 where email='patient@medicare.test' and role='patient' and active
   and password=(select password from accounts where email='binh@medicare.test' and role='patient') returning id`,
      digest(pass),
    )
    check(sample, 'Tài khoản đã có mật khẩu riêng.', 409)
    await rows('delete from sessions where owner=$1', sample.id)
    return {}
  }
  check(pass !== password(b.old), 'Mật khẩu mới cần khác mật khẩu hiện tại.', 400)
  await rows('update accounts set password=$1,recovery_hash=null where id=$2', digest(pass), u.id)
  await rows('delete from sessions where owner=$1 and token<>$2', u.id, sessionHash(token))
  return {}
}

// Bound both per-address bursts and repeated failures against a single login.
// In-process buckets are suitable for the current single Render service.
export function accessLimits() {
  const buckets = new Map()
  const sweep = () => {
    for (const [key, entry] of buckets) if (entry.until <= Date.now()) buckets.delete(key)
  }
  setInterval(sweep, 60000).unref()
  function take(key, max, ms) {
    let entry = buckets.get(key)
    if (!entry || entry.until <= Date.now()) {
      if (buckets.size >= 20000) return null
      entry = { until: Date.now() + ms, count: 0 }
      buckets.set(key, entry)
    }
    if (entry.count >= max) return null
    entry.count++
    return entry
  }
  return (req, res, next) => {
    const op = req.params.op
    if (
      ![
        'login',
        'register',
        'reset',
        'makeRecovery',
        'password',
        'initializeSample',
        'siteDirectory',
        'previewPass',
        'acceptPass',
      ].includes(op)
    )
      return next()
    const deny = (seconds) =>
      res
        .set('Retry-After', String(seconds))
        .status(429)
        .json({ error: 'Quá nhiều yêu cầu. Hãy thử lại sau ' + (seconds === 60 ? '1 phút.' : '10 phút.') })
    const ip = req.ip
    const group = ['previewPass', 'acceptPass'].includes(op)
      ? 'desk'
      : op === 'siteDirectory'
        ? 'directory'
        : 'auth'
    if (!take(group + ':' + ip, 40, 60000)) return deny(60)
    if (op === 'register' && !take('signup:' + ip, 10, 600000)) return deny(600)
    if (['login', 'reset', 'makeRecovery', 'password', 'initializeSample'].includes(op)) {
      const publicForm = op === 'login' || op === 'reset'
      const id = publicForm ? normalize(req.body?.email) : ''
      const target = id ? (id.includes('@') ? id : compactPhone(id)) : req.get('authorization') || ''
      const bucket = take(
        sessionHash(JSON.stringify([ip, op, publicForm ? normalize(req.body?.site) || 'dn' : '', target])),
        6,
        600000,
      )
      if (!bucket) return deny(600)
      res.once('finish', () => {
        if (res.statusCode === 200) bucket.count = 0
      })
    }
    next()
  }
}
