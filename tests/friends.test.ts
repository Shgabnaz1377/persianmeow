import { beforeEach, describe, expect, it, vi } from 'vitest'

// A stand-in for the Supabase client, so the tests can fail every call the way a server without the SQL does.
const rpc = vi.fn()
const update = vi.fn()
vi.mock('@/lib/account.ts', () => ({
  account: { enabled: true, user: { id: 'me', email: '', anon: false }, lastSync: 0 },
  supabase: () => ({ rpc, from: () => ({ update: (row: object) => ({ eq: () => update(row) }) }) }),
}))

const { t } = await import('@/i18n/index.ts')
const { CODE_LEN, follow, formatCode, friends, inviteLink, loadMyCode, parseFriendCode, previewCode, refreshFriends, setVisible, unfollow } =
  await import('@/lib/friends.ts')

describe('friend codes', () => {
  it('reads a code however it was typed or pasted', () => {
    expect(parseFriendCode('ABCD2345')).toBe('ABCD2345')
    expect(parseFriendCode('abcd-2345')).toBe('ABCD2345')
    expect(parseFriendCode('  abcd 2345 ')).toBe('ABCD2345')
    expect(parseFriendCode('https://shgabnaz1377.github.io/persianmeow/#/friend/abcd2345')).toBe('ABCD2345')
    expect(parseFriendCode('Learn with me! https://x.example/#/friend/ABCD-2345?x=1')).toBe('ABCD2345')
  })
  it('refuses what cannot be a code', () => {
    expect(parseFriendCode('')).toBeNull()
    expect(parseFriendCode('ABC')).toBeNull()
    expect(parseFriendCode('ABCD23456')).toBeNull()
    expect(parseFriendCode('ABCD0001')).toBeNull() // 0 and 1 are never used (they look like O and I)
    expect(parseFriendCode('ABCDEFGI')).toBeNull()
    expect(parseFriendCode('#/friend/%E0%A4%A')).toBeNull()
    expect(parseFriendCode('ABCD234é')).toBeNull()
  })
  it('shows and links a code', () => {
    expect(CODE_LEN).toBe(8)
    expect(formatCode('ABCD2345')).toBe('ABCD-2345')
    expect(inviteLink('ABCD2345', 'https://a.example/app/')).toBe('https://a.example/app/#/friend/ABCD2345')
    expect(inviteLink('ABCD2345', 'https://a.example/app')).toBe('https://a.example/app/#/friend/ABCD2345')
    expect(parseFriendCode(inviteLink('ABCD2345'))).toBe('ABCD2345')
  })
})

describe('friends on a server without the friends SQL', () => {
  const notThere = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.my_friend_code in the schema cache' } }
  beforeEach(() => {
    rpc.mockReset()
    update.mockReset()
    Object.assign(friends, { available: null, code: '', visible: true, list: [], listLoaded: false, error: '' })
  })

  it('stays hidden and quiet', async () => {
    rpc.mockResolvedValue(notThere)
    await loadMyCode()
    expect(friends.available).toBe(false)
    expect(friends.error).toBe('')
    rpc.mockClear()
    await refreshFriends()
    expect(rpc).not.toHaveBeenCalled() // known to be missing: no more calls
    expect(await previewCode('ABCD2345')).toBe('unavailable')
  })

  it('says so instead of failing when following or hiding', async () => {
    rpc.mockResolvedValue(notThere)
    expect((await follow('ABCD2345')).error).toBe(t('Friends are not open yet.'))
    expect(await unfollow(3)).toBe(t('Friends are not open yet.'))
    update.mockResolvedValue({ error: { code: '42703', message: 'column "friends_visible" does not exist' } })
    expect(await setVisible(false)).toBe(t('Friends are not open yet.'))
    expect(friends.visible).toBe(true)
  })

  it('shows a short message when the network fails', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Failed to fetch' } })
    await refreshFriends()
    expect(friends.available).toBe(null)
    expect(friends.error).toBe(t('Friends could not be loaded. Try again later.'))
    expect(await previewCode('ABCD2345')).toBe('error')
  })

  it('works once the SQL is there', async () => {
    rpc.mockImplementation(async (fn: string) => {
      if (fn === 'my_friend_code') return { data: [{ code: 'ABCD2345', visible: false }], error: null }
      if (fn === 'friends_board') return { data: [{ fid: 1, nickname: 'Pishi', week_xp: 50, streak: 4, me: false }], error: null }
      if (fn === 'follow_by_code') return { data: 'Pishi', error: null }
      if (fn === 'friend_preview') return { data: [], error: null }
      return { data: null, error: { code: 'P0002', message: 'no learner with this code' } }
    })
    await loadMyCode()
    expect(friends).toMatchObject({ available: true, code: 'ABCD2345', visible: false })
    await refreshFriends()
    expect(friends.list).toHaveLength(1)
    expect(await follow('ABCD2345')).toEqual({ nickname: 'Pishi' })
    expect(await previewCode('ZZZZ2345')).toBeNull()
  })
})
