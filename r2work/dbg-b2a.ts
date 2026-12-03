import { readFileSync } from 'node:fs'
import { vocalize } from '../src/lib/vocalize.ts'
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(readFileSync(f, 'utf8'))
  d.reading2.paragraphs.forEach((p: any, i: number) => {
    if (vocalize(p.fa, p.tr)) return
    const fw = p.fa.split(/\s+/), tw = p.tr.split(/\s+/)
    for (let n = 1; n <= Math.max(fw.length, tw.length); n++) {
      if (!vocalize(fw.slice(0, n).join(' '), tw.slice(0, n).join(' '))) {
        console.log(`${f.replace(/.*\//,'')} ¶${i+1} breaks at word ${n}: fa=[${fw.slice(n-2,n+1).join(' ')}] tr=[${tw.slice(n-2,n+1).join(' ')}]  (fa ${fw.length} / tr ${tw.length} words)`)
        break
      }
    }
  })
}
