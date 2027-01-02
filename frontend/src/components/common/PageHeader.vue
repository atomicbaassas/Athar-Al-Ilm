<!-- The title band at the top of a page. Full width: place it beside PageShell, not inside it.
     `tabs` sits on the band's bottom edge; its links use BandTab styling (.band-tab). -->
<template>
  <header class="under-bar relative isolate overflow-hidden bg-band text-on-band">
    <div class="pattern-band" aria-hidden="true" />
    <div class="title-band" :class="{ 'title-band--tabs': $slots.tabs, 'max-lg:pt-3.5': phoneBand }">
      <!-- The site header is hidden here on phones (see App.vue). -->
      <div v-if="phoneBand" class="mb-3 flex items-center justify-between gap-3 lg:hidden">
        <BrandLockup on-band />
        <PhoneMenu on-band />
      </div>
      <!-- Without a title the band holds its place while the record loads. -->
      <component :is="title ? 'h1' : 'div'" class="text-6xl font-medium leading-[1.15] tracking-[-0.02em] text-white"><bdi>{{ title || '\u00a0' }}</bdi></component>
      <p v-if="description" class="mt-2.5 max-w-[720px] text-lg"><bdi>{{ description }}</bdi></p>
      <slot name="meta" />
      <div v-if="$slots.actions" class="mt-6 flex flex-wrap items-center gap-3">
        <slot name="actions" />
      </div>
      <div v-if="$slots.tabs" class="no-scrollbar -mx-2 mt-[22px] flex gap-1 overflow-x-auto px-2 min-[1161px]:mt-auto">
        <slot name="tabs" />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import BrandLockup from '@/components/common/BrandLockup.vue'
import PhoneMenu from '@/components/common/PhoneMenu.vue'

const route = useRoute()
const phoneBand = computed(() => Boolean(route?.meta?.phoneBand))

defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
})
</script>
