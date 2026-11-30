<script setup lang="ts">
import { computed, ref } from 'vue'
import { CAST, avatarUrl, faceUrl, type CastMember, type Mood } from '@/content/cast.ts'
import { P } from '@/lib/store.ts'
import BottomSheet from '@/components/BottomSheet.vue'
import { t } from '@/i18n/index.ts'

/** Characters: everyone who speaks in the dialogues, with their name in Persian and their moods. */
const base = import.meta.env.BASE_URL

/** Who each character is: their family, their friends and what they teach (the character bible, as on Instagram). */
const ABOUT: Record<string, { en: string; it: string }> = {
  kourosh: { en: 'The grandpa and storyteller, named after Cyrus the Great. Married to Ziba for fifty years; father of Babak and Khorshid. He teaches culture: Hafez, Yalda night, Nowruz and the old stories.', it: 'Il nonno che racconta storie, come Ciro il Grande. Sposato con Ziba da cinquant’anni, padre di Babak e Khorshid. Insegna la cultura: Hafez, la notte di Yalda, il Nowruz e le storie antiche.' },
  ziba: { en: 'Everyone’s Maman Ziba: Kourosh’s wife, mother of Babak and Khorshid. The grandchildren eat at her house every Friday. She teaches food and Persian hospitality.', it: 'La Maman Ziba di tutti: moglie di Kourosh, madre di Babak e Khorshid. I nipoti pranzano da lei ogni venerdì. Insegna la cucina e l’ospitalità persiana.' },
  babak: { en: 'The dad: Sara and Aria’s father, Khorshid’s big brother. Loves tea, backgammon and very long stories. He teaches daily life: the bazaar, the taxi, the tea house.', it: 'Il papà di Sara e Aria, fratello maggiore di Khorshid. Ama il tè, il backgammon e le storie lunghissime. Insegna la vita di tutti i giorni: il bazar, il taxi, la sala da tè.' },
  khorshid: { en: 'Your Persian coach. Kourosh and Ziba’s daughter, Dariush’s wife, mum of Hasti and Arshia, aunt of Sara and Aria. Her name means “sun”.', it: 'La tua coach di persiano. Figlia di Kourosh e Ziba, moglie di Dariush, mamma di Hasti e Arshia, zia di Sara e Aria. Il suo nome significa “sole”.' },
  dariush: { en: 'The rock ’n’ roll dad: Khorshid’s husband, father of Hasti and Arshia, and he still thinks he’s twenty. He teaches the words you hear in songs and films.', it: 'Il papà rock: marito di Khorshid, padre di Hasti e Arshia, e pensa ancora di avere vent’anni. Insegna le parole delle canzoni e dei film.' },
  sara: { en: 'Babak’s daughter and Aria’s big sister. She studies in Tehran and lives with Roya and Saba. She teaches how real Iranians talk. Her name means “pure”.', it: 'Figlia di Babak e sorella maggiore di Aria. Studia a Teheran e vive con Roya e Saba. Insegna come parlano davvero gli iraniani. Il suo nome significa “pura”.' },
  aria: { en: 'Babak’s son, who grew up in Italy: a beginner, like you. Venus’s boyfriend. He makes the mistakes first, so you don’t have to.', it: 'Figlio di Babak, cresciuto in Italia: un principiante, come te. Fidanzato di Venus. Fa gli errori per primo, così tu non devi farli.' },
  venus: { en: 'An Italian learning Persian, like you, and Aria’s girlfriend. Grandma Ziba only speaks Persian with her.', it: 'Un’italiana che impara il persiano, come te, fidanzata di Aria. Nonna Ziba le parla solo in persiano.' },
  hasti: { en: 'Khorshid’s daughter, Sara’s cousin and bestie, Fara’s best friend. She teaches slang, texting and how to sound cool. Her name means “existence”.', it: 'Figlia di Khorshid, cugina e migliore amica di Sara, amica del cuore di Fara. Insegna lo slang, i messaggi e come sembrare cool. Il suo nome significa “esistenza”.' },
  arshia: { en: 'Hasti’s little brother and Aseman’s boyfriend. Loves football, video games and Persian rap: he teaches the Persian young people really speak.', it: 'Fratello minore di Hasti e fidanzato di Aseman. Ama il calcio, i videogiochi e il rap persiano: insegna il persiano che parlano davvero i giovani.' },
  aseman: { en: 'A singer, Arshia’s girlfriend, leader of a band with Nika and Tara. She teaches Persian with songs. Her name means “sky”.', it: 'Cantante, fidanzata di Arshia, guida una band con Nika e Tara. Insegna il persiano con le canzoni. Il suo nome significa “cielo”.' },
  nika: { en: 'The metal girl of Tehran: electric guitar in Aseman’s band. Black clothes, black coffee, loud music. She teaches the words you need at a concert.', it: 'La metallara di Teheran: chitarra elettrica nella band di Aseman. Vestiti neri, caffè nero, musica a tutto volume. Insegna le parole per un concerto.' },
  tara: { en: 'Drummer in Aseman’s band and a graphic-design student, with pink hair. She teaches style, colours and hair.', it: 'Batterista nella band di Aseman e studentessa di grafica, con i capelli rosa. Insegna lo stile, i colori e i capelli.' },
  arash: { en: 'Named after the archer of the Persian myths. Leila’s fiancé and Ali’s best friend since school. He teaches you to survive Tehran: food, directions, traffic.', it: 'Ha il nome dell’arciere dei miti persiani. Fidanzato di Leila e migliore amico di Ali dai tempi della scuola. Ti insegna a sopravvivere a Teheran: cibo, indicazioni, traffico.' },
  leila: { en: 'A teacher, engaged to Arash (the wedding is next spring). She teaches grammar the fun way, and yes, she checks your homework. Her name means “night”.', it: 'Insegnante, fidanzata di Arash (le nozze sono la prossima primavera). Insegna la grammatica in modo divertente, e sì, corregge i compiti. Il suo nome significa “notte”.' },
  sasan: { en: 'Artemis’s husband: they just got married. He works in the bazaar and knows every trick to get a discount: shopping, bargaining and ta’ârof.', it: 'Marito di Artemis: si sono appena sposati. Lavora al bazar e conosce ogni trucco per lo sconto: acquisti, contrattazione e ta’ârof.' },
  artemis: { en: 'Sasan’s wife, named after a brave Persian queen and admiral, and the one who really bargains in the family. She teaches colours, clothes and feelings.', it: 'Moglie di Sasan, con il nome di una coraggiosa regina e ammiraglia persiana: è lei che contratta davvero in famiglia. Insegna i colori, i vestiti e le emozioni.' },
  ali: { en: 'From Sanandaj in Kurdistan. Arash’s best friend and Darya’s boyfriend, and the best Kurdish dancer. He shows you the accents and cultures of Iran.', it: 'Di Sanandaj, nel Kurdistan. Migliore amico di Arash e fidanzato di Darya, e il miglior ballerino curdo. Ti mostra gli accenti e le culture dell’Iran.' },
  darya: { en: 'From Rasht in the green north, Sahel’s big sister and Ali’s girlfriend. She teaches nature, weather and northern food. Her name means “sea”.', it: 'Di Rasht, nel nord verde, sorella maggiore di Sahel e fidanzata di Ali. Insegna la natura, il tempo e la cucina del nord. Il suo nome significa “mare”.' },
  sahel: { en: 'From Rasht, Darya’s little sister: together they are the sea and the shore. She loves trains and road trips, and teaches travel Persian.', it: 'Di Rasht, sorella minore di Darya: insieme sono il mare e la riva. Ama i treni e i viaggi in auto, e insegna il persiano per viaggiare.' },
  fara: { en: 'From Bandar Abbas on the Persian Gulf, Hasti’s best friend from university. She shows you the warm south of Iran.', it: 'Di Bandar Abbas, sul Golfo Persico, migliore amica di Hasti all’università. Ti mostra il caldo sud dell’Iran.' },
  roya: { en: 'Sara and Saba’s roommate in Tehran; they go hiking at weekends. She teaches everyday conversations with friends. Her name means “dream”.', it: 'Coinquilina di Sara e Saba a Teheran; nel fine settimana vanno in montagna. Insegna le conversazioni di tutti i giorni tra amici. Il suo nome significa “sogno”.' },
  saba: { en: 'Sara and Roya’s roommate, who always makes tea at midnight. She teaches words for home, school and everyday life. Her name means “morning breeze”.', it: 'Coinquilina di Sara e Roya, che fa sempre il tè a mezzanotte. Insegna le parole di casa, scuola e vita quotidiana. Il suo nome significa “brezza del mattino”.' },
  yasi: { en: 'Yasaman, but nobody calls her that: a street dancer and rapper from south Tehran, and Arshia’s friend (dance battle every Friday). She teaches real street slang.', it: 'Yasaman, ma nessuno la chiama così: ballerina di strada e rapper del sud di Teheran, amica di Arshia (sfida di ballo ogni venerdì). Insegna il vero slang di strada.' },
  sheyda: { en: 'An illustrator with a tiny café gallery in Tehran, Bahar’s roommate. She teaches art, books and café Persian. Her name means “madly in love”.', it: 'Illustratrice con una piccola galleria-caffè a Teheran, coinquilina di Bahar. Insegna l’arte, i libri e il persiano del caffè. Il suo nome significa “perdutamente innamorata”.' },
  bahar: { en: 'A photographer who skates around Tehran with her camera, Sheyda’s roommate. She shows you modern Tehran: cafés, streets and mountains. Her name means “spring”.', it: 'Fotografa che gira Teheran sullo skate con la macchina fotografica, coinquilina di Sheyda. Ti mostra la Teheran moderna: caffè, strade e montagne. Il suo nome significa “primavera”.' },
}
const about = (c: CastMember) => {
  const a = ABOUT[c.id]
  return a ? (P.settings.lang === 'it' ? a.it : a.en) : ''
}

const MOODS: { mood: Mood; label: string }[] = [
  { mood: 'happy', label: 'Happy' },
  { mood: 'idle', label: 'Calm' },
  { mood: 'confused', label: 'Confused' },
  { mood: 'sad', label: 'Sad' },
  { mood: 'shock', label: 'Shocked' },
]

const women = CAST.filter((c) => c.gender === 'f')
const men = CAST.filter((c) => c.gender === 'm')

const sel = ref<CastMember>(CAST[0])
const mood = ref<Mood | 'wave'>('wave')
const open = ref(false)
function show(c: CastMember) {
  sel.value = c
  mood.value = 'wave'
  open.value = true
}
const big = computed(() => mood.value === 'wave'
  ? `${base}characters/${sel.value.id}_happy_wave.svg`
  : faceUrl(base, sel.value.id, mood.value))
</script>

<template>
  <main class="wrap page cast">
    <h1>{{ t('Characters') }}</h1>
    <p class="muted">{{ t('The people you meet in the dialogues. Tap one to say hello.') }}</p>

    <template v-for="group in [{ title: t('Women'), list: women }, { title: t('Men'), list: men }]" :key="group.title">
      <h2 class="eyebrow">{{ group.title }}</h2>
      <ul class="grid">
        <li v-for="c in group.list" :key="c.id">
          <button type="button" class="card who" @click="show(c)">
            <img :src="avatarUrl(base, c.id)" alt="" width="72" height="72" loading="lazy" />
            <b>{{ c.tr }}</b>
            <span class="fa keep" lang="fa">{{ c.fa }}</span>
          </button>
        </li>
      </ul>
    </template>

    <BottomSheet :open="open" labelledby="cast-title" @close="open = false">
      <div class="one">
        <img class="big" :src="big" alt="" width="220" height="220" />
        <h2 id="cast-title">{{ sel.tr }} · <span class="fa keep" lang="fa">{{ sel.fa }}</span></h2>
        <p>{{ about(sel) }}</p>
        <div class="moods" role="radiogroup" :aria-label="t('Moods')">
          <button type="button" class="chip-btn" role="radio" :aria-checked="mood === 'wave'" :class="{ on: mood === 'wave' }" @click="mood = 'wave'">{{ t('Hello') }}</button>
          <button
            v-for="m in MOODS" :key="m.mood" type="button" class="chip-btn" role="radio"
            :aria-checked="mood === m.mood" :class="{ on: mood === m.mood }" @click="mood = m.mood"
          >
            {{ t(m.label) }}
          </button>
        </div>
      </div>
    </BottomSheet>
  </main>
</template>

<style scoped>
.cast h1 { margin-bottom: 0.25rem; }
.cast h2.eyebrow { margin: 1.25rem 0 0.5rem; }
.grid { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 0.6rem; }
.who { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.7rem 0.4rem; cursor: pointer; font: inherit; color: inherit; }
.who img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; }
.who .fa { font-size: 0.95rem; opacity: 0.8; }
.one { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.5rem; }
.one .big { width: min(220px, 60vw); height: auto; }
.one h2 { margin: 0; }
.one p { margin: 0; }
.moods { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem; margin-top: 0.25rem; }
</style>
