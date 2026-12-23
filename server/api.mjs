import { team } from './hosting.mjs'
import { advanceOffers } from './shifts.mjs'
import express from 'express'
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import { listSites, tokenSite } from './sites.mjs'
import { setup, transaction, one, db, selectSchema } from './db.mjs'
import { service, identify } from './service.mjs'
import { fileURLToPath } from 'node:url'
await setup()
const app = express(),
  server = createServer(app),
  ws = new WebSocketServer({
    server,
    path: '/updates',
    maxPayload: 80000,
    verifyClient: ({ origin, req }) => !team || origin === 'https://' + req.headers.host,
  })
const dist = fileURLToPath(new URL('../mobile/dist', import.meta.url))
app.disable('x-powered-by')
if (team) {
  app.set('trust proxy', 1)
  app.use((req, res, next) => {
    res.set({
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
    next()
  })
  const attempts = new Map()
  setInterval(() => attempts.clear(), 60000).unref()
  app.use(
    [
      '/api/login',
      '/api/teamLogin',
      '/api/register',
      '/api/siteDirectory',
      '/api/previewPass',
      '/api/acceptPass',
    ],
    (req, res, next) => {
      const n = (attempts.get(req.ip) || 0) + 1
      if (n > 40) return res.status(429).json({ error: 'Hãy thử lại sau một phút.' })
      attempts.set(req.ip, n)
      next()
    },
  )
}
app.get('/healthz', async (req, res) => {
  try {
    await one('select id from accounts limit 1')
    res.json({ status: 'ok' })
  } catch {
    res.status(503).json({ status: 'unavailable' })
  }
})
app.use('/api', (req, res, next) => {
  const origin = req.get('origin')
  if (
    origin &&
    origin !== 'https://' + req.get('host') &&
    (team ||
      (origin !== 'http://' + req.get('host') &&
        !/^http:\/\/(localhost|127\.0\.0\.1):808[1-9]$/.test(origin)))
  )
    return res.sendStatus(403)
  if (origin)
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    })
  res.set('Cache-Control', 'no-store')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.post('/api/doctor', express.json({ limit: '7mb' }))
app.use('/api', express.json({ limit: '3mb' }))
app.use((err, req, res, next) =>
  res.status(err.status === 413 ? 413 : 400).json({ error: 'Dữ liệu không hợp lệ.' }),
)
app.post('/api/:op', async (req, res) => {
  try {
    const op = req.params.op
    const token = req.get('authorization')?.replace(/^Bearer /, '') || ''
    const result = await transaction(() => service(op, req.body || {}, token))
    res.json(result)
    if (
      ![
        'data',
        'siteDirectory',
        'register',
        'tables',
        'summary',
        'file',
        'doctorPhoto',
        'previewPass',
        'issuePass',
        'login',
        'teamLogin',
        'logout',
        'otp',
      ].includes(op)
    ) {
      refreshSite(tokenSite(token))
      if (['editSite', 'toggleSite'].includes(op) && result.id !== 1) refreshSite(result.id)
    }
  } catch (e) {
    if (e.code === '23505')
      return res
        .status(409)
        .json({ error: 'Dữ liệu bị trùng. Hãy kiểm tra tài khoản hoặc chọn khung giờ khác.' })
    if (!e.status) console.warn(req.params.op, e.code, team ? e.name : e.message)
    res.status(e.status || 400).json({ error: e.status ? e.message : 'Kiểm tra dữ liệu rồi thử lại.' })
  }
})
function refreshSite(id) {
  for (const c of ws.clients) if (c.user?.site.id === id && c.readyState === 1) c.send('refresh')
}
ws.on('connection', (socket) => {
  const timeout = setTimeout(() => {
    if (!socket.user) socket.terminate()
  }, 15000)
  socket.once('close', () => clearTimeout(timeout))
  socket.on('error', () => socket.terminate())
  socket.on('message', async (raw) => {
    try {
      const m = JSON.parse(raw)
      if (m.token) {
        if (socket.token || typeof m.token !== 'string') return socket.close()
        socket.token = m.token
        socket.user = await transaction(() => identify(m.token))
        return
      }
      const u = await transaction(async () => {
        const sender = await identify(socket.token || '')
        const contact = await one(
          'select id from messages where (sender=$1 and recipient=$2) or (sender=$2 and recipient=$1) limit 1',
          sender.id,
          m.to,
        )
        return contact ? sender : null
      })
      if (!u) return
      for (const other of ws.clients)
        if (other.user?.site.id === u.site.id && other.user.id === m.to && other.readyState === 1) {
          await transaction(() => identify(other.token))
          other.send(JSON.stringify({ signal: m.signal, from: u.id }))
        }
    } catch {
      socket.close()
    }
  })
})
async function sweep() {
  const sites = await transaction(() => listSites())
  for (const site of sites) {
    const changed = await transaction(async () => {
      await selectSchema(site.id)
      return advanceOffers()
    })
    if (changed) refreshSite(site.id)
  }
}
await sweep()
const timer = setInterval(async () => {
  try {
    await sweep()
  } catch (err) {
    console.warn('waitlist', err.code)
  }
}, 10000)
timer.unref()
app.use(express.static(dist))
app.get('/', (req, res) => res.sendFile(dist + '/index.html'))
server.listen(
  Number(process.env.PORT || 4310),
  process.env.HOST || (process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1'),
  () => console.log('MediCare+ ready', server.address()),
)

async function shutdown() {
  clearInterval(timer)
  for (const socket of ws.clients) socket.terminate()
  server.close(async () => {
    await transaction(async () => {})
    if (db.close) await db.close()
    else await db.end()
  })
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
