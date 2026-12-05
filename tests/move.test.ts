import { afterEach, describe, expect, it } from 'vitest'
import { APP } from '@/app.ts'
import { freshProgress, type Progress } from '@/lib/store.ts'
import * as move from '@/lib/move.ts'
import { applyMove, collectMove, decodeMove, encodeMove, hasProgress, moreProgress, validPayload, type KV, type MovePayload } from '@/lib/move.ts'

const PREFIX = APP.storage
const key = (k: string) => `${PREFIX}:${k}`

/** localStorage stand-in. */
function fakeStorage(init: Record<string, string> = {}): KV & { data: Map<string, string> } {
  const data = new Map(Object.entries(init))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  }
}

/** A learner a few weeks in: 30 lessons, 400 review cards, 40 active days. */
function learner(lessons = 30, cards = 400, xp = 1500): Progress {
  const p = freshProgress()
  p.xp = xp
  p.streak = 12
  for (let i = 0; i < lessons; i++) p.done[`a1-unit${Math.floor(i / 6)}/lesson-${i % 6}`] = true
  for (let i = 0; i < cards; i++) p.cards[`a1-unit${i % 12}:word-${i}`] = { box: (i % 5) + 1, due: 20400 + (i % 30), seen: (i % 7) + 1, missed: i % 2 }
  for (let d = 0; d < 40; d++) p.days[20360 + d] = 30 + (d % 20)
  return p
}
const json = (p: Progress) => JSON.stringify(p)
const payloadOf = (keys: MovePayload['keys']): MovePayload => ({ v: 1, app: APP.id, at: 1, keys })

describe('move link: encode and decode', () => {
  it('round-trips compressed and plain', async () => {
    const payload = payloadOf({ v1: json(learner()), 'welcome-seen': '1', owner: 'u-1' })
    const z = await encodeMove(payload)
    const j = await encodeMove(payload, { compress: false })
    expect(z.startsWith('#move=1.z.')).toBe(true)
    expect(j.startsWith('#move=1.j.')).toBe(true)
    expect(await decodeMove(z)).toEqual(payload)
    expect(await decodeMove(j)).toEqual(payload)
    // URL-safe: nothing that a browser would escape or a router would split on.
    expect(z).toMatch(/^#move=1\.z\.[A-Za-z0-9_-]+$/)
  })

  it('also reads the link after an old cached copy of the app routed it to #/move=', async () => {
    const payload = payloadOf({ v1: json(learner()) })
    const z = await encodeMove(payload)
    const routed = '#/' + z.slice(1)
    expect(move.isMoveFragment(routed)).toBe(true)
    expect(await decodeMove(routed)).toEqual(payload)
    expect(move.isMoveFragment('#/moves')).toBe(false)
  })

  it('keeps a typical learner small (well under what any browser takes in a URL)', async () => {
    const p = learner()
    const raw = json(p)
    const z = await encodeMove(payloadOf({ v1: raw }))
    expect(raw.length).toBeGreaterThan(20_000)
    expect(z.length).toBeLessThan(raw.length / 3)
    expect(z.length).toBeLessThan(16_000)
  })

  it('refuses damaged links, other apps’ links and wrong types', async () => {
    const good = payloadOf({ v1: json(learner(2, 5, 40)) })
    const other = { ...good, app: APP.id === 'persianmeow' ? 'begociao' : 'persianmeow' }
    expect(await decodeMove(await encodeMove(other))).toBeNull()
    const z = await encodeMove(good)
    expect(await decodeMove(z.slice(0, -12))).toBeNull()
    expect(await decodeMove('#move=1.z.!!!')).toBeNull()
    expect(await decodeMove('#move=2.j.e30')).toBeNull()
    expect(await decodeMove('#/home')).toBeNull()
    expect(validPayload({ ...good, keys: { v1: 42 } })).toBeNull()
    expect(validPayload({ ...good, keys: { v1: '{"v":2}' } })).toBeNull()
    expect(validPayload({ ...good, keys: { v1: 'not json' } })).toBeNull()
    expect(validPayload([good])).toBeNull()
    expect(validPayload({ ...good, at: 'yesterday' })).toBeNull()
  })

  it('drops keys that are not on the list (the sign-in session never travels)', () => {
    const p = validPayload({ ...payloadOf({ 'welcome-seen': '1' }), keys: { 'welcome-seen': '1', auth: 'secret', 'install-dismissed': '1' } })
    expect(p?.keys).toEqual({ 'welcome-seen': '1' })
  })

  it('collects only the keys that move', () => {
    const kv = fakeStorage({ [key('v1')]: json(learner(1, 1, 10)), [key('auth')]: '{"access_token":"x"}', [key('install-dismissed')]: '1', [key('pron-flag')]: '1', 'other-app:v1': '{}' })
    expect(Object.keys(collectMove(kv).keys).sort()).toEqual(['pron-flag', 'v1'])
  })
})

describe('move import: the merge rule', () => {
  it('measures progress by lessons, then XP, then cards', () => {
    expect(hasProgress(null)).toBe(false)
    expect(hasProgress(json(freshProgress()))).toBe(false)
    expect(hasProgress(json(learner(0, 0, 5)))).toBe(true)
    expect(moreProgress(json(learner(3, 0, 10)), json(learner(2, 50, 900)))).toBe(true)
    expect(moreProgress(json(learner(2, 0, 901)), json(learner(2, 50, 900)))).toBe(true)
    expect(moreProgress(json(learner(2, 10, 900)), json(learner(2, 10, 900)))).toBe(false)
  })

  it('takes the moved progress when this address has none', () => {
    const kv = fakeStorage()
    const incoming = json(learner())
    expect(applyMove(kv, payloadOf({ v1: incoming, 'welcome-seen': '1', owner: 'u-1' }))).toBe('moved')
    expect(kv.getItem(key('v1'))).toBe(incoming)
    expect(kv.getItem(key('welcome-seen'))).toBe('1')
    expect(kv.getItem(key('owner'))).toBe('u-1')
  })

  it('replaces a blank start here, keeping it aside', () => {
    const blank = json(freshProgress())
    const kv = fakeStorage({ [key('v1')]: blank })
    const incoming = json(learner(4, 10, 100))
    expect(applyMove(kv, payloadOf({ v1: incoming }))).toBe('moved')
    expect(kv.getItem(key('v1'))).toBe(incoming)
    expect(JSON.parse(kv.getItem(key('move-backup'))!)).toMatchObject({ kept: 'incoming', data: blank })
  })

  it('keeps the copy with more progress and never throws the other away', () => {
    const more = json(learner(20, 200, 900))
    const less = json(learner(5, 40, 200))
    // This address has more: it stays, the moved copy is saved aside.
    const kv = fakeStorage({ [key('v1')]: more, [key('owner')]: 'u-here' })
    expect(applyMove(kv, payloadOf({ v1: less, owner: 'u-old' }))).toBe('kept')
    expect(kv.getItem(key('v1'))).toBe(more)
    expect(kv.getItem(key('owner'))).toBe('u-here')
    expect(JSON.parse(kv.getItem(key('move-backup'))!)).toMatchObject({ kept: 'local', data: less })
    // The moved copy has more: it is taken, this address's copy is saved aside, the owner follows the progress.
    const kv2 = fakeStorage({ [key('v1')]: less, [key('owner')]: 'u-here' })
    expect(applyMove(kv2, payloadOf({ v1: more }))).toBe('moved')
    expect(kv2.getItem(key('v1'))).toBe(more)
    expect(kv2.getItem(key('owner'))).toBeNull()
    expect(JSON.parse(kv2.getItem(key('move-backup'))!)).toMatchObject({ kept: 'incoming', data: less })
  })

  it('keeps this address on a tie', () => {
    const here = json(learner(5, 40, 200))
    const kv = fakeStorage({ [key('v1')]: here })
    expect(applyMove(kv, payloadOf({ v1: json(learner(5, 40, 200)) }))).toBe('kept')
    expect(kv.getItem(key('v1'))).toBe(here)
  })

  it('only adds the small settings this address does not have yet', () => {
    const kv = fakeStorage({ [key('pron-flag')]: '0' })
    applyMove(kv, payloadOf({ 'pron-flag': '1', 'instagram-welcome': 'hidden' }))
    expect(kv.getItem(key('pron-flag'))).toBe('0')
    expect(kv.getItem(key('instagram-welcome'))).toBe('hidden')
  })
})

describe('move import at start (captureMove, takeMove)', () => {
  const g = globalThis as unknown as Record<string, unknown>
  afterEach(() => {
    for (const k of ['location', 'history', 'localStorage', 'sessionStorage', 'window']) delete g[k]
  })

  /** A page opened at `hash`: the link is taken out of the address bar, then imported. */
  async function start(hash: string, kv: KV, hostname = 'persianmeow.shabnazghaffari.com') {
    const loc = { hash, hostname, pathname: '/', search: '' }
    const urls: string[] = []
    const session = fakeStorage()
    g.location = loc
    g.history = { state: null, replaceState: (_s: unknown, _t: string, url: string) => { urls.push(url); loc.hash = url.slice(url.indexOf('#')) } }
    g.localStorage = kv
    g.sessionStorage = session
    const taken = move.captureMove()
    const outcome = taken ? await move.takeMove(taken) : null
    return { loc, urls, taken, outcome, note: move.takeMoveResult() }
  }

  it('takes the link out of the address bar, imports it and leaves a note for after the reload', async () => {
    const kv = fakeStorage()
    const incoming = json(learner(3, 5, 60))
    const link = await encodeMove(payloadOf({ v1: incoming }))
    const r = await start(link, kv)
    expect(r.taken).toBe(link)
    expect(r.urls).toEqual(['/#/'])
    expect(r.loc.hash).toBe('#/')
    expect(kv.getItem(key('v1'))).toBe(incoming)
    expect(r.outcome).toBe('moved')
    expect(r.note).toBe('moved')
    // The note is read once.
    expect(move.takeMoveResult()).toBeNull()
  })

  it('says so when the link is damaged, and writes nothing', async () => {
    const kv = fakeStorage()
    const r = await start('#move=1.z.AAAA', kv)
    expect(r.loc.hash).toBe('#/')
    expect(kv.data.size).toBe(0)
    expect(r.note).toBe('failed')
  })

  it('never imports on the old address, and leaves ordinary links alone', async () => {
    const kv = fakeStorage()
    const r = await start(await encodeMove(payloadOf({ v1: json(learner()) })), kv, move.OLD_HOST)
    expect(r.outcome).toBeNull()
    expect(kv.data.size).toBe(0)
    const plain = await start('#/practice', kv)
    expect(plain.taken).toBeNull()
    expect(plain.urls).toEqual([])
  })

  it('does nothing outside a browser (no address)', () => {
    expect(move.pendingMove).toBeNull()
  })
})
