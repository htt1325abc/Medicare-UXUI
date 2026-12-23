// Upgrade a disposable, on-disk V4.0 clinic. Never use the working database.
import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const v44 = process.argv.includes('--v44')
const reference = v44 ? 'fe3f880' : 'fbbc4dd'
const base = fileURLToPath(new URL('.', import.meta.url))
const dir = await mkdtemp(join(tmpdir(), 'medicare-upgrade-'))
const env = { ...process.env, MED_DB: join(dir, 'clinic'), DATABASE_URL: '', RENDER: 'false', TEAM_DEMO: '0' }
try {
  for (const file of ['schema.sql', 'db.mjs', 'hosting.mjs']) {
    await writeFile(
      join(dir, file),
      execFileSync('git', ['show', reference + ':server/' + file], { cwd: base }),
    )
  }
  await symlink(join(base, 'node_modules'), join(dir, 'node_modules'), 'dir')
  function phase(cwd, script) {
    const result = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
     import {setup,db,rows,one,transaction} from './db.mjs'
     import {sessionHash} from './hosting.mjs'
     await setup()
     ${script}
     console.log(JSON.stringify(await rows("select id,slot,status,patient,fee,payment from appointments order by id")))
     await db.close()
   `,
      ],
      { cwd, env, encoding: 'utf8' },
    )
    return JSON.parse(result)
  }
  const legacy = phase(
    dir,
    `
  await rows("insert into reviews(owner,score,content) values(1,5,'old-app-feedback')")
  await rows('insert into sessions(token,owner) values($1,1)',sessionHash('existing-local-session'))
 `,
  )
  const upgraded = phase(
    base,
    `
  import {service} from './service.mjs'
  import assert from 'node:assert/strict'
  const call=(op,b,token)=>transaction(()=>service(op,b,token))
  const data=await call('data',{},'existing-local-session')
  assert.equal(data.me.site.code,'DN')
  assert.equal(data.reviews[0].appointment,null)
  assert.equal(data.doctors[0].reviewCount,0)
  assert.equal(data.results.length,1)
  const a=await call('login',{email:'admin@medicare.test',password:'Medicare2026!'})
  await call('createSite',{code:'QA',name:'QA clinic',address:'Test address',manager:'QA',email:'qa@example.test',password:'TestClinic!'},a.token)
  const b=await call('login',{site:'QA',email:'qa@example.test',password:'TestClinic!'})
  await call('openCash',{amount:50000},b.token)
  await call('review',{id:5,score:4},'existing-local-session')
 `,
  )
  assert.deepEqual(legacy, upgraded)
  const restarted = phase(
    base,
    `
  import {service} from './service.mjs'
  import assert from 'node:assert/strict'
  const call=(op,b,token)=>transaction(()=>service(op,b,token))
  const b=await call('login',{site:'QA',email:'qa@example.test',password:'TestClinic!'})
  const branch=await call('data',{},b.token)
  assert.equal(branch.appointments.length,0)
  assert.equal(Number(branch.ledger.shifts[0].opening),50000)
  const primary=await call('data',{},'existing-local-session')
  assert.equal(primary.doctors[0].rating,4)
  assert.equal(primary.reviews.length,2)
 `,
  )
  assert.deepEqual(restarted, legacy)
  console.log(
    (v44 ? 'V4.4' : 'V4.0') +
      ' disk upgrade, appointments, previous session, app feedback, branch and ledger restart passed',
  )
} finally {
  await rm(dir, { recursive: true, force: true })
}
