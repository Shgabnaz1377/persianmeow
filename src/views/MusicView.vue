<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { ARTISTS, POEMS, SONGS, listenUrl, poemListenUrl } from '@/content/music.ts'
import { lang, t } from '@/i18n/index.ts'
import { stopSpeech } from '@/lib/speech.ts'
import AppIcon from '@/components/AppIcon.vue'
import CastSays from '@/components/CastSays.vue'
import FaText from '@/components/FaText.vue'
import SpeakButton from '@/components/SpeakButton.vue'

/**
 * Learn Persian with music, hosted by Aseman (she learned English with songs). Songs: famous pop songs taught
 * through the words of their titles (lyrics are under copyright, so they are never shown), with a link to
 * listen. Sung poems: classical verses, in full.
 */
/**
 * Poem lines are read by a person (manifest "person" clips, scripts/import-poem-voice.ts): the synthetic voice
 * misreads classical poetry even with vowel marks. Set to false to hide the play buttons again.
 */
const POEM_AUDIO = true
const L = <T,>(o: { en: T; it: T }) => (lang() === 'it' ? o.it : o.en)
const tab = ref<'songs' | 'poems'>('songs')

const artistId = ref(ARTISTS[0].id)
const artist = computed(() => ARTISTS.find((a) => a.id === artistId.value)!)
const songs = computed(() => SONGS.filter((s) => s.artist === artistId.value))
const open = ref<string | null>(null)
function pick(id: string) { artistId.value = id; open.value = null }

const pi = ref(0)
const poem = computed(() => POEMS[pi.value])
function nextPoem(d: number) { stopSpeech(); pi.value = (pi.value + d + POEMS.length) % POEMS.length }
onBeforeUnmount(stopSpeech)
</script>

<template>
  <main class="wrap page music">
    <RouterLink :to="{ name: 'practice' }" class="back"><AppIcon name="arrow" /> {{ t('Practice') }}</RouterLink>
    <header>
      <h1>🎵 {{ t('Learn with music') }}</h1>
      <CastSays :name="'Aseman'" size="sm"><p class="intro">{{ t('I learned English with songs, so now I teach Persian with songs! Start with the title: one word or two in each.') }}</p></CastSays>
    </header>

    <div class="tabs" role="tablist">
      <button type="button" role="tab" :aria-selected="tab === 'songs'" :class="{ on: tab === 'songs' }" @click="tab = 'songs'">{{ t('Songs') }}</button>
      <button type="button" role="tab" :aria-selected="tab === 'poems'" :class="{ on: tab === 'poems' }" @click="tab = 'poems'; stopSpeech()">{{ t('Sung poems') }}</button>
    </div>

    <template v-if="tab === 'songs'">
      <div class="artists" role="radiogroup" :aria-label="t('Singer')">
        <button
          v-for="a in ARTISTS" :key="a.id" type="button" role="radio" class="chip-btn"
          :class="{ on: a.id === artistId }" :aria-checked="a.id === artistId" @click="pick(a.id)"
        >
          {{ a.emoji }} {{ a.name }}
        </button>
      </div>
      <p class="small muted about"><b lang="fa" dir="rtl">{{ artist.fa }}</b> · {{ L(artist.about) }}</p>

      <article v-for="s in songs" :key="s.id" class="card song" :class="{ open: open === s.id }">
        <button type="button" class="song-head" :aria-expanded="open === s.id" @click="open = open === s.id ? null : s.id">
          <span class="title">
            <FaText :fa="s.fa" :tr="s.tr" size="lg" keep-tr />
            <span class="meaning">{{ L(s.meaning) }}</span>
          </span>
          <AppIcon name="arrow" class="chev" />
        </button>
        <div v-if="open === s.id" class="song-body">
          <p class="say"><SpeakButton :text="s.fa" :voice="s.voice" /><FaText :fa="s.fa" :tr="s.tr" keep-tr inline /></p>
          <ul v-if="s.words?.length" class="words">
            <li v-for="w in s.words" :key="w.fa">
              <SpeakButton :text="w.fa" />
              <FaText :fa="w.fa" :tr="w.tr" keep-tr inline />
              <span class="muted small">{{ lang() === 'it' ? w.it : w.en }}</span>
            </li>
          </ul>
          <p v-if="s.tip" class="tip small">💡 {{ L(s.tip) }}</p>
          <a class="btn ghost sm listen" :href="listenUrl(artist, s)" target="_blank" rel="noopener noreferrer">
            ▶ {{ t('Listen on YouTube') }}
          </a>
          <p class="muted small">{{ t('While you listen, try to catch these words in the song.') }}</p>
        </div>
      </article>
      <p class="muted small">{{ t('Song lyrics belong to their writers, so we teach the words of the titles and send you to the song itself.') }}</p>
    </template>

    <template v-else>
      <article :key="poem.id" class="card poem">
        <p class="eyebrow">{{ poem.poet.name }} · <span lang="fa" dir="rtl">{{ poem.poet.fa }}</span> · {{ L(poem.when) }}</p>
        <h2>{{ L(poem.title) }}</h2>
        <ol class="lines">
          <li v-for="(l, n) in poem.lines" :key="n">
            <SpeakButton v-if="POEM_AUDIO" :text="l.fa" />
            <div>
              <FaText :fa="l.fa" :tr="l.tr" keep-tr />
              <span class="muted small">{{ lang() === 'it' ? l.it : l.en }}</span>
            </div>
          </li>
        </ol>
        <p class="tip small">💡 {{ L(poem.note) }}</p>
        <a class="btn ghost sm listen" :href="poemListenUrl(poem)" target="_blank" rel="noopener noreferrer">
          ▶ {{ t('Listen on YouTube') }}
        </a>
      </article>
      <div class="nav">
        <button type="button" class="btn ghost" :aria-label="t('Previous poem')" @click="nextPoem(-1)"><AppIcon name="arrow" /></button>
        <span class="muted small">{{ pi + 1 }} / {{ POEMS.length }}</span>
        <button type="button" class="btn primary" @click="nextPoem(1)">{{ t('Next poem') }}</button>
      </div>
    </template>
  </main>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); text-decoration: none; font-weight: 500 }
header { display: flex; flex-direction: column; gap: 6px }
header h1 { font-size: 1.7rem; font-weight: 800 }
.intro { margin: 0; font-size: 0.95rem }
.say { display: flex; align-items: center; gap: 10px; margin: 0 }
.tabs { display: flex; gap: 4px; background: var(--sunk); border-radius: 12px; padding: 4px }
.tabs button { flex: 1; font: inherit; font-weight: 700; border: 0; border-radius: 9px; padding: 9px; background: transparent; color: var(--muted); cursor: pointer }
.tabs button.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow) }
.artists { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin-inline: -16px; padding-inline: 16px; padding-block: 2px }
.artists::-webkit-scrollbar { display: none }
.artists .chip-btn { flex: none; white-space: nowrap }
.about b { font-weight: 700 }
.song { padding: 0; overflow: hidden }
.song-head {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: start; font: inherit; color: inherit;
  background: none; border: 0; padding: 14px 16px; cursor: pointer;
}
.title { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0 }
.meaning { font-weight: 600 }
.chev { transform: rotate(-90deg); transition: transform 0.2s; color: var(--muted); flex: none }
.song.open .chev { transform: rotate(90deg) }
.song-body { display: flex; flex-direction: column; gap: 10px; padding: 0 16px 16px }
.words { list-style: none; display: flex; flex-direction: column; gap: 8px; padding: 0; margin: 0 }
.words li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
.tip { background: var(--accent-soft); border-radius: 12px; padding: 10px 12px }
.listen { align-self: flex-start; text-decoration: none }
.poem { display: flex; flex-direction: column; gap: 10px; padding: 18px }
.poem h2 { font-size: 1.15rem; font-weight: 800 }
.lines { list-style: none; display: flex; flex-direction: column; gap: 12px; padding: 0; margin: 0 }
.lines li { display: flex; gap: 10px; align-items: center }
.lines li > div { display: flex; flex-direction: column; gap: 2px; min-width: 0 }
.nav { display: flex; justify-content: space-between; align-items: center; gap: 10px }
.nav .btn.ghost :deep(svg) { transform: none }
@media (prefers-reduced-motion: reduce) { .chev { transition: none } }
</style>
