<!-- The title band at the top of a page. Full width: place it beside PageShell, not inside it.
     `tabs` sits on the band's bottom edge; its links use BandTab styling (.band-tab). -->
<template>
  <header class="relative isolate overflow-hidden bg-band text-on-band">
    <div class="pattern-band" aria-hidden="true" />
    <div class="title-band" :class="{ 'title-band--tabs': $slots.tabs }">
      <h1 class="text-[clamp(32px,3.6vw,50px)] font-medium leading-[1.15] tracking-[-0.02em] text-white" dir="auto">{{ title }}</h1>
      <p v-if="description" class="mt-2.5 max-w-[720px] text-[18px]" dir="auto">{{ description }}</p>
      <slot name="meta" />
      <div v-if="$slots.actions" class="mt-6 flex flex-wrap items-center gap-3 pb-1">
        <slot name="actions" />
      </div>
      <div v-if="$slots.tabs" class="mt-[30px] flex gap-1 overflow-x-auto min-[1161px]:mt-auto">
        <slot name="tabs" />
      </div>
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>
