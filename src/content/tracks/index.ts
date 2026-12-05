import type { Unit } from '../types.ts'
import { APP_ID } from '../../app.ts'
import { CULTURE } from './culture.ts'
import { COUPLES } from './couples.ts'
import { CULTURE_IT } from '../../courses/begociao/culture.ts'
import { STUDY_IT } from '../../courses/begociao/study.ts'

/**
 * Extra tracks next to the A1–B2 path. Their units are always open (adding one never locks anyone's
 * progress) and are not part of the level tests. PersianMeow has Culture and For couples; Bego Ciao has its
 * own Italian Culture track (src/courses/begociao/culture.ts) and Study and live in Italy (study.ts).
 */
export interface Track {
  id: 'culture' | 'couples' | 'study'
  /** English UI string (translated with t()). */
  name: string
  blurb: string
  fa: string
  tr: string
  units: Unit[]
}

export const TRACKS: Track[] = APP_ID === 'persianmeow'
  ? [
      { id: 'culture', name: 'Culture', fa: 'فرهنگ', tr: 'farhang', units: CULTURE,
        blurb: 'Nowruz and the haft-sin, tea and tahdig, ta\'ârof at the door and at the table, Yalda night.' },
      { id: 'couples', name: 'For couples', fa: 'برای زوج‌ها', tr: 'barâ-ye zowj-hâ', units: COUPLES,
        blurb: 'Meeting your partner\'s family: greeting elders, to or shomâ, compliments to the cook, saying goodbye.' },
    ]
  : [
      { id: 'culture', name: 'Culture', fa: 'Cultura', tr: 'کولتورا', units: CULTURE_IT,
        blurb: 'Coffee at the bar, Italian holidays and greetings, the courses of a meal and table manners, gestures, dialects and regions.' },
      { id: 'study', name: 'Study and live in Italy', fa: 'Vivere e studiare in Italia', tr: 'ویوِره اِ ستودیاره این ایتالیا', units: STUDY_IT,
        blurb: 'Arriving, the university office, the residence permit, tax code, bank and SIM, finding a room, scholarships, the doctor and student life.' },
    ]

export const TRACK_UNITS: Unit[] = TRACKS.flatMap((t) => t.units)
export const trackOf = (u: Unit) => TRACKS.find((t) => t.units.includes(u))
