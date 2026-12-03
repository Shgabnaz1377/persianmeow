<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  GUEST_SIGNIN, PROVIDERS, SAVE_BONUS_HEARTS, SAVE_BONUS_XP, account, deleteMyAccount, exportMyData, isAdmin, isReviewer, saveWithEmail,
  sendPasswordReset, sendSignInLink, setName, setPassword, signIn, signInAsGuest, signInWith, signOut, signUp, syncNow, type Provider,
} from '@/lib/account.ts'
import PasswordInput from '@/components/PasswordInput.vue'
import SocialButtons from '@/components/SocialButtons.vue'
import MeowCat from '@/components/MeowCat.vue'
import AppIcon from '@/components/AppIcon.vue'
import { flagOn } from '@/lib/pron.ts'
import { APP } from '@/app.ts'
import { LANGS, t } from '@/i18n/index.ts'
import { P } from '@/lib/store.ts'
import { friends, loadMyCode, setVisible } from '@/lib/friends.ts'
import { rememberReturn } from '@/lib/returnTo.ts'
import { classes, leaveClass, teacherName } from '@/lib/classes.ts'

const route = useRoute()

// Friends: the switch to hide yourself from friends' boards (shown once the server has friends).
watch(() => account.user?.id, (id) => { if (id && friends.available === null) void loadMyCode() }, { immediate: true })
const visibleErr = ref('')
async function onVisible(e: Event) {
  const el = e.target as HTMLInputElement
  visibleErr.value = (await setVisible(el.checked)) ?? ''
  el.checked = friends.visible
}
// Classes the learner is in as a student: leave one (with a confirmation).
const leaving = ref('')
const leaveErr = ref('')
async function leave(id: string) {
  leaveErr.value = (await leaveClass(id)) ?? ''
  leaving.value = ''
}
const router = useRouter()
/** Sent here by the guest limit: say why, and go back to the lesson after signing in. */
const gated = computed(() => route.query.gate === '1')
const back = computed(() => (typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : ''))

/** link: sign in with an emailed one-time link, no password. */
type Mode = 'signup' | 'signin' | 'forgot' | 'link'
const mode = ref<Mode>(gated.value ? 'signup' : 'signin')
const name = ref('')
const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')
const notice = ref('')
const confirmEmail = ref('')

function switchTo(m: Mode) { mode.value = m; error.value = ''; notice.value = '' }

/** The email forms start folded when quicker ways in exist (just a name, Google…). */
const quick = GUEST_SIGNIN || PROVIDERS.length > 0
const showEmail = ref(!quick)
function useEmail(m: Mode) { showEmail.value = true; switchTo(m) }

const guestName = ref('')
async function startAsGuest() {
  error.value = ''
  if (!guestName.value.trim()) { error.value = t('Tell us your name.'); return }
  busy.value = true
  const r = await signInAsGuest(guestName.value)
  busy.value = false
  if (r) error.value = r
}

async function social(p: Provider) {
  error.value = ''
  // Google & co. come back to the start page: remember where to go on from there.
  if (back.value) rememberReturn(back.value)
  busy.value = true
  const r = await signInWith(p)
  busy.value = false
  if (r) error.value = r
}

/** A name-only guest saves their progress with an email. */
const saveEmail = ref('')
const saveSent = ref('')
async function saveGuest() {
  error.value = ''
  if (!emailRe.test(saveEmail.value.trim())) { error.value = t('Enter your email address, like name@example.com.'); return }
  busy.value = true
  const r = await saveWithEmail(saveEmail.value)
  busy.value = false
  if (r) error.value = r
  else saveSent.value = saveEmail.value.trim()
}
const confirmGuestOut = ref(false)

/** Celebrate the save-your-progress bonus once, when it was just given. */
const bonusText = computed(() => t('Thanks for saving your progress! +{h} hearts and +{xp} XP.', { h: SAVE_BONUS_HEARTS, xp: SAVE_BONUS_XP }))
const bonusShown = ref(false)
watch(() => account.bonusJustGiven, (b) => { if (b) { bonusShown.value = true; account.bonusJustGiven = false } }, { immediate: true })
const bonusOffer = computed(() => (P.saveBonus ? '' : t('Save your progress and get {h} bonus hearts and {xp} XP.', { h: SAVE_BONUS_HEARTS, xp: SAVE_BONUS_XP })))

const emailRe = /^\S+@\S+\.\S+$/
const emailOk = () => emailRe.test(email.value.trim())

async function submit() {
  error.value = ''
  notice.value = ''
  if (mode.value === 'signup' && !name.value.trim()) { error.value = t('Tell us your name.'); return }
  if (!emailOk()) { error.value = t('Enter your email address, like name@example.com.'); return }
  if ((mode.value === 'signup' || mode.value === 'signin') && password.value.length < 8) { error.value = t('Choose a longer password: at least 8 characters.'); return }
  busy.value = true
  if (mode.value === 'signup') {
    const r = await signUp(name.value, email.value, password.value)
    if (r === 'confirm') confirmEmail.value = email.value.trim()
    else if (r) error.value = r
  } else if (mode.value === 'signin') {
    const r = await signIn(email.value, password.value)
    if (r) error.value = r
  } else if (mode.value === 'link') {
    if (back.value) rememberReturn(back.value)
    const r = await sendSignInLink(email.value)
    if (r) error.value = r
    else notice.value = t('We sent a sign-in link to {email}. Open it on this device and you are in. Check spam too.', { email: email.value.trim() })
  } else {
    const r = await sendPasswordReset(email.value)
    if (r) error.value = r
    else notice.value = t('If there is an account for {email}, we sent it a link to choose a new password. Check spam too.', { email: email.value.trim() })
  }
  busy.value = false
}

// Back to the lesson the guest limit interrupted, once signed in.
watch(() => account.user, (u) => { if (u && back.value && !account.recovering) void router.replace(back.value) })

const newPassword = ref('')
async function saveNewPassword() {
  error.value = ''
  if (newPassword.value.length < 8) { error.value = t('Choose a longer password: at least 8 characters.'); return }
  busy.value = true
  const r = await setPassword(newPassword.value)
  busy.value = false
  if (r) error.value = r
  else { newPassword.value = ''; changing.value = false; notice.value = t('Your new password is saved.') }
}
const changing = ref(false)

const editName = ref('')
watch(() => account.profile?.name, (n) => { editName.value = n ?? '' }, { immediate: true })
async function saveName() {
  const r = await setName(editName.value)
  notice.value = r ?? t('Saved.')
}

async function downloadData() {
  error.value = ''
  const r = await exportMyData()
  if (r.error || !r.data) { error.value = r.error ?? ''; return }
  const url = URL.createObjectURL(new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'my-data.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const confirmDelete = ref(false)
async function removeAccount() {
  const r = await deleteMyAccount()
  confirmDelete.value = false
  notice.value = r ?? t('Your account and its saved progress were deleted.')
}

const statusText = computed(() => {
  switch (account.status) {
    case 'syncing': return t('Syncing…')
    case 'synced': return t('Synced {time}', { time: new Date(account.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })
    case 'offline': return t('Offline. Your progress is saved here and will sync when you are back online.')
    case 'error': return t('Sync failed: {error}', { error: account.error })
    default: return ''
  }
})
</script>

<template>
  <main class="wrap page">
    <div v-if="LANGS.length > 1" class="langs" role="radiogroup" :aria-label="t('Language')">
      <button
        v-for="l in LANGS" :key="l.code" type="button" role="radio" class="chip-btn"
        :class="{ on: P.settings.lang === l.code }" :aria-checked="P.settings.lang === l.code" :lang="l.code" @click="P.settings.lang = l.code"
      >
        {{ l.name }}
      </button>
    </div>
    <div class="title-row">
      <h1>{{ account.user ? t('Your account') : mode === 'signup' ? t('Create your free account') : t('Sign in') }}</h1>
      <MeowCat :mood="account.user ? 'happy' : gated ? 'cheer' : 'wave'" :size="72" />
    </div>

    <section v-if="!account.enabled" class="card block">
      <p>{{ t('Accounts are not switched on for this copy of {app}. Your progress is saved in this browser.', { app: APP.fullName }) }}</p>
    </section>

    <section v-else-if="!account.ready" class="card block"><p class="muted">{{ t('Checking…') }}</p></section>

    <!-- Back from a "forgot password" email -->
    <section v-else-if="account.user && account.recovering" class="card block">
      <h2>{{ t('Choose a new password') }}</h2>
      <form class="form" @submit.prevent="saveNewPassword">
        <label for="newpw">{{ t('New password') }}</label>
        <PasswordInput id="newpw" v-model="newPassword" autocomplete="new-password" />
        <button type="submit" class="btn primary" :disabled="busy">{{ t('Save password') }}</button>
      </form>
      <p v-if="error" class="err small" role="alert">{{ error }}</p>
    </section>

    <template v-else-if="account.user">
      <section id="account" class="card block">
        <p class="eyebrow">{{ t('Signed in') }}</p>
        <div class="who-row">
          <p class="who">{{ account.profile?.name || account.user.email || t('Guest') }}</p>
          <span class="who-links">
            <RouterLink class="chip-btn league-link" :to="{ name: 'league' }"><AppIcon name="trophy" />{{ t('League') }}</RouterLink>
            <RouterLink class="chip-btn league-link friends-link" :to="{ name: 'league', query: { tab: 'friends' } }"><AppIcon name="user" />{{ t('Friends') }}</RouterLink>
          </span>
        </div>
        <p v-if="account.user.anon" class="muted small">{{ t('Guest on this device: not saved to an email yet') }}</p>
        <p v-else-if="account.profile?.name && account.user.email" class="muted small">{{ account.user.email }}</p>
        <p v-if="bonusShown" class="bonus" role="status">🎁 {{ bonusText }}</p>
        <p class="muted small" role="status">{{ statusText }}</p>
        <p v-if="!account.user.anon" class="muted small">{{ t('Your progress ({xp} XP, {n} lessons) is saved to your account: sign in on any device to carry on.', { xp: P.xp, n: Object.keys(P.done).length }) }}</p>
        <label class="check"><input v-model="flagOn" type="checkbox" /> {{ t('Help fix pronunciation: after a recording plays, offer “Sounds wrong?”') }}</label>
        <label v-if="friends.available" class="check"><input type="checkbox" :checked="friends.visible" @change="onVisible" /> {{ t('Show me on my friends’ boards (nickname, weekly XP and streak)') }}</label>
        <p v-if="visibleErr" class="err small" role="alert">{{ visibleErr }}</p>
        <div class="row">
          <RouterLink v-if="isAdmin()" class="btn primary sm" :to="{ name: 'admin' }">{{ t('Owner page: learners') }}</RouterLink>
          <RouterLink v-if="isReviewer()" class="btn ghost sm" :to="{ name: 'review' }">{{ t('Pronunciation review') }}</RouterLink>
          <button type="button" class="btn ghost sm" :disabled="account.status === 'syncing'" @click="syncNow()">{{ t('Sync now') }}</button>
          <button v-if="!account.user.anon" type="button" class="btn ghost sm" @click="signOut()">{{ t('Sign out') }}</button>
          <button v-else-if="!confirmGuestOut" type="button" class="btn ghost sm" @click="confirmGuestOut = true">{{ t('Sign out') }}</button>
        </div>
        <div v-if="account.user.anon && confirmGuestOut" class="row">
          <span class="small">{{ t('You have not saved your progress yet: if you sign out, it is lost.') }}</span>
          <button type="button" class="btn danger sm" @click="signOut(); confirmGuestOut = false">{{ t('Sign out anyway') }}</button>
          <button type="button" class="btn ghost sm" @click="confirmGuestOut = false">{{ t('Keep it') }}</button>
        </div>
      </section>

      <!-- Classes: teach (saved accounts only), and the classes this learner is in. -->
      <section v-if="!account.user.anon && classes.available !== false" class="card block classes">
        <h2>{{ t('Classes') }}</h2>
        <ul v-if="classes.mine.length" class="my-classes">
          <li v-for="c in classes.mine" :key="c.class_id">
            <span><b>{{ c.class_name }}</b> <span class="muted small">· {{ t('Teacher: {teacher}', { teacher: teacherName(c.teacher_name) }) }}</span></span>
            <button v-if="leaving !== c.class_id" type="button" class="linkish small" @click="leaving = c.class_id">{{ t('Leave') }}</button>
            <span v-else class="row">
              <span class="small">{{ t('Leave {name}? Your teacher will no longer see your progress.', { name: c.class_name }) }}</span>
              <button type="button" class="btn danger sm" @click="leave(c.class_id)">{{ t('Leave') }}</button>
              <button type="button" class="btn ghost sm" @click="leaving = ''">{{ t('Stay') }}</button>
            </span>
          </li>
        </ul>
        <p v-else class="muted small">{{ t('Got a class link from your teacher? Open it to join.') }}</p>
        <p v-if="leaveErr" class="err small" role="alert">{{ leaveErr }}</p>
        <RouterLink class="btn ghost sm teach-btn" :to="{ name: 'teach' }"><AppIcon name="book" />{{ t('I teach: create a class') }}</RouterLink>
      </section>

      <!-- A name-only guest: save the progress with Google / an email, for a bonus. -->
      <section v-if="account.user.anon" class="card block save">
        <h2>{{ t('Save your progress') }}</h2>
        <p v-if="bonusOffer" class="gift">🎁 {{ bonusOffer }}</p>
        <p class="muted small">{{ t('Then it is safe if you lose your phone, and you can learn on any device.') }}</p>
        <SocialButtons v-if="PROVIDERS.length" :providers="PROVIDERS" :busy="busy" @pick="social" />
        <p v-if="saveSent" role="status">{{ t('We sent a link to {email}. Open it to save your progress. Check spam too.', { email: saveSent }) }}</p>
        <form v-else class="form" @submit.prevent="saveGuest">
          <label for="save-email">{{ t('Email address') }}</label>
          <span class="inline">
            <input id="save-email" v-model="saveEmail" type="email" name="email" autocomplete="email" placeholder="name@example.com" required />
            <button type="submit" class="btn primary sm" :disabled="busy">{{ t('Save') }}</button>
          </span>
        </form>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
      </section>

      <details class="card block more">
        <summary>{{ t('Name, password and account') }}</summary>
        <form class="form" @submit.prevent="saveName">
          <label for="name">{{ t('Your name') }}</label>
          <span class="inline"><input id="name" v-model="editName" autocomplete="name" maxlength="80" /><button type="submit" class="btn ghost sm">{{ t('Save') }}</button></span>
        </form>
        <form v-if="changing" class="form" @submit.prevent="saveNewPassword">
          <label for="newpw2">{{ t('New password') }}</label>
          <span class="inline"><PasswordInput id="newpw2" v-model="newPassword" autocomplete="new-password" /><button type="submit" class="btn ghost sm" :disabled="busy">{{ t('Save password') }}</button></span>
        </form>
        <button v-else-if="!account.user.anon" type="button" class="btn ghost sm" @click="changing = true">{{ t('Change password') }}</button>
        <button type="button" class="btn ghost sm" @click="downloadData">{{ t('Download my data') }}</button>
        <div class="row">
          <button v-if="!confirmDelete" type="button" class="btn ghost sm" @click="confirmDelete = true">{{ t('Delete my account') }}</button>
          <template v-else>
            <span class="small">{{ t('This deletes your account and your saved progress for good.') }}</span>
            <button type="button" class="btn danger sm" @click="removeAccount">{{ t('Delete it') }}</button>
            <button type="button" class="btn ghost sm" @click="confirmDelete = false">{{ t('Keep it') }}</button>
          </template>
        </div>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
      </details>
      <p v-if="notice" class="small" role="status">{{ notice }}</p>
    </template>

    <section v-else-if="confirmEmail" class="card block">
      <h2>{{ t('Check your inbox') }}</h2>
      <p>{{ t('We sent a link to {email}. Open it to confirm your account, then you are in. Check spam too.', { email: confirmEmail }) }}</p>
      <button type="button" class="btn ghost sm" @click="confirmEmail = ''; switchTo('signin')">{{ t('I confirmed it: sign in') }}</button>
    </section>

    <section v-else id="account" class="card block">
      <p v-if="gated" class="gate">{{ t('Nice work on your first lesson! To keep going, just tell us your name. Your progress comes with you.') }}</p>
      <p v-else-if="bonusOffer" class="gift">🎁 {{ bonusOffer }}</p>
      <p v-if="account.error" class="err small" role="alert">{{ account.error }}</p>

      <template v-if="quick && !showEmail">
        <form v-if="GUEST_SIGNIN" class="form" @submit.prevent="startAsGuest">
          <label for="guest-name">{{ t('Just your name: no email, no password') }}</label>
          <span class="inline">
            <input id="guest-name" v-model="guestName" name="name" autocomplete="given-name" maxlength="80" :placeholder="t('Your name')" />
            <button type="submit" class="btn primary sm" :disabled="busy">{{ t('Start') }}</button>
          </span>
        </form>
        <p v-if="GUEST_SIGNIN && PROVIDERS.length" class="or"><span>{{ t('or') }}</span></p>
        <SocialButtons v-if="PROVIDERS.length" :providers="PROVIDERS" :busy="busy" @pick="social" />
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
        <div class="row email-links">
          <button type="button" class="linkish small" @click="useEmail('signin')">{{ t('I have an account: sign in') }}</button>
          <button type="button" class="linkish small" @click="useEmail('signup')">{{ t('Use email instead') }}</button>
        </div>
        <p class="muted small">
          {{ t('By continuing you accept:') }}
          <RouterLink to="/terms">{{ t('Terms of use') }}</RouterLink> · <RouterLink to="/privacy">{{ t('Privacy policy') }}</RouterLink>
        </p>
      </template>

      <template v-else>
        <div v-if="mode === 'signup' || mode === 'signin'" class="tabs" role="tablist">
          <button type="button" role="tab" :aria-selected="mode === 'signup'" :class="{ on: mode === 'signup' }" @click="switchTo('signup')">{{ t('Create account') }}</button>
          <button type="button" role="tab" :aria-selected="mode === 'signin'" :class="{ on: mode === 'signin' }" @click="switchTo('signin')">{{ t('Sign in') }}</button>
        </div>
        <h2 v-else-if="mode === 'forgot'">{{ t('Forgot your password?') }}</h2>
        <h2 v-else>{{ t('Sign in without a password') }}</h2>

        <form class="form" @submit.prevent="submit">
          <template v-if="mode === 'signup'">
            <label for="name">{{ t('Your name') }}</label>
            <input id="name" v-model="name" name="name" autocomplete="name" maxlength="80" required />
          </template>
          <label for="email">{{ t('Email address') }}</label>
          <input id="email" v-model="email" type="email" name="email" autocomplete="username email" placeholder="name@example.com" required />
          <template v-if="mode === 'signup' || mode === 'signin'">
            <label for="pw">{{ t('Password') }}</label>
            <PasswordInput id="pw" v-model="password" :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'" />
            <span v-if="mode === 'signup'" class="muted small">{{ t('At least 8 characters.') }}</span>
          </template>
          <button type="submit" class="btn primary" :disabled="busy">
            {{ busy ? t('Checking…') : mode === 'signup' ? t('Create account') : mode === 'signin' ? t('Sign in') : mode === 'link' ? t('Email me a sign-in link') : t('Email me a reset link') }}
          </button>
          <p v-if="mode === 'signup'" class="muted small">
            {{ t('By creating an account you accept:') }}
            <RouterLink to="/terms">{{ t('Terms of use') }}</RouterLink> · <RouterLink to="/privacy">{{ t('Privacy policy') }}</RouterLink>
          </p>
        </form>
        <p v-if="error" class="err small" role="alert">{{ error }}</p>
        <p v-if="notice" class="small" role="status">{{ notice }}</p>
        <div class="row email-links">
          <button v-if="mode === 'signin'" type="button" class="linkish small" @click="switchTo('link')">{{ t('Forgot your password? Email me a sign-in link') }}</button>
          <button v-if="mode === 'link' || mode === 'forgot'" type="button" class="linkish small" @click="switchTo('signin')">{{ t('Back to sign in') }}</button>
          <button v-if="mode === 'link'" type="button" class="linkish small" @click="switchTo('forgot')">{{ t('Choose a new password instead') }}</button>
          <button v-if="quick" type="button" class="linkish small" @click="showEmail = false; error = ''">{{ t('Other ways to start') }}</button>
        </div>
        <p v-if="mode === 'signup'" class="muted small">{{ t('Progress you already have on this device is added to your new account.') }}</p>
      </template>
    </section>

    <p class="muted small">
      {{ t('We store your name, email and learning progress so you can carry on from any device. The course owner can see them to look after the course; nobody else can.') }}
      <RouterLink :to="{ name: 'privacy' }">{{ t('Privacy policy') }}</RouterLink>
    </p>
  </main>
</template>

<style scoped>
h1 { font-size: 1.7rem; font-weight: 800 }
.langs { display: flex; gap: 6px; justify-content: flex-end }
.title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px }
.block { display: flex; flex-direction: column; gap: 12px }
.block h2 { font-size: 1.15rem; font-weight: 800 }
.who { font-family: var(--f-display); font-size: 1.3rem; font-weight: 800; overflow-wrap: anywhere; min-width: 0 }
/* The league link shares the name's line, so the signed-in card does not grow. */
.who-row { display: flex; align-items: center; justify-content: space-between; gap: 10px }
.league-link { flex: none; display: inline-flex; align-items: center; gap: 5px; text-decoration: none; padding-block: 3px }
.league-link .ico { color: var(--saffron) }
.who-links { flex: none; display: inline-flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end }
.friends-link .ico { color: var(--lapis) }
.row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center }
.gate { background: var(--accent-soft); border-radius: 12px; padding: 10px 12px; font-weight: 600 }
.tabs { display: flex; gap: 4px; background: var(--sunk); border-radius: 12px; padding: 4px }
.tabs button { flex: 1; font: inherit; font-weight: 700; border: 0; border-radius: 9px; padding: 9px; background: transparent; color: var(--muted); cursor: pointer }
.tabs button.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow) }
.form { display: flex; flex-direction: column; gap: 6px }
.form label { font-weight: 600; font-size: 0.92rem; margin-top: 4px }
.form input, .form :deep(input) { padding: 12px 14px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); color: var(--ink); font-size: 1rem }
.form input:focus, .form :deep(input:focus) { border-color: var(--lapis); outline: none }
.form .btn.primary { margin-top: 8px }
.inline { display: flex; gap: 8px }
.inline input, .inline .pw { flex: 1; min-width: 0 }
.gift, .bonus { background: var(--accent-soft); border-radius: 12px; padding: 8px 12px; font-weight: 600; font-size: 0.95rem }
.or { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 0.85rem }
.or::before, .or::after { content: ''; flex: 1; border-top: 1px solid var(--line) }
.email-links { justify-content: space-between }
.more summary { cursor: pointer; font-weight: 700 }
.linkish { font: inherit; background: none; border: 0; padding: 0; color: var(--accent); text-decoration: underline; cursor: pointer; align-self: flex-start }
.err { color: var(--bad) }
.my-classes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px }
.my-classes li { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; overflow-wrap: anywhere }
.teach-btn { align-self: flex-start }
.check { display: inline-flex; gap: 8px; align-items: flex-start; font-size: 0.92rem; cursor: pointer }
.check input { accent-color: var(--accent); width: 17px; height: 17px; flex: none; margin-top: 2px }
</style>
