<!--
  The one filter control: an icon button beside a SearchBox, and a sheet with every filter, sort and
  view choice of the list. Each group is { label, options: [{ value, label, lang?, image? }], model, off }:
  `model` is the ref the choice is written to and `off` its value when nothing is chosen.
  With one group a choice closes the sheet; with more it stays open.
-->
<template>
  <button
    v-if="shown.length"
    v-bind="$attrs"
    type="button"
    class="athar-icon-btn athar-icon-btn--field relative"
    :class="count ? 'athar-icon-btn--on' : ''"
    :aria-label="count ? t('filters.openCount', { n: count }) : t('filters.title')"
    :title="t('filters.title')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = true"
  >
    <i class="pi pi-sliders-h" aria-hidden="true" />
    <span v-if="count" aria-hidden="true" class="absolute -end-1.5 -top-1.5 inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-card bg-heading px-1 text-xs font-semibold tabular-nums text-card">{{ count }}</span>
  </button>

  <SheetPanel v-if="open" modal :title="t('filters.title')" @close="open = false">
    <section v-for="(group, i) in shown" :key="group.label" role="group" :aria-labelledby="`${id}-${i}`">
      <h3 :id="`${id}-${i}`" class="mb-1 text-sm font-medium text-body">{{ group.label }}</h3>
      <ul class="m-0 list-none divide-y divide-divider p-0">
        <li v-for="option in group.options" :key="option.value">
          <button
            type="button"
            class="flex min-h-[52px] w-full items-center gap-3.5 text-start text-heading"
            :class="{ 'font-semibold': isOn(group, option) }"
            :aria-pressed="isOn(group, option) ? 'true' : 'false'"
            @click="choose(group, option)"
          >
            <img v-if="option.image" :src="option.image" alt="" class="h-5 w-5 shrink-0 object-cover">
            <span class="min-w-0 flex-1" :lang="option.lang"><bdi>{{ option.label }}</bdi></span>
            <i v-if="isOn(group, option)" class="pi pi-check shrink-0" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>
    <button v-if="count && shown.length > 1" type="button" class="athar-btn-secondary w-full" @click="reset">{{ t('filters.reset') }}</button>
  </SheetPanel>
</template>

<script setup>
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import SheetPanel from '@/components/common/SheetPanel.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({ groups: { type: Array, required: true } })
const { t } = useI18n({ useScope: 'global' })
const id = useId()
const open = ref(false)

// A group with nothing to choose between is left out.
const shown = computed(() => props.groups.filter((group) => group.options.length > 1))
const count = computed(() => shown.value.filter((group) => group.model.value !== group.off).length)
const isOn = (group, option) => group.model.value === option.value

function choose(group, option) {
  group.model.value = option.value
  if (shown.value.length === 1) open.value = false
}

// Only what is set is written back, so a page that keeps a choice in its address changes it once.
function reset() {
  for (const group of shown.value) if (group.model.value !== group.off) group.model.value = group.off
  open.value = false
}
</script>
