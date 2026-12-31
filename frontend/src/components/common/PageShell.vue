<!-- The one page container. list: browse and overview; detail: one record; reading: long-form. -->
<template>
  <div class="page-shell" :class="`page-shell--${width}`">
    <slot />
  </div>
</template>

<script setup>
defineProps({ width: { type: String, default: 'list' } })
</script>
