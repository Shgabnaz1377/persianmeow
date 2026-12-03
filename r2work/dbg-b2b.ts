import { vocalize } from '../src/lib/vocalize.ts'
const [fa, ...trs] = process.argv.slice(2)
for (const t of trs) console.log(t, '=>', vocalize(fa, t) ?? 'FAIL')
