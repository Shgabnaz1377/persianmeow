import { beforeEach, describe, expect, it, vi } from 'vitest'

// A stand-in for the Supabase client (as in friends.test.ts): rpc() and the table calls the classes code makes.
const rpc = vi.fn()
const table = vi.fn()
const user = { id: 'me', email: '', anon: false }
const account = { enabled: true, ready: true, user: user as null | typeof user, lastSync: 0 }
function chain(name: string) {
  // Every builder step records itself; awaiting the chain asks table() for the result.
  const calls: unknown[][] = []
  const q: Record<string, unknown> = {}
  for (const step of ['select', 'insert', 'update', 'delete', 'eq', 'order']) {
    q[step] = (...args: unknown[]) => { calls.push([step, ...args]); return q }
  }
  q.then = (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(table(name, calls)).then(ok, bad)
  return q
}
vi.mock('@/lib/account.ts', () => ({ account, supabase: () => ({ rpc, from: chain }) }))

const { t } = await import('@/i18n/index.ts')
const { LEVELS, lessonsOf, wordByKey } = await import('@/content/course.ts')
const { APP } = await import('@/app.ts')
const {
  activeLabel, addHomework, classProgress, classes, createClass, daysSinceActive, homeworkItems, homeworkProgress, homeworkToShow,
  joinClass, joinLink, joinState, leaveClass, levelSummary, loadMyClasses, parseClassCode, previewClass, removeMember, setArchived,
  weakWords,
} = await import('@/lib/classes.ts')

const unit = LEVELS[0].units[0]
const lessons = lessonsOf(unit).filter((l) => !l.extra)
const allDone = Object.fromEntries(lessons.map((l) => [l.key, true]))

describe('class codes and links', () => {
  it('reads a code however it was typed or pasted', () => {
    expect(parseClassCode('ABC234')).toBe('ABC234')
    expect(parseClassCode(' abc-234 ')).toBe('ABC234')
    expect(parseClassCode('Join my class! https://x.example/app/#/join/abc234?x=1')).toBe('ABC234')
  })
  it('refuses what cannot be a code', () => {
    expect(parseClassCode('')).toBeNull()
    expect(parseClassCode('ABC23')).toBeNull()
    expect(parseClassCode('ABC2345')).toBeNull()
    expect(parseClassCode('ABC201')).toBeNull() // 0 and 1 are never used
    expect(parseClassCode('#/join/%E0%A4%A')).toBeNull()
  })
  it('makes a join link that reads back', () => {
    expect(joinLink('ABC234', 'https://a.example/app/')).toBe('https://a.example/app/#/join/ABC234')
    expect(parseClassCode(joinLink('ABC234'))).toBe('ABC234')
  })
})

describe('homework', () => {
  it('ticks a unit once every lesson in it is done, and a single lesson on its own', () => {
    const one = lessons[0].key
    expect(homeworkItems([unit.id, one, 'no-such-unit', 42], {}).map((i) => [i.item, i.done])).toEqual([[unit.id, false], [one, false]])
    expect(homeworkProgress([unit.id, one], { [one]: true })).toMatchObject({ done: 1, total: 2, complete: false })
    expect(homeworkProgress([unit.id, one], allDone)).toMatchObject({ done: 2, total: 2, complete: true })
    expect(homeworkProgress('nonsense', allDone)).toMatchObject({ total: 0, complete: false })
  })
  it('shows open lists, and finished ones only until their due date', () => {
    const hw = (id: number, due: string | null) => ({ id, class_id: 'c', items: [unit.id], due, created_at: '' })
    const list = [hw(1, null), hw(2, '2026-12-10'), hw(3, '2026-12-01')]
    expect(homeworkToShow(list, {}, '2026-12-03').map((x) => x.h.id)).toEqual([1, 2, 3])
    expect(homeworkToShow(list, allDone, '2026-12-03').map((x) => x.h.id)).toEqual([2])
  })
})

describe('the class page numbers', () => {
  it('counts units and lessons per level', () => {
    const first = levelSummary(allDone)[0]
    expect(first.level).toBe(LEVELS[0].level)
    expect(first.unitsDone).toBe(1)
    expect(first.lessonsDone).toBe(lessons.length)
    expect(levelSummary({}).every((l) => l.lessonsDone === 0 && l.unitsDone === 0)).toBe(true)
  })
  it('shows most-missed words as words, skipping keys it does not know', () => {
    const [key, ref] = [...wordByKey.entries()][0]
    expect(weakWords([{ key, missed: 3 }, { key: 'gone', missed: 9 }, null])).toEqual([{ fa: ref.word.fa, en: ref.word.en, missed: 3 }])
    expect(weakWords('x')).toEqual([])
  })
  it('says when a student was last active', () => {
    expect(daysSinceActive({ last_day: 100, last_seen: null }, 103)).toBe(3)
    expect(daysSinceActive({ last_day: 0, last_seen: null }, 103)).toBeNull()
    expect([activeLabel(null), activeLabel(0), activeLabel(1), activeLabel(4)])
      .toEqual([t('never'), t('today'), t('yesterday'), t('{n} days ago', { n: 4 })])
  })
})

describe('the join page', () => {
  const look = { class_name: 'Tuesdays', teacher_name: 'Sara', member: false, mine: false }
  it('asks for an account first, and a guest to save their progress', () => {
    expect(joinState({ enabled: false, ready: true, user: null }, 'ABC234', look, false)).toBe('off')
    expect(joinState({ enabled: true, ready: true, user: null }, null, look, false)).toBe('bad-code')
    expect(joinState({ enabled: true, ready: false, user: null }, 'ABC234', look, false)).toBe('checking')
    expect(joinState({ enabled: true, ready: true, user: null }, 'ABC234', look, false)).toBe('signed-out')
    expect(joinState({ enabled: true, ready: true, user: { anon: true } }, 'ABC234', look, false)).toBe('guest')
  })
  it('then shows the class, or why it cannot be joined', () => {
    const a = { enabled: true, ready: true, user: { anon: false } }
    expect(joinState(a, 'ABC234', look, false)).toBe('ready')
    expect(joinState(a, 'ABC234', { ...look, member: true }, false)).toBe('member')
    expect(joinState(a, 'ABC234', { ...look, mine: true }, false)).toBe('own')
    expect(joinState(a, 'ABC234', null, false)).toBe('none')
    expect(joinState(a, 'ABC234', 'unavailable', false)).toBe('unavailable')
    expect(joinState(a, 'ABC234', look, true)).toBe('joined')
  })
})

describe('talking to the server', () => {
  beforeEach(() => {
    rpc.mockReset()
    table.mockReset()
    account.user = { ...user }
    Object.assign(classes, { available: null, mine: [], homework: [], loaded: false })
  })

  it('stays hidden and quiet when the classes SQL has not run', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.student_classes in the schema cache' } })
    await loadMyClasses()
    expect(classes.available).toBe(false)
    expect(classes.loaded).toBe(false)
    rpc.mockClear()
    await loadMyClasses()
    expect(rpc).not.toHaveBeenCalled()
    expect(await previewClass('ABC234')).toBe('unavailable')
  })

  it('never loads classes for a name-only guest', async () => {
    account.user = { ...user, anon: true }
    await loadMyClasses()
    expect(rpc).not.toHaveBeenCalled()
  })

  it("loads a student's classes and homework for this app", async () => {
    rpc.mockImplementation(async (fn: string, args: object) => {
      expect(args).toEqual({ app: APP.id })
      if (fn === 'student_classes') return { data: [{ class_id: 'c1', class_name: 'Tuesdays', teacher_name: 'Sara', joined_at: '' }], error: null }
      return { data: [{ id: 7, class_id: 'c1', class_name: 'Tuesdays', teacher_name: 'Sara', items: [unit.id], due: null, created_at: '' }], error: null }
    })
    await loadMyClasses()
    expect(classes.available).toBe(true)
    expect(classes.mine.map((c) => c.class_id)).toEqual(['c1'])
    expect(classes.homework.map((h) => h.id)).toEqual([7])
  })

  it('creates a class through the rpc, and checks the name first', async () => {
    expect((await createClass('   ')).error).toBe(t('Give the class a name of up to 60 characters.'))
    expect(rpc).not.toHaveBeenCalled()
    rpc.mockResolvedValue({ data: [{ id: 'c1', code: 'ABC234' }], error: null })
    expect(await createClass(' Tuesdays ')).toEqual({ id: 'c1', code: 'ABC234' })
    expect(rpc).toHaveBeenCalledWith('create_class', { name: 'Tuesdays', app: APP.id })
    rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'saved account needed' } })
    expect((await createClass('Tuesdays')).error).toBe(t('Save your progress with an email or Google first.'))
  })

  it('joins by code and explains the server refusals', async () => {
    rpc.mockResolvedValue({ data: [{ class_id: 'c1', class_name: 'Tuesdays', teacher_name: 'Sara' }], error: null })
    expect(await joinClass('ABC234')).toEqual({})
    expect(rpc).toHaveBeenCalledWith('join_class', { code: 'ABC234', app: APP.id })
    rpc.mockResolvedValue({ data: null, error: { code: 'P0002', message: 'no class with this code' } })
    expect((await joinClass('ABC234')).error).toBe(t('No class has this code. Ask your teacher for the link again.'))
    rpc.mockResolvedValue({ data: null, error: { code: '54000', message: 'class is full' } })
    expect((await joinClass('ABC234')).error).toBe(t('This class is full.'))
  })

  it('reads student progress only through class_progress()', async () => {
    rpc.mockResolvedValue({ data: [{ user_id: 'u1', name: 'Ali' }], error: null })
    const r = await classProgress('c1')
    expect(r.rows.map((x) => x.user_id)).toEqual(['u1'])
    expect(rpc).toHaveBeenCalledWith('class_progress', expect.objectContaining({ cid: 'c1' }))
    expect(table).not.toHaveBeenCalledWith('progress', expect.anything())
    rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'not allowed' } })
    expect((await classProgress('c1')).error).toBe(t('You cannot do this.'))
  })

  it('lets a student leave, a teacher remove a student, and archive a class', async () => {
    table.mockResolvedValue({ error: null })
    Object.assign(classes, { mine: [{ class_id: 'c1' }, { class_id: 'c2' }], homework: [{ id: 1, class_id: 'c1' }] })
    expect(await leaveClass('c1')).toBeNull()
    expect(table).toHaveBeenLastCalledWith('class_members', [['delete'], ['eq', 'class_id', 'c1'], ['eq', 'user_id', 'me']])
    expect(classes.mine.map((c) => c.class_id)).toEqual(['c2'])
    expect(classes.homework).toEqual([])
    expect(await removeMember('c2', 'u9')).toBeNull()
    expect(table).toHaveBeenLastCalledWith('class_members', [['delete'], ['eq', 'class_id', 'c2'], ['eq', 'user_id', 'u9']])
    expect(classes.mine.map((c) => c.class_id)).toEqual(['c2']) // someone else's removal leaves my list alone
    expect(await setArchived('c2', true)).toBeNull()
    expect(table).toHaveBeenLastCalledWith('classes', [['update', { archived: true }], ['eq', 'id', 'c2']])
  })

  it('checks homework before sending it', async () => {
    expect(await addHomework('c1', [], null)).toBe(t('Pick at least one unit or lesson.'))
    expect(await addHomework('c1', Array.from({ length: 41 }, () => unit.id), null)).toBe(t('Pick at most 40 units or lessons.'))
    expect(table).not.toHaveBeenCalled()
    table.mockResolvedValue({ error: null })
    expect(await addHomework('c1', [unit.id], '')).toBeNull()
    expect(table).toHaveBeenLastCalledWith('homework', [['insert', { class_id: 'c1', items: [unit.id], due: null }]])
  })

  it('needs a signed-in learner', async () => {
    account.user = null
    expect((await createClass('Tuesdays')).error).toBe(t('You are not signed in.'))
    expect(await leaveClass('c1')).toBe(t('You are not signed in.'))
    expect(await previewClass('ABC234')).toBe('error')
  })
})
