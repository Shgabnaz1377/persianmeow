import { APP } from '../../app.ts'
import { dialogueVoices, type VoiceId } from '../speakers.ts'
import type { Unit } from '../types.ts'
import type { ListeningPiece } from './types.ts'
import { LISTENING_A2 } from './a2.ts'
import { LISTENING_B1 } from './b1.ts'
import { LISTENING_B2 } from './b2.ts'

export type { ListeningPiece, ListeningTr, ListeningQuestion, KeyPhrase } from './types.ts'

/** Every real-speed listening piece, A2 → B2. PersianMeow only: Bego Ciao has none. */
export const LISTENING: ListeningPiece[] = APP.id === 'persianmeow' ? [...LISTENING_A2, ...LISTENING_B1, ...LISTENING_B2] : []
export const LISTENING_LEVELS = ['A2', 'B1', 'B2'] as const
export const listeningById = new Map(LISTENING.map((p) => [p.id, p]))

/** Each speaker's voice, given as in a dialogue (src/content/speakers.ts): two women are f and f2. */
export const listeningVoices = (p: ListeningPiece): Map<string, VoiceId> =>
  dialogueVoices({ id: p.id, dialogue: p.lines } as Unit)

/** Saved in Progress.done when a piece is finished: 'listening/a2-taxi'. */
export const listeningDoneKey = (id: string) => `listening/${id}`
