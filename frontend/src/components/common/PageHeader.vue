<!-- The title band at the top of a page. Full width: place it beside PageShell, not inside it.
     `tabs` sits on the band's bottom edge; its links use BandTab styling (.band-tab). -->
<template>
  <header class="relative isolate overflow-hidden bg-band text-on-band">
    <div class="pattern-band" aria-hidden="true" />
    <div class="title-band" :class="{ 'title-band--tabs': $slots.tabs }">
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
defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
})
</script>
