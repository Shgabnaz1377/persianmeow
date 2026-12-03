import { B1 } from '../src/content/b1.ts'
import { B2 } from '../src/content/b2.ts'
for (const u of [...B1, ...B2]) console.log(`${u.id} | ${u.title} | reading: ${u.reading?.title} (${u.reading?.paragraphs.length}p, ${u.reading?.paragraphs.map(p=>p.fa.split(/\s+/).length).reduce((a,b)=>a+b,0)}w) | r2: ${u.reading2?.title ?? '-'}`)
