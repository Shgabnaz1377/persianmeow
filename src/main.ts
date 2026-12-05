// Fonts are served from this site, not Google Fonts, so no visitor data goes to Google (GDPR).
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/vazirmatn/400.css'
import '@fontsource/vazirmatn/500.css'
import '@fontsource/vazirmatn/700.css'
import './styles/base.css'
import { takeMove } from './lib/move.ts'

// Learners coming from the old address bring their progress in the link (#move=…): import it before the app
// starts, since the store and the router read storage and the address as soon as they load (lib/move.ts).
void takeMove().catch(() => {}).then(() => import('./boot.ts'))
