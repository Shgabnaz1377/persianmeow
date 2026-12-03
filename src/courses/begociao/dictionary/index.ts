/**
 * Bego Ciao's dictionary: common Italian words with their Persian meaning, open to every learner whatever
 * their level. Same line format as PersianMeow's (src/content/dictionary/entry.ts), with Bego's meanings:
 *
 *   italian | pronunciation in Persian letters | Persian meaning; other meaning | pos | | example it | example tr | example fa
 *
 * Nouns carry their definite article (la casa, l'amico) so the gender shows. One file per CEFR level, most
 * common first: the level of the file is the level of the word in the "More words" track (src/content/vocab.ts).
 * It holds every word the course units teach plus a core of frequent Italian words. Like PersianMeow's, it is
 * loaded lazily (src/content/dictionary/forApp.ts), and without a recorded clip a word is read by the device voice.
 */
import { parseDictionary, type DictEntry } from '../../../content/dictionary/entry.ts'
import { dictKey } from '../../../content/dictionary/rules.ts'
import a1 from './a1.ts'
import a2 from './a2.ts'
import b1 from './b1.ts'
import b2 from './b2.ts'

/** The topic files, by level (the key is the level, lower-case). */
export const BEGO_DICTIONARY_FILES: Record<'a1' | 'a2' | 'b1' | 'b2', string> = { a1, a2, b1, b2 }

const parsed = Object.entries(BEGO_DICTIONARY_FILES).map(([name, src]) => parseDictionary(src, `${name}.ts`))

/** Lines that could not be read (tests require none). */
export const BEGO_DICTIONARY_ERRORS: string[] = parsed.flatMap((p) => p.errors)

/** Every entry as written, before removing repeats across files. */
export const BEGO_DICTIONARY_ALL: DictEntry[] = parsed.flatMap((p) => p.entries)

/** The dictionary, each Italian + Persian pair once (the first, lowest-level file wins). */
export const BEGO_DICTIONARY: DictEntry[] = (() => {
  const seen = new Set<string>()
  return BEGO_DICTIONARY_ALL.filter((e) => {
    const k = dictKey(e)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
})()
