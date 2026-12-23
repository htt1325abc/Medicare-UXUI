import { one, rows, digest, initBranch, selectSchema, registry } from './db.mjs'

export const tokenSite = (token) => Number(/^(?:staff\.)?site(\d+)\./.exec(token)?.[1] || 1)
export const listSites = (all = false) =>
  rows(
    'select id,code,name,address,active,version from ' +
      registry +
      (all ? '' : ' where active') +
      ' order by id',
  )
export async function chooseSite(value, check, session = false) {
  const site = session
    ? await one('select * from ' + registry + ' where id=$1 and active', value)
    : await one(
        'select * from ' + registry + ' where code=$1 and active',
        String(value || 'DN')
          .trim()
          .toUpperCase(),
      )
  check(site, 'Cơ sở không tồn tại hoặc đã tạm ngừng.', session ? 401 : 400)
  await selectSchema(site.id)
  return site
}
export async function manageSite(op, b, user, check) {
  check(user.site.id === 1 && user.role === 'admin' && user.info.level === 'Super admin')
  const name = String(b.name || '').trim(),
    address = String(b.address || '').trim()
  if (op !== 'toggleSite')
    check(name && name.length <= 90 && address && address.length <= 180, 'Nhập tên và địa chỉ cơ sở.', 400)
  if (op === 'createSite') {
    const code = String(b.code || '')
      .trim()
      .toUpperCase()
    const email = String(b.email || '')
        .trim()
        .toLowerCase(),
      password = String(b.password || '').trim()
    const manager = String(b.manager || '').trim()
    check(/^[A-Z][A-Z0-9]{1,11}$/.test(code), 'Mã cơ sở gồm 2–12 chữ và số, bắt đầu bằng chữ.', 400)
    check(
      manager &&
        manager.length <= 80 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
        email.length <= 200 &&
        password.length >= 8 &&
        password.length <= 240,
      'Kiểm tra tên quản trị, email và mật khẩu từ 8 ký tự.',
      400,
    )
    const site = await one(
      'insert into ' + registry + '(code,name,address) values($1,$2,$3) on conflict do nothing returning id',
      code,
      name,
      address,
    )
    check(site, 'Mã cơ sở đã được dùng.', 409)
    const specialties = await rows('select name from specialties where active order by id')
    await initBranch(site.id, true)
    await rows(
      "insert into accounts(name,email,password,role,info) values($1,$2,$3,'admin',$4)",
      manager,
      email,
      digest(password),
      JSON.stringify({ level: 'Super admin' }),
    )
    for (const item of specialties) await rows('insert into specialties(name) values($1)', item.name)
    return site
  }
  check(Number.isInteger(b.id) && Number.isInteger(b.version), 'Thiếu phiên bản cơ sở.', 400)
  const site = await one('select * from ' + registry + ' where id=$1 for update', b.id)
  check(site && site.version === b.version, 'Thông tin đã thay đổi. Hãy mở lại cơ sở.', 409)
  if (op === 'toggleSite') {
    check(site.id !== 1, 'Không thể tắt cơ sở trung tâm.', 403)
    await rows('update ' + registry + ' set active=not active,version=version+1 where id=$1', site.id)
    if (site.active) {
      await selectSchema(site.id)
      await rows('delete from sessions')
    }
  } else {
    await rows(
      'update ' + registry + ' set name=$1,address=$2,version=version+1 where id=$3',
      name,
      address,
      site.id,
    )
  }
  return { id: site.id }
}
