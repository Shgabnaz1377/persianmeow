/**
 * The cast of this app: who speaks the dialogues, their faces and their drawings.
 * - PersianMeow: the 26 Persian characters (src/content/castPersian.ts, SVGs in public/characters/).
 * - Bego Ciao: the 21 characters of the Bego Ciao bible (src/courses/begociao/cast.ts, WebPs in public-begociao/cast/);
 *   the dialogues keep their speaker names and each name is given a face from that cast.
 * APP_ID is a build-time constant, so each build only carries its own cast (scripts/check-bego-brand.mjs checks it).
 */
import { APP_ID } from '../app.ts'
import { PERSIAN_CAST, PERSIAN_CAST_BY_NAME } from './castPersian.ts'
import { BEGO_CAST, BEGO_FACES, begoAvatarUrl, begoFaceUrl, begoWaveUrl } from '../courses/begociao/cast.ts'
import type { Gender, VoiceId } from './speakers.ts'

export interface CastMember {
  name: string
  id: string
  gender: Gender
  /** The designer's description of the character. */
  role: string
  /** The name in Persian script. */
  fa: string
  /** The name in Finglish, as the course writes it (Bego Ciao: the name as written in Italian). */
  tr: string
  /** Bego Ciao: the role, and who they are, in Persian (the Characters page). */
  roleFa?: string
  about?: string
}

export const CAST: readonly CastMember[] = APP_ID === 'begociao' ? BEGO_CAST : PERSIAN_CAST

/** By name (PersianMeow's speakers are cast members; Bego Ciao's by character name, e.g. for the Characters page). */
export const CAST_BY_NAME: ReadonlyMap<string, CastMember> = APP_ID === 'begociao' ? new Map(BEGO_CAST.map((c) => [c.name, c])) : PERSIAN_CAST_BY_NAME
const BEGO_BY_ID: ReadonlyMap<string, CastMember> = new Map(APP_ID === 'begociao' ? BEGO_CAST.map((c) => [c.id, c]) : [])

/** Bego Ciao: the face of a dialogue speaker; a role said by men and women alike takes the gender of its voice. */
function begoMember(name: string, voice?: VoiceId): CastMember | undefined {
  const face = BEGO_FACES[name]
  if (!face) return undefined
  return BEGO_BY_ID.get(typeof face === 'string' ? face : face[voice?.startsWith('m') ? 'm' : 'f'])
}

/**
 * The cast member whose face goes with a speaker name (and voice, for Bego Ciao's roles), or undefined.
 * In PersianMeow the speaker is the cast member of that name.
 */
export const castMember = (name: string, voice?: VoiceId): CastMember | undefined =>
  APP_ID === 'begociao' ? begoMember(name, voice) : PERSIAN_CAST_BY_NAME.get(name)

export type Mood = 'idle' | 'happy' | 'sad' | 'confused' | 'shock'

/** URLs of a character's drawings, relative to the app's base (pass import.meta.env.BASE_URL). */
export const faceUrl = (base: string, id: string, mood: Mood = 'idle', talking = false) =>
  APP_ID === 'begociao' ? begoFaceUrl(base, id, mood, talking) : `${base}characters/${id}_${mood}${talking ? '_talk' : ''}.svg`
/** Waving hello. */
export const waveUrl = (base: string, id: string) =>
  APP_ID === 'begociao' ? begoWaveUrl(base, id) : `${base}characters/${id}_happy_wave.svg`
export const avatarUrl = (base: string, id: string) =>
  APP_ID === 'begociao' ? begoAvatarUrl(base, id) : `${base}characters/${id}_avatar.png`
