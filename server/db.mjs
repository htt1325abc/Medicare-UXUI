import { team, postgresConfig } from './hosting.mjs'
import { AsyncLocalStorage } from 'node:async_hooks'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { readFile, mkdir, realpath } from 'node:fs/promises'
import { createServer } from 'node:net'
import { createHash, scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'
export const digest = (s, salt = randomBytes(16).toString('hex')) =>
  salt + ':' + scryptSync(s, salt, 32).toString('hex')
export const verify = (s, h) => timingSafeEqual(Buffer.from(digest(s, h.split(':')[0])), Buffer.from(h))
export const today = (n = 0) => new Date(Date.now() + 7 * 3600000 + n * 86400000).toISOString().slice(0, 10)
export const clock = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(11, 16)
const localPath = process.env.MED_DB || new URL('./data', import.meta.url).pathname
// Linux abstract sockets disappear even after an unclean process exit. Never open a second
// embedded Postgres against the same directory, including CLI scripts importing this module.
if (!process.env.DATABASE_URL && !localPath.includes('://') && process.platform === 'linux') {
  await mkdir(localPath, { recursive: true })
  const canonical = await realpath(localPath)
  const lock = createServer((socket) => socket.end())
  await new Promise((resolve, reject) => {
    lock.once('error', (err) =>
      reject(
        err.code === 'EADDRINUSE' ? new Error('PGlite đang chạy. Dùng API hoặc chọn MED_DB riêng.') : err,
      ),
    )
    lock.listen('\0medicare-' + createHash('sha256').update(canonical).digest('hex'), resolve)
  })
  lock.unref()
}
export const db = process.env.DATABASE_URL
  ? new pg.Pool({
      ...postgresConfig(process.env.DATABASE_URL),
      max: 1,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 60000,
    })
  : new PGlite(localPath)
if (db instanceof pg.Pool)
  db.on('error', (err) => console.warn('Idle PostgreSQL connection closed', err.code))
const scope = new AsyncLocalStorage()
export const rows = async (query, ...args) => (await (scope.getStore() || db).query(query, args)).rows
export const one = async (...args) => (await rows(...args))[0]
let queue = Promise.resolve()
export function transaction(fn) {
  const run = queue.then(async () => {
    const pgClient = db instanceof pg.Pool ? await db.connect() : null
    const client = pgClient || db
    let broken = false
    try {
      await client.query('BEGIN')
      const result = await scope.run(client, fn)
      await client.query('COMMIT')
      return result
    } catch (e) {
      try {
        await client.query('ROLLBACK')
      } catch {
        broken = true
      }
      throw e
    } finally {
      pgClient?.release(broken)
    }
  })
  queue = run.catch(() => {})
  return run
}
export const schedule = [
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
]
// The registry lives in the original schema. Branch schemas never fall back to it.
// Only server-issued positive numeric IDs can become part of an SQL identifier.
export const registry = (team ? 'medicare' : 'public') + '.clinic_sites'
function schemaName(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid facility')
  return id === 1 ? (team ? 'medicare' : 'public') : 'medicare_branch_' + id
}
export async function selectSchema(id) {
  if (!scope.getStore()) throw Error('Facility selection requires a transaction')
  await rows('SET LOCAL search_path TO ' + schemaName(id))
}
export async function initBranch(id, create = false) {
  const name = schemaName(id)
  if (create) await rows('CREATE SCHEMA ' + name)
  await rows('REVOKE ALL ON SCHEMA ' + name + ' FROM PUBLIC')
  await selectSchema(id)
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
  if (db.exec) await db.exec(sql)
  else await scope.getStore().query(sql)
  await ensureRooms()
}
export async function setup() {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
  if (db.exec) await db.exec(sql)
  else
    await transaction(async () => {
      if (team) {
        await rows('SELECT pg_advisory_xact_lock(431033)')
        await rows('CREATE SCHEMA IF NOT EXISTS medicare')
        await rows('REVOKE ALL ON SCHEMA medicare FROM PUBLIC')
      }
      await scope.getStore().query(sql)
    })
  await transaction(async () => {
    if (team) await rows('SELECT pg_advisory_xact_lock(431033)')
    await rows(
      'CREATE TABLE IF NOT EXISTS ' +
        registry +
        ' (id serial PRIMARY KEY,code text UNIQUE NOT NULL,name text NOT NULL,address text NOT NULL,active boolean NOT NULL DEFAULT true,version int NOT NULL DEFAULT 1)',
    )
    await rows('ALTER TABLE ' + registry + ' ENABLE ROW LEVEL SECURITY')
    await rows(
      'insert into ' +
        registry +
        "(code,name,address) select 'DN','Bệnh viện Đà Nẵng','124 Hải Phòng, Đà Nẵng' where not exists(select 1 from " +
        registry +
        ' where id=1) on conflict do nothing',
    )
    await ensureRooms()
  })
  for (const { id } of await rows('select id from ' + registry + ' where id>1 order by id')) {
    await transaction(() => initBranch(id))
  }
  if (process.env.DATABASE_URL && !team && process.env.SEED_DEMO !== '1') return
  await transaction(async () => {
    if (team) await rows('SELECT pg_advisory_xact_lock(431033)')
    if ((await one('select count(*) n from accounts')).n > 0) return
    const pwd = digest(team ? randomBytes(32).toString('hex') : 'Medicare2026!')
    for (const [i, n] of [
      'Nguyễn Thảo Ly',
      'Nguyễn Văn Minh',
      'Quản trị viên',
      'Trần Thị Lan',
      'Lê Quốc Hưng',
      'Phạm Ngọc Mai',
      'Trần Văn Bình',
      'Lê Hoàng Nam',
      'Phạm Thị Hoa',
      'Võ Minh An',
      'Nguyễn Thu Hà',
    ].entries()) {
      const username = ['patient', 'doctor', 'admin', 'lan', 'hung', 'mai', 'binh', 'nam', 'hoa', 'an', 'ha'][
        i
      ]
      const role = i === 2 ? 'admin' : [1, 3, 4, 5, 9, 10].includes(i) ? 'doctor' : 'patient'
      await rows(
        'insert into accounts(name,email,phone,role,password,info) values($1,$2,$3,$4,$5,$6)',
        n,
        username + '@medicare.test',
        '09000000' + String(i).padStart(2, '0'),
        role,
        pwd,
        JSON.stringify(
          role === 'admin'
            ? { level: 'Super admin' }
            : role === 'patient'
              ? { dob: '1997-04-09', gender: 'Nữ' }
              : {},
        ),
      )
    }
    for (const n of [
      'Nội khoa',
      'Nhi khoa',
      'Da liễu',
      'Tim mạch',
      'Ngoại khoa',
      'Sản phụ khoa',
      'Tai mũi họng',
      'Răng hàm mặt',
    ])
      await rows('insert into specialties(name) values($1)', n)
    for (const [id, sp, years, photo] of [
      [2, 1, 12, 1],
      [4, 2, 12, 2],
      [5, 4, 9, 3],
      [6, 3, 8, 4],
      [10, 5, 10, 5],
      [11, 6, 7, 6],
    ]) {
      await rows(
        'insert into doctors(id,specialty,years,fee,photo,rating) values($1,$2,$3,$4,$5,$6)',
        id,
        sp,
        years,
        sp === 1 ? 200000 : 250000,
        photo,
        years === 12 ? 4.9 : 4.8,
      )
    }
    await ensureRooms()
    await rows(
      'insert into slots(doctor,day,hour) select id,days,hours from doctors cross join unnest($1::text[]) days cross join unnest($2::text[]) hours',
      Array.from({ length: 15 }, (_, i) => today(i)),
      schedule,
    )
    for (const [n, h, p, status, symptoms] of [
      [1, '10:00', 1, 'confirmed', 'Khám định kỳ'],
      [1, '09:00', 7, 'pending', 'Tái khám'],
      [0, '14:00', 8, 'pending', 'Khám tổng quát'],
      [0, '15:30', 9, 'confirmed', 'Tái khám'],
      [-5, '10:30', 1, 'completed', 'Khám định kỳ'],
    ]) {
      const { id } = await one(
        'insert into slots(doctor,day,hour) values(2,$1,$2) on conflict(doctor,day,hour) do update set enabled=true returning id',
        today(n),
        h,
      )
      const a = await one(
        'insert into appointments(slot,patient,booked_by,status,fee,symptoms,payment) values($1,$2,$2,$3,200000,$4,$5) returning id',
        id,
        p,
        status,
        symptoms,
        n < 0 ? 'paid' : 'unpaid',
      )
      if (n < 0)
        await rows(
          'insert into encounters(appointment,diagnosis,notes,drugs) values($1,$2,$3,$4)',
          a.id,
          'Khám sức khỏe định kỳ',
          'Đã ghi nhận kết quả khám. Bệnh nhân muốn sắp xếp lịch vào buổi sáng. Đã hẹn kiểm tra lại theo lịch.',
          JSON.stringify([{ name: 'Thuốc mẫu A', dose: 'Theo hướng dẫn đã ký của bác sĩ' }]),
        )
    }
    await rows(
      "insert into messages(sender,recipient,content) values(1,2,'Chào bác sĩ, tôi muốn hỏi về lịch tái khám.'),(2,1,'Chào Ly, bạn có thể xem lịch trong mục Lịch hẹn nhé.')",
    )
    await rows(
      "insert into notifications(owner,title,body,appointment) values(1,'Lịch khám đã xác nhận','Bạn có lịch khám với BS. Nguyễn Văn Minh.',1),(2,'Lịch hẹn mới','Có lịch hẹn đang chờ bạn xác nhận.',2),(3,'Yêu cầu đặt lịch','Có lịch hẹn mới cần xử lý.',2)",
    )
    await rows("insert into promos(code,percent) values('KHAMMOI20',20)")
    await rows(
      "insert into personal(owner,kind,content) values(1,'metric',$1),(1,'metric',$2)",
      JSON.stringify({ name: 'Cân nặng', value: '52', day: today(-2) }),
      JSON.stringify({ name: 'Cân nặng', value: '52.5', day: today() }),
    )
  })
}

export async function ensureRooms() {
  await rows(`insert into rooms(code,name,doctor)
    select code,'Phòng khám '||code,id from (
      select id,case id when 2 then 'A' when 4 then 'B' when 5 then 'C' else 'D'||id end as code
      from doctors d where not exists(select 1 from rooms r where r.doctor=d.id)) missing
    order by id on conflict(code) do nothing`)
  await rows(
    'update slots s set room_id=r.id from rooms r where s.room_id is null and s.doctor=r.doctor and r.active',
  )
}
