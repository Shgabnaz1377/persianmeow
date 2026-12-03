// Renders every letter's strokes over a naskh glyph: node .tref/ref.ts [letters|all] [font] [size]
import { writeFileSync } from 'node:fs'
import { TRACE_LETTERS, ROAD, DOT_R } from '../src/content/tracing.ts'
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : ''
const font = process.argv[3] ?? 'Sakkal Majalla'
const size = Number(process.argv[4] ?? 330)
const C = ['#e33', '#36c', '#3a3', '#c3c']
const cells = TRACE_LETTERS.filter((l) => !only || only.includes(l.fa)).map((l) => {
  const roads = l.strokes.map((s) => `<path d="${s}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="${ROAD}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const lines = l.strokes.map((s, i) => {
    const m = s.match(/M\s*([\d.-]+)[ ,]+([\d.-]+)/)!
    return `<path d="${s}" fill="none" stroke="${C[i]}" stroke-width="3" marker-end="url(#ar)"/><circle cx="${m[1]}" cy="${m[2]}" r="6" fill="${C[i]}"/>`
  }).join('')
  const dots = l.dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${DOT_R}" fill="#fff" fill-opacity=".7" stroke="#888"/><text x="${x}" y="${y + 5}" font-size="14" text-anchor="middle">${i + 1}</text>`).join('')
  return `<svg width="300" height="300" viewBox="0 0 300 300" style="background:#fdf6ee"><defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e33"/></marker></defs>
<line x1="0" x2="300" y1="190" y2="190" stroke="#fbb"/>
${font !== 'none' ? `<text x="150" y="190" text-anchor="middle" font-size="${size}" font-family="${font}" fill="#0003">${l.fa}</text>` : ''}
${roads}${lines}${dots}<text x="6" y="292" font-size="30" font-family="${font}">${l.fa}</text></svg>`
})
writeFileSync(new URL('./ref.html', import.meta.url), `<!doctype html><meta charset=utf-8><body style="margin:0"><div style="display:grid;grid-template-columns:repeat(8,300px);gap:2px;width:2414px">${cells.join('')}</div>`)
