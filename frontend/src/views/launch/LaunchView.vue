<template>
  <!-- Pattern: Marketing — event + Form -->
  <div class="launch">
    <div class="launch__glow" aria-hidden="true"></div>
    <div class="launch__grid" aria-hidden="true"></div>

    <!-- Minimal top bar -->
    <header class="launch__bar">
      <BrandLockup class="launch__brand" on-band />
    </header>

    <main class="launch__main">
      <!-- Left: pitch + countdown -->
      <section class="launch__pitch">
        <p class="launch__eyebrow">Live launch event</p>
        <h1 class="launch__title">{{ headline }}</h1>
        <p class="launch__lead">{{ intro }}</p>

        <div class="launch__when">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          <span>{{ eventDateLabel }}</span>
        </div>

        <div class="launch__countdown" v-if="!ended">
          <div class="cd" v-for="u in countdownUnits" :key="u.label">
            <span class="cd__num">{{ u.value }}</span>
            <span class="cd__label">{{ u.label }}</span>
          </div>
        </div>
        <p v-else class="launch__live">The event is live — check the inbox for the join link.</p>

        <ul class="launch__points">
          <li>A guided tour of the curriculum, library and progress tracking</li>
          <li>The vision: free Islamic learning for the global Ummah</li>
          <li>Live Q&amp;A — bring your questions</li>
        </ul>
      </section>

      <!-- Right: form / thank-you -->
      <section class="launch__form-wrap">
        <div class="launch__card" v-if="!done">
          <h2 class="launch__card-title">Save your spot</h2>
          <p class="launch__card-sub">Free to attend. We'll send you the link.</p>

          <form @submit.prevent="submit" class="launch__fields" novalidate>
            <div v-if="errors.general" class="launch__error-banner">{{ errors.general }}</div>

            <div>
              <label for="launch-full_name">Full name</label>
              <input
                id="launch-full_name"
                class="athar-control"
                v-model="form.full_name"
                type="text"
                autocomplete="name"
                :class="{ '!border-danger': errors.full_name }"
                placeholder="Enter your name"
                @blur="validateField('full_name')"
                @input="onFieldInput('full_name')"
              />
              <p v-if="errors.full_name" class="launch__err">{{ errors.full_name }}</p>
            </div>

            <div>
              <label for="launch-email">Email</label>
              <input
                id="launch-email"
                class="athar-control"
                v-model="form.email"
                type="email"
                autocomplete="email"
                :class="{ '!border-danger': errors.email }"
                placeholder="Enter your email"
                @blur="validateField('email')"
                @input="onFieldInput('email')"
              />
              <p v-if="errors.email" class="launch__err">{{ errors.email }}</p>
            </div>

            <div>
              <label for="launch-phone">WhatsApp number <span>(optional)</span></label>
              <input id="launch-phone"
                class="athar-control"
                v-model="form.phone" type="tel" autocomplete="tel" placeholder="+91 1234567890" />
            </div>

            <div>
              <label for="launch-country">Country / City <span>(optional)</span></label>
              <input id="launch-country"
                class="athar-control"
                v-model="form.country" type="text" placeholder="e.g. Punjab, India" />
            </div>

            <button type="submit" class="athar-btn-main w-full" :disabled="loading">
              {{ loading ? 'Registering…' : 'Register for the launch' }}
            </button>
            <p class="launch__fineprint">Details are used only for this event. No spam.</p>
          </form>
        </div>

        <!-- Thank-you -->
        <div class="launch__card launch__thanks" v-else>
          <div class="launch__check" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
          </div>
          <h2 class="launch__card-title">{{ alreadyRegistered ? "You're already in!" : "You're registered!" }}</h2>
          <p class="launch__card-sub">{{ successMessage }}</p>
          <p class="launch__thanks-when">{{ eventDateLabel }}</p>
          <RouterLink to="/" class="launch__thanks-link">Explore Athar Al 'Ilm while you wait →</RouterLink>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, onServerPrefetch } from 'vue'
import { eventsApi } from '@/api/events'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import BrandLockup from '@/components/common/BrandLockup.vue'
import { formatEventLocal } from '@/utils/datetime'

// Page content. The defaults below are only a fallback — the admin-configured
// values are fetched from the settings API during SSG prerender (so the static
// HTML / "View Source" shows the saved values) AND on the client (so the live
// page stays fresh). Manage these in Admin → Registrations → Event settings.
const ssr = useSsrDataStore()
const SSR_KEY = 'launchSettings'
const cached = ssr.get(SSR_KEY)

const eventAt = ref(cached?.event_at || '2026-07-15T18:30:00+05:30')   // ISO 8601 with timezone offset
const headline = ref(cached?.headline || 'Be there when Athar Al \'Ilm goes live.')
const intro = ref(cached?.intro || 'Join us for the official launch of Athar Al \'Ilm — a free, structured, scholar-verified Islamic learning platform. Register below to get the live link and event reminders.')

function applySettings(s) {
  if (s?.event_at) eventAt.value = s.event_at
  if (s?.headline) headline.value = s.headline
  if (s?.intro) intro.value = s.intro
}

// Prerender: bake the saved settings into the static HTML so View Source matches.
onServerPrefetch(async () => {
  try {
    const s = await eventsApi.getLaunchSettings()
    applySettings(s)
    ssr.set(SSR_KEY, s)
  } catch { /* keep defaults */ }
})

const eventDate = computed(() => new Date(eventAt.value))
const eventDateLabel = computed(() => formatEventLabel(eventAt.value))

/** Device locale + timezone (12/24h and DMY/MDY follow OS/browser). */
function formatEventLabel(iso) {
  return formatEventLocal(iso)
}

useSeo({
  title: 'Live Launch — Register',
  description: 'Register for the live launch of Athar Al \'Ilm, a free, scholar-verified Islamic learning platform. Get the live link and reminders.',
  url: `${SEO_ORIGIN}/launch`,
})

// ── Countdown ──────────────────────────────────────────────────────
const now = ref(Date.now())
let timer = null
onMounted(async () => {
  now.value = Date.now()
  timer = setInterval(() => { now.value = Date.now() }, 1000)
  try {
    applySettings(await eventsApi.getLaunchSettings())   // refresh in case it changed since build
  } catch { /* keep cached/default */ }
})
onUnmounted(() => { if (timer) clearInterval(timer) })

const remaining = computed(() => Math.max(0, eventDate.value.getTime() - now.value))
const ended = computed(() => remaining.value <= 0)
const countdownUnits = computed(() => {
  const s = Math.floor(remaining.value / 1000)
  return [
    { label: 'Days',    value: Math.floor(s / 86400) },
    { label: 'Hours',   value: Math.floor((s % 86400) / 3600) },
    { label: 'Minutes', value: Math.floor((s % 3600) / 60) },
    { label: 'Seconds', value: s % 60 },
  ].map(u => ({ ...u, value: String(u.value).padStart(2, '0') }))
})

// ── Form ───────────────────────────────────────────────────────────
const form = reactive({ full_name: '', email: '', phone: '', country: '' })
const errors = reactive({ full_name: '', email: '', general: '' })
const loading = ref(false)
const done = ref(false)
const alreadyRegistered = ref(false)
const successMessage = ref('')

function resetErrors() { errors.full_name = ''; errors.email = ''; errors.general = '' }

function validateField(field) {
  if (field === 'full_name') {
    errors.full_name = form.full_name.trim() ? '' : 'Enter a name to continue.'
  } else if (field === 'email') {
    errors.email = form.email.trim() ? '' : 'Enter an email to continue.'
  }
}

function onFieldInput(field) {
  if (errors[field]) validateField(field)
}

async function submit() {
  resetErrors()
  validateField('full_name')
  validateField('email')
  if (errors.full_name || errors.email) return
  loading.value = true
  try {
    const res = await eventsApi.registerForLaunch({
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      country: form.country.trim(),
    })
    alreadyRegistered.value = !!res.already_registered
    successMessage.value = res.detail || "You're registered! We'll be in touch with the details."
    done.value = true
  } catch (e) {
    const data = e.response?.data || {}
    if (data.full_name) errors.full_name = Array.isArray(data.full_name) ? data.full_name[0] : data.full_name
    if (data.email) errors.email = Array.isArray(data.email) ? data.email[0] : data.email
    if (!data.full_name && !data.email) errors.general = data.detail || 'Something went wrong. Try again.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.launch {
  position: relative;
  min-height: 100svh;
  background: rgb(var(--band));
  color: #fff;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
.launch__glow {
  position: absolute; top: -10%; left: 50%; width: min(90vw, 720px); aspect-ratio: 1;
  transform: translateX(-50%);
  background: radial-gradient(circle, rgb(var(--highlight) / 0.14), transparent 70%);
  pointer-events: none;
}
.launch__grid {
  position: absolute; inset: 0; pointer-events: none; opacity: 0.5;
  background-image:
    linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 20%, #000 30%, transparent 75%);
}

.launch__bar {
  position: relative; z-index: 2;
  display: flex; align-items: center; justify-content: space-between;
  padding: 1.25rem clamp(1.25rem, 4vw, 2.5rem);
}
.launch__main {
  position: relative; z-index: 1;
  display: grid; grid-template-columns: 1.05fr 0.95fr; gap: clamp(2rem, 5vw, 4rem);
  align-items: center;
  max-width: 1200px; margin-inline: auto;
  padding: clamp(1.5rem, 4vw, 3rem) clamp(1.25rem, 4vw, 2.5rem) 4rem;
  min-height: calc(100svh - 6rem);
}

.launch__eyebrow {
  display: inline-block; font-size: 0.875rem; font-weight: 500; letter-spacing: 0.2em;
  text-transform: uppercase; color: rgb(var(--highlight)); margin-bottom: 1rem;
}
.launch__title {
  font-size: clamp(2.25rem, 5vw, 3.75rem); font-weight: 600; line-height: 1.05;
  letter-spacing: -0.02em; margin-bottom: 1.25rem;
}
.launch__title span { color: rgb(var(--highlight)); }
.launch__lead { font-size: clamp(1rem, 1.4vw, 1.15rem); line-height: 1.7; color: rgb(var(--on-band)); max-width: 46ch; }

.launch__when {
  display: inline-flex; align-items: center; gap: 0.6rem; margin-top: 1.75rem;
  font-weight: 500; color: #fff;
  background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
  padding: 0.6rem 1rem; border-radius: 0.75rem; font-size: 1rem;
}
.launch__when svg { width: 1.15rem; height: 1.15rem; color: rgb(var(--highlight)); }

.launch__countdown { display: flex; gap: 0.75rem; margin-top: 1.5rem; }
.cd {
  display: flex; flex-direction: column; align-items: center; min-width: 4rem;
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
  border-radius: 0.85rem; padding: 0.85rem 0.5rem;
}
.cd__num { font-size: clamp(1.5rem, 3vw, 2rem); font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
.cd__label { font-size: 0.875rem; font-weight: 600; text-transform: uppercase; color: rgb(var(--on-band)); margin-top: 0.45rem; }
.launch__live { margin-top: 1.5rem; font-weight: 600; color: rgb(var(--highlight)); }

.launch__points { list-style: none; margin: 2rem 0 0; padding: 0; display: grid; gap: 0.7rem; }
.launch__points li { position: relative; padding-inline-start: 1.6rem; color: rgb(var(--on-band)); }
.launch__points li::before {
  content: ""; position: absolute; inset-inline-start: 0; top: 0.55em; width: 0.5rem; height: 0.5rem;
  border-radius: 999px; background: rgb(var(--highlight));
}

/* Form card */
.launch__card {
  background: rgb(var(--card)); color: rgb(var(--body)); border-radius: 14px; padding: clamp(1.5rem, 3vw, 2.25rem);
  box-shadow: 0 30px 60px -20px rgba(0,0,0,0.6);
}
.launch__card-title { font-size: 1.5rem; font-weight: 500; color: rgb(var(--heading)); }
.launch__card-sub { margin-top: 0.25rem; }
.launch__fields { margin-top: 1.5rem; display: grid; gap: 1.1rem; }
.launch__fields label { display: block; font-weight: 500; color: rgb(var(--heading)); margin-bottom: 0.35rem; }
.launch__fields label span { color: rgb(var(--faint)); font-weight: 400; }
.launch__err { color: rgb(var(--danger)); font-size: 0.9375rem; margin-top: 0.3rem; }
.launch__error-banner { background: rgb(var(--danger-bg)); border: 1px solid rgb(var(--danger) / 0.4); color: rgb(var(--danger)); padding: 0.7rem 0.9rem; border-radius: 8px; }
.launch__fineprint { text-align: center; font-size: 0.875rem; color: rgb(var(--faint)); margin-top: 0.25rem; }

/* Thank-you */
.launch__thanks { text-align: center; }
.launch__check {
  width: 3.5rem; height: 3.5rem; margin: 0 auto 1.25rem; border-radius: 999px;
  background: rgb(var(--highlight)); color: rgb(var(--on-highlight)); display: flex; align-items: center; justify-content: center;
}
.launch__check svg { width: 1.75rem; height: 1.75rem; }
.launch__thanks-when { margin-top: 1rem; font-weight: 500; color: rgb(var(--heading)); }
.launch__thanks-link { display: inline-flex; min-height: 44px; align-items: center; margin-top: 1.5rem; color: rgb(var(--heading)); font-weight: 500; text-decoration: none; }
.launch__thanks-link:hover { text-decoration: underline; }

@media (max-width: 860px) {
  .launch__main { grid-template-columns: 1fr; padding-top: 1rem; }
  .launch__countdown { flex-wrap: wrap; }
}
</style>
