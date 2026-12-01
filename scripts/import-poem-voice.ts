// Brings a person's poem recordings into the app: <dir>/<poem id>-<line>.webm (from the poem recorder) become
// public/audio/<key>.mp3 for that line, trimmed and levelled, marked "person" in the manifest so the generator
// never replaces them. Usage: node scripts/import-poem-voice.ts <dir>
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { POEMS } from '../src/content/music.ts'
import { clipKey } from '../src/content/voices.ts'

const dir = process.argv[2]
if (!dir) throw new Error('Usage: node scripts/import-poem-voice.ts <folder with the .webm recordings>')
const MANIFEST = 'src/content/audio-manifest.json'
const INDEX = 'src/content/audio-index.json'
const manifest: Record<string, string> = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const index = new Set<string>(JSON.parse(readFileSync(INDEX, 'utf8')))

let done = 0
const missing: string[] = []
for (const p of POEMS) {
  p.lines.forEach((l, n) => {
    const src = `${dir}/${p.id}-${n + 1}.webm`
    if (!existsSync(src)) return void missing.push(src)
    // The narrator's key and the women's-voice key: the learner hears the recording whichever voice is chosen.
    const keys = [clipKey(l.fa), clipKey(l.fa, 'f')]
    const out = `public/audio/${keys[0]}.mp3`
    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', src,
      '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25,areverse,loudnorm=I=-18:TP=-2',
      '-ar', '24000', '-ac', '1', '-b:a', '48k', out,
    ])
    for (const k of keys) {
      if (k !== keys[0]) writeFileSync(`public/audio/${k}.mp3`, readFileSync(out))
      manifest[k] = 'person'
      index.add(k)
    }
    done++
  })
}
const lines = Object.keys(manifest).sort().map((k) => `${JSON.stringify(k)}:${JSON.stringify(manifest[k])}`)
writeFileSync(MANIFEST, `{\n${lines.join(',\n')}\n}\n`)
writeFileSync(INDEX, JSON.stringify([...index].sort()) + '\n')
console.log(`${done} lines imported${missing.length ? `, ${missing.length} missing:\n${missing.join('\n')}` : ''}`)
