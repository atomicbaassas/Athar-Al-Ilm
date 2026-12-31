<template>
  <section id="hadith" class="bg-panel">
    <div class="mx-auto max-w-[1440px] px-[clamp(20px,7vw,100px)] py-[clamp(64px,7vw,104px)]">
      <div class="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
        <h2 class="m-0 max-w-[560px] flex-[1_1_420px] text-[clamp(30px,3.4vw,46px)] font-medium leading-[1.15] tracking-[-0.02em] text-heading">{{ total ? t('home.hadith.titleCount', { n: number(total) }) : t('home.hadith.title') }}</h2>
        <p class="m-0 max-w-[440px] flex-[1_1_340px]">{{ t('home.hadith.lead') }}</p>
      </div>
      <div v-dock="'hadithShelf'" class="shelf">
        <RouterLink
          v-for="book in books"
          :key="book.key"
          :to="{ path: '/hadith', query: { book: book.key } }"
          class="dock-item book"
          :class="{ thin: book.thin }"
          :style="book.style"
        >
          <span class="title">{{ book.name }}</span>
          <span class="cal" aria-hidden="true" :style="book.calStyle"></span>
          <span>{{ book.count ? number(book.count) : '\u00a0' }}</span>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ummahHadithApi } from '@/api/ummahHadith'
import { bookName } from '@/views/hadith/citations'
import { SHELF } from './shelf.js'

const { t, locale } = useI18n({ useScope: 'global' })
const collections = ref({})
const number = (n) => n.toLocaleString('en-US')

onMounted(async () => {
  try {
    const data = await ummahHadithApi.collections()
    collections.value = Object.fromEntries((data?.collections || []).map((c) => [c.key, c]))
  } catch {
    /* the shelf still links to every book, without counts */
  }
})

// A total is shown only when all nine books have a count.
const total = computed(() => {
  const counts = SHELF.map((b) => collections.value[b.key]?.total_hadiths)
  return counts.every(Boolean) ? counts.reduce((a, b) => a + b, 0) : 0
})

const books = computed(() => SHELF.map((b) => {
  const live = collections.value[b.key]
  const [w, h, up] = b.thin || []
  return {
    key: b.key,
    name: live ? bookName(live, locale.value) : b.name,
    count: live?.total_hadiths,
    thin: !!b.thin,
    style: {
      '--bg': b.bg,
      '--bg-dark': b.dark || b.bg,
      color: b.text,
      flex: b.fixed ? `0 0 ${b.fixed}px` : `${live?.total_hadiths || 1} 1 0`,
      minWidth: `${b.min || 0}px`,
      height: `${b.height}px`,
      padding: b.pad,
      fontSize: b.size === 17 ? undefined : `${b.size}px`,
    },
    calStyle: {
      background: b.cal,
      maskImage: `url("${b.art}")`,
      WebkitMaskImage: `url("${b.art}")`,
      ...(b.thin ? { '--w': `${w}px`, '--h': `${h}px`, '--up': `${up}px` } : {}),
    },
  }
}))
</script>

<style scoped>
.shelf { display: flex; align-items: flex-end; gap: 3px; margin-top: 86px; border-bottom: 10px solid rgb(var(--heading)); font-weight: 500; line-height: 1.3; }
.shelf::after { content: ""; position: absolute; bottom: -10px; height: 10px; left: calc(0px - var(--grow-l, 0px)); right: calc(0px - var(--grow-r, 0px)); background: rgb(var(--heading)); }
[data-theme='dark'] .shelf { border-bottom-color: #6F82BC; }
[data-theme='dark'] .shelf::after { background: #33468C; }
.book { position: relative; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; overflow: hidden; border-radius: 6px 6px 0 0; background: var(--bg); }
[data-theme='dark'] .book { background: var(--bg-dark); }
.cal { position: absolute; display: block; mask-size: contain; mask-position: center; mask-repeat: no-repeat; -webkit-mask-size: contain; -webkit-mask-position: center; -webkit-mask-repeat: no-repeat; width: calc((100% - 28px) * 0.7); height: calc((100% - 146px) * 0.7); left: calc(14px + (100% - 28px) * 0.15); top: calc(84px + (100% - 146px) * 0.15); }
.thin .title { writing-mode: vertical-rl; }
.thin .cal { width: var(--w); height: var(--h); left: calc(50% + var(--h) / 2 - 3px); top: calc(50% - var(--up)); transform: rotate(90deg); transform-origin: 0 0; }
@media (max-width: 1240px) {
  .book:not(.thin) { min-width: 104px !important; }
  .book:not(.thin) .title { font-size: 18px; }
}
@media (max-width: 1100px) {
  .book.thin { min-width: 46px !important; flex-basis: 46px !important; }
  .thin .cal { display: none; }
}
@media (max-width: 920px) {
  .shelf { --dock: 0; flex-direction: column; align-items: stretch; gap: 4px; margin-top: 32px; border-bottom: 0; }
  .shelf::after { display: none; }
  .book { height: auto !important; flex: none !important; width: auto; min-width: 0 !important; flex-direction: row; align-items: center; min-height: 56px; border-radius: 0 6px 6px 0; }
  .title { white-space: nowrap; }
  .thin .title { writing-mode: horizontal-tb; }
  .cal, .thin .cal { display: block; position: static; transform: none; margin: -9px 6px -9px auto; margin-inline: auto 6px; width: 110px; height: 46px; flex: 0 1 auto; min-width: 0; mask-position: right center; -webkit-mask-position: right center; }
  .thin .cal { height: 24px; margin-block: 0; }
}
</style>
