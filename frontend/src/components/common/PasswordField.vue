<!-- A password box with an eye button to show or hide what was typed. Other attributes go to the input. -->
<template>
  <div class="relative" :dir="$attrs.dir">
    <input v-bind="$attrs" v-model="model" :type="shown ? 'text' : 'password'" class="pe-14" autocapitalize="off" spellcheck="false">
    <!-- mousedown.prevent keeps the cursor in the box -->
    <button
      type="button"
      class="absolute inset-y-0 end-1 my-auto flex h-11 w-11 items-center justify-center rounded-full text-body transition-colors hover:text-heading"
      :aria-label="t(shown ? 'auth.hidePassword' : 'auth.showPassword')"
      :title="t(shown ? 'auth.hidePassword' : 'auth.showPassword')"
      @mousedown.prevent
      @click="shown = !shown"
    >
      <i class="pi text-[18px]" :class="shown ? 'pi-eye-slash' : 'pi-eye'" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })
const model = defineModel({ type: String, default: '' })
const shown = ref(false)
const { t } = useI18n()
</script>
