<!--
  The reciter's name in the player, which opens every reciter in a sheet with a search.
  The slot is a second line under the name. The page watches `reciterId` and starts the same ayah again.
-->
<template>
  <button
    type="button"
    data-reciter
    class="flex min-h-11 max-w-full flex-col justify-center rounded-control text-start"
    aria-haspopup="dialog"
    :aria-expanded="choosing ? 'true' : 'false'"
    @click="choosing = true"
  >
    <span class="flex max-w-full items-center gap-1.5 text-sm font-medium text-heading">
      <span class="sr-only">{{ t('quran.reciterLabel') }}: </span>
      <span class="truncate">{{ nameOf(current) }}</span>
      <i class="pi pi-chevron-down shrink-0 text-xs" aria-hidden="true" />
    </span>
    <slot />
  </button>

  <SheetPanel v-if="choosing" modal :title="t('quran.reciterLabel')" @close="choosing = false">
    <div ref="root" class="min-h-[70dvh]">
      <!-- The search stays in view while the list scrolls. -->
      <div class="sticky top-0 z-10 bg-page pb-3 pt-2 lg:bg-panel">
        <SearchBox v-model="text" :label="t('quran.searchReciters')" autocomplete="off" />
      </div>
      <ul v-if="found.length" class="border-t border-divider">
        <li v-for="reciter in found" :key="reciter.id" class="border-b border-divider">
          <button
            type="button"
            class="flex min-h-[60px] w-full items-center gap-3 px-3 py-2 text-start font-medium text-heading hover:bg-panel"
            :class="reciter.id === current.id ? 'bg-now' : ''"
            :aria-current="reciter.id === current.id ? 'true' : undefined"
            @click="choose(reciter.id)"
          >
            <span class="min-w-0 flex-1">{{ nameOf(reciter) }}</span>
            <i v-if="reciter.id === current.id" class="pi pi-check shrink-0" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <p v-else class="py-4">{{ t('quran.noReciterMatch') }}</p>
    </div>
  </SheetPanel>
</template>

<script setup>
import { computed, nextTick, ref, unref, watch } from 'vue'
import { getReciterById, QURAN_RECITERS } from '@/api/quran'
import SearchBox from '@/components/common/SearchBox.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
import { matches, normalizeForSearch } from '@/views/hadith/hadithSearch'
import { usePlayer } from './playerState'

const { bag, t, locale } = usePlayer()

const choosing = ref(false)
const text = ref('')
const root = ref(null)
const current = computed(() => getReciterById(unref(bag.reciterId)))
const nameOf = (reciter) => (locale.value === 'ar' ? reciter.labelAr : reciter.label)
const found = computed(() => QURAN_RECITERS.filter(r => matches(normalizeForSearch(`${r.label} ${r.labelAr}`), text.value)))

function choose(id) {
  bag.reciterId.value = id
  choosing.value = false
}

// Opens with an empty search, on the reciter being heard.
watch(choosing, async (open) => {
  if (!open) return
  text.value = ''
  await nextTick()
  root.value?.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'center' })
})
</script>
