<!-- The one card behind log in, sign up and the password pages: navy title area, form, link strip. -->
<template>
  <div class="flex min-h-[calc(100vh-80px)] items-start justify-center px-4 py-10 sm:px-5 sm:py-14">
    <section class="w-full max-w-[460px] overflow-hidden rounded-[20px] border border-divider bg-card shadow-[0_18px_50px_-24px_rgb(6_18_56/0.35)]">
      <header class="relative isolate overflow-hidden bg-band px-6 py-7 text-on-band sm:px-9 sm:py-8">
        <div class="auth-motif pattern-corner" aria-hidden="true" />
        <h1 class="text-balance text-[28px] font-medium leading-tight tracking-[-0.015em] text-white sm:text-[30px]">{{ title }}</h1>
        <p v-if="subtitle" class="mt-2 max-w-[32ch]">{{ subtitle }}</p>
      </header>
      <div class="px-6 py-7 sm:px-9 sm:py-8">
        <slot />
      </div>
      <p v-if="$slots.footer" class="border-t border-divider bg-panel px-6 py-2.5 text-center text-body sm:px-9">
        <slot name="footer" />
      </p>
    </section>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<style scoped>
.auth-motif { position: absolute; z-index: -1; right: 0; top: 0; width: 118px; height: 116px; transform: scaleY(-1); }
@media (max-width: 480px) { .auth-motif { width: 84px; height: 82px; opacity: .6; } }
[dir='rtl'] .auth-motif { right: auto; left: 0; transform: scale(-1); }
</style>
