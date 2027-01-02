<!-- Pattern: Detail / fullscreen media player built on the shared lesson audio store. -->
<template>
  <Teleport to="body">
    <div
      v-if="player.hasItem && player.current"
      ref="dialogRef"
      class="player-screen fixed inset-0 z-[80] flex flex-col overflow-hidden bg-band text-white outline-hidden"
      role="dialog"
      aria-modal="true"
      :aria-label="t('player.label')"
      tabindex="-1"
      @keydown="onKeydown"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <div class="fs-header mx-auto flex w-full max-w-lg shrink-0 items-center justify-between px-4" :style="{ paddingTop: 'max(12px, env(safe-area-inset-top))' }">
        <button
          type="button"
          class="fs-icon-btn"
          :aria-label="t('player.collapse')"
          :title="t('player.collapse')"
          @click="emit('close')"
        >
          <i class="pi pi-chevron-down text-lg" aria-hidden="true" />
        </button>
        <div class="min-w-0 text-center">
          <p class="truncate text-xs font-medium text-on-band">{{ t('player.nowPlaying') }}</p>
        </div>
        <button
          type="button"
          class="fs-icon-btn"
          :class="queueOpen ? 'text-highlight' : 'text-white'"
          :aria-label="t('player.queue')"
          :title="t('player.queue')"
          :aria-expanded="queueOpen ? 'true' : 'false'"
          @click="queueOpen = !queueOpen"
        >
          <i class="pi pi-list text-lg" aria-hidden="true" />
        </button>
      </div>

      <div class="fs-body mx-auto flex w-full max-w-lg min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-[max(16px,env(safe-area-inset-bottom))]">
        <!-- Elevated brand player artwork card -->
        <div class="fs-art-wrap mx-auto my-auto flex w-full items-center justify-center py-3 sm:py-5">
          <div class="fs-art w-full overflow-hidden rounded-card ring-1 ring-white/10 shadow-2xl">
            <img src="/icons/player-artwork-512.png" alt="" class="block h-full w-full" aria-hidden="true" />
          </div>
        </div>

        <div class="shrink-0 text-center">
          <p v-if="player.current.speaker" dir="auto" class="truncate text-sm font-medium text-highlight">
            {{ player.current.speaker }}
          </p>
          <h2 id="athar-player-screen-title" dir="auto" class="mt-1 line-clamp-2 text-xl font-medium leading-snug text-white">
            {{ player.current.title }}
          </h2>
          <p v-if="queue.length > 1" class="mt-1 text-sm text-on-band">
            {{ t('player.queueCount', { n: player.index + 1, total: queue.length }) }}
          </p>
        </div>

        <!-- Seek bar + clocks -->
        <div class="mt-4 shrink-0">
          <input
            type="range"
            min="0"
            :max="durationMax"
            step="1"
            :value="clampedPosition"
            :disabled="!player.duration"
            :aria-label="t('player.seek')"
            :aria-valuetext="formatAudioTime(player.position)"
            class="seek-range block h-11 w-full accent-highlight touch-manipulation cursor-pointer disabled:opacity-50"
            @input="player.seek(Number($event.target.value))"
          >
          <div class="flex items-center justify-between text-xs tabular-nums text-on-band" dir="ltr">
            <span>{{ formatAudioTime(player.position) }}</span>
            <span>−{{ formatAudioTime(remainingSeconds) }}</span>
          </div>
        </div>

        <!-- Transport -->
        <div class="mt-1 flex shrink-0 items-center justify-between">
          <button
            type="button"
            class="fs-transport-btn"
            :aria-label="t('player.skipBack')"
            :title="t('player.skipBack')"
            :disabled="!player.duration"
            @click="player.seekBy(-15)"
          >
            <i class="pi pi-angle-double-left text-lg" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="fs-prev-next inline-flex h-12 w-12 items-center justify-center rounded-full text-white disabled:opacity-35"
            :aria-label="t('player.previous')"
            :disabled="!canPrevEnable"
            @click="player.prev()"
          >
            <i class="pi pi-step-backward text-xl" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="inline-flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight shadow-lg transition-transform active:scale-95"
            :aria-label="player.playing ? t('player.pause') : t('player.play')"
            @click="player.toggle()"
          >
            <i :class="player.playing ? 'pi pi-pause text-2xl' : 'pi pi-play text-2xl'" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="fs-prev-next inline-flex h-12 w-12 items-center justify-center rounded-full text-white disabled:opacity-35"
            :aria-label="t('player.next')"
            :disabled="!player.hasNext"
            @click="player.next()"
          >
            <i class="pi pi-step-forward text-xl" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="fs-transport-btn"
            :aria-label="t('player.skipForward')"
            :title="t('player.skipForward')"
            :disabled="!player.duration"
            @click="player.seekBy(15)"
          >
            <i class="pi pi-angle-double-right text-lg" aria-hidden="true" />
          </button>
        </div>

        <!-- Playback speed pills: outline-coloured labels, no heavy bright blocks -->
        <div class="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-2" role="group" :aria-label="t('player.speed')">
          <button
            v-for="rate in SPEEDS"
            :key="rate"
            type="button"
            class="min-h-11 min-w-12 rounded-full border px-3 text-sm font-medium tabular-nums touch-manipulation"
            :class="player.speed === rate ? 'border-highlight text-highlight' : 'border-white/15 text-on-band hover:text-white'"
            :aria-pressed="player.speed === rate ? 'true' : 'false'"
            @click="player.setSpeed(rate)"
          >{{ rate }}×</button>
        </div>

        <!-- Queue view -->
        <div v-if="queueOpen && queue.length" class="mt-4 shrink-0 space-y-2">
          <p class="px-1 text-xs font-medium text-highlight">{{ t('player.queue') }} ({{ queue.length }})</p>
          <ol class="max-h-56 overflow-y-auto rounded-card border border-white/10 bg-white/5 p-1.5">
            <li v-for="(item, i) in queue" :key="`${item.slug}-${i}`">
              <button
                type="button"
                class="flex min-h-12 w-full items-center gap-3 rounded-control px-3 py-2 text-start"
                :class="i === player.index ? 'text-highlight' : 'text-white hover:bg-white/5'"
                :aria-current="i === player.index ? 'true' : undefined"
                @click="player.playIndex(i)"
              >
                <i :class="['pi w-4 shrink-0 text-center text-xs', i === player.index ? 'pi-volume-up' : 'pi-play']" aria-hidden="true" />
                <span class="min-w-0 flex-1">
                  <span dir="auto" class="block line-clamp-1 text-sm font-medium">{{ item.title }}</span>
                  <span v-if="item.speaker" dir="auto" class="block truncate text-xs text-on-band">{{ item.speaker }}</span>
                </span>
                <span class="shrink-0 text-xs tabular-nums text-on-band">{{ i + 1 }}</span>
              </button>
            </li>
          </ol>
        </div>

        <div class="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <RouterLink
            :to="{ name: 'lesson', params: { lessonSlug: player.current.slug } }"
            class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-highlight no-underline"
            @click="emit('close')"
          >
            <i class="pi pi-book" aria-hidden="true" />
            {{ t('player.openLesson') }}
          </RouterLink>
          <button
            type="button"
            class="min-h-11 text-sm font-medium text-on-band hover:text-white"
            @click="stopAndExit"
          >
            {{ t('player.close') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime, SPEEDS } from '@/utils/lessonAudio'
import { useModalA11y } from '@/composables/useModalA11y'

const emit = defineEmits(['close'])

const { t } = useI18n()
const player = usePlayerStore()
const queueOpen = ref(false)
const dialogRef = ref(null)
// Component is mounted via v-if; mounted modal holds focus and locks page scroll.
const dialogVisible = ref(true)
useModalA11y(dialogVisible, () => emit('close'))

const queue = computed(() => player.queue || [])
const durationMax = computed(() => Math.max(1, Math.floor(player.duration || 0)))
const clampedPosition = computed(() => Math.min(durationMax.value, Math.max(0, Math.floor(player.position || 0))))
const remainingSeconds = computed(() => Math.max(0, (player.duration || 0) - (player.position || 0)))
// "Previous" restarts the current track once position > 3s, so it stays available once loaded.
const canPrevEnable = computed(() => player.hasItem)

function stopAndExit() {
  player.close()
  emit('close')
}

function onKeydown(e) {
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    player.seekBy(e.key === 'ArrowRight' ? 15 : -15)
  }
}

let sx = 0
let sy = 0
function onTouchStart(e) {
  // Only swipe-down from top area to minimise (never interfere with seek list scrolling).
  const p = e.touches?.[0]
  if (!p || p.clientY > 120) return
  sx = p.clientX
  sy = p.clientY
}
function onTouchEnd(e) {
  if (!sy) return
  const p = e.changedTouches?.[0]
  if (!p) return
  const dy = p.clientY - sy
  const dx = p.clientX - sx
  sy = 0
  if (dy > 80 && Math.abs(dy) > Math.abs(dx) * 2) emit('close')
}
</script>

<style scoped>
@reference '../../assets/main.css';
.fs-icon-btn { @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight; }
.fs-transport-btn { @apply inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-on-band hover:text-highlight disabled:opacity-35; }
.player-screen :focus-visible { outline-color: rgb(var(--highlight)); }

.fs-art {
  width: min(58vw, 236px);
  aspect-ratio: 1;
}
/* Keep all main controls visible on a standard phone screen without scrolling. */
@media (max-height: 720px) {
  .fs-art { width: min(44vw, 168px); }
  .fs-art-wrap { padding-top: 0.5rem; padding-bottom: 0.5rem; }
}
</style>
