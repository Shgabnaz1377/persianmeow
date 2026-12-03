import { APP_ID } from '@/app.ts'
import type { DictEntry } from './entry.ts'

/**
 * This app's dictionary, loaded on demand so it stays out of the main bundle: Persian → English in PersianMeow
 * (./index.ts), Italian → Persian in Bego Ciao (src/courses/begociao/dictionary/). Each is its own chunk.
 */
export async function loadDictionary(): Promise<DictEntry[]> {
  if (APP_ID === 'begociao') return (await import('@/courses/begociao/dictionary/index.ts')).BEGO_DICTIONARY
  return (await import('./index.ts')).DICTIONARY
}
