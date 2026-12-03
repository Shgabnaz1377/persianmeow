import { chromium } from 'playwright'
const [,, file, out, w = '2414', h = '1220'] = process.argv
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } })
await p.goto('file:///' + file.replace(/\\/g, '/')); await p.waitForTimeout(300); await p.screenshot({ path: out, fullPage: true }); await b.close()
