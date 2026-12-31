<template>
  <!-- Pattern: Settings / Configuration -->
  <PageShell class="space-y-8" width="detail">

    <!-- Header -->
    <AdminPageHeader :title="t('admin.translations.title')" :description="t('admin.translations.description')" />

    <div v-if="error" role="alert" class="rounded-[14px] border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{{ error }}</div>

    <div v-if="loading" class="space-y-3 animate-pulse">
      <div class="bg-panel rounded-[14px] h-40" />
      <div class="bg-panel rounded-[14px] h-64" />
    </div>

    <template v-else>
      <!-- Gemini settings -->
      <section class="athar-card">
        <div class="mb-3">
          <h2 class="font-semibold text-heading">Gemini</h2>
          <p class="text-xs text-quiet mt-0.5">{{ t('admin.translations.geminiHelp') }}</p>
        </div>
        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label for="translations-model" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.translations.model') }}</label>
            <input id="translations-model" v-model="form.model" type="text" dir="ltr" placeholder="gemini-flash-lite-latest"
              class="athar-control" />
          </div>
          <div>
            <label class="block text-sm font-medium text-body mb-1.5">
              {{ t('admin.translations.apiKey') }}
              <span v-if="hasKey" class="text-heading font-normal">
                {{ t(keySource === 'env' ? 'admin.translations.keySetEnv' : 'admin.translations.keySet', { hint: keyHint }) }}
              </span>
              <span v-else class="text-warn font-normal">{{ t('admin.translations.notSet') }}</span>
            </label>
            <PasswordField :aria-label="t('admin.translations.keyAria')" v-model="keyInput" autocomplete="off" dir="ltr"
              :placeholder="hasKey ? t('admin.translations.replaceKey') : t('admin.translations.pasteKey')"
              class="athar-control" />
            <button v-if="hasKey && keySource === 'admin'" type="button" @click="clearKey = !clearKey"
              class="mt-1.5 min-h-11 text-sm" :class="clearKey ? 'text-danger font-semibold' : 'text-quiet hover:text-danger'">
              {{ clearKey ? t('admin.translations.willRemove') : t('admin.translations.removeKey') }}
            </button>
          </div>
          <div class="sm:col-span-2">
            <details>
              <summary class="min-h-11 content-center text-sm font-medium text-body cursor-pointer select-none">{{ t('admin.translations.instructionsSummary') }}</summary>
              <textarea :aria-label="t('admin.translations.instructions')" v-model="form.system_instruction" rows="6"
                class="athar-control mt-2 font-mono leading-relaxed resize-y"></textarea>
              <p class="text-xs text-quiet mt-1">{{ t('admin.translations.instructionsHelp') }}</p>
            </details>
          </div>
        </div>
      </section>

      <!-- Languages list -->
      <section>
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-semibold text-heading">{{ t('admin.translations.offered') }}</h2>
            <i18n-t keypath="admin.translations.nameHelp" tag="p" class="text-xs text-quiet mt-0.5" scope="global">
              <template #name><span class="font-medium">{{ t('admin.common.name') }}</span></template>
            </i18n-t>
          </div>
          <button @click="addLanguage" type="button" class="athar-btn-secondary">
            <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.common.add') }}
          </button>
        </div>

        <div class="rounded-[14px] border border-divider bg-card">
        <div v-if="!languages.length" class="px-5 py-12 text-center text-sm text-quiet">
          {{ t('admin.translations.empty') }}
        </div>

        <div v-else class="divide-y divide-divider">
          <div v-for="(lang, i) in languages" :key="i" class="px-5 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <div class="sm:col-span-4">
              <label class="block text-xs font-medium text-quiet mb-1 sm:hidden">{{ t('admin.common.name') }}</label>
              <input :aria-label="t('admin.translations.nameAria')" v-model="lang.name" type="text" placeholder="Hinglish"
                class="athar-control" />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-xs font-medium text-quiet mb-1 sm:hidden">{{ t('admin.translations.code') }}</label>
              <input :aria-label="t('admin.translations.codeAria')" v-model="lang.code" type="text" dir="ltr" :placeholder="slugify(lang.name) || t('admin.translations.codePlaceholder')"
                class="athar-control font-mono" />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-xs font-medium text-quiet mb-1 sm:hidden">{{ t('admin.translations.nativeName') }}</label>
              <input :aria-label="t('admin.translations.nativeName')" v-model="lang.native_name" type="text" :placeholder="t('admin.translations.nativePlaceholder')"
                class="athar-control" />
            </div>
            <div class="sm:col-span-2 flex items-center justify-between gap-3">
              <label class="inline-flex min-h-11 items-center gap-1.5 text-sm text-body cursor-pointer" :title="t('admin.translations.rtlTitle')">
                <input v-model="lang.rtl" type="checkbox" class="rounded border-field text-navy focus:ring-navy/40" /> {{ t('admin.translations.rtl') }}
              </label>
              <label class="inline-flex min-h-11 items-center gap-1.5 text-sm text-body cursor-pointer" :title="t('admin.translations.showTitle')">
                <input v-model="lang.enabled" type="checkbox" class="rounded border-field text-navy focus:ring-navy/40" /> {{ t('admin.translations.on') }}
              </label>
              <button v-tooltip.top="t('admin.common.remove')" @click="languages.splice(i, 1)" type="button" :aria-label="t('admin.common.remove')"
                class="min-h-11 min-w-11 w-11 h-11 rounded-lg inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors shrink-0">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </div>
        </div>
        </div>
      </section>

      <!-- Save bar -->
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" @click="save" :disabled="saving" class="athar-btn-primary">
          {{ saving ? t('admin.common.saving') : t('admin.translations.saveChanges') }}
        </button>
        <span v-if="saved" class="text-sm text-heading font-semibold">{{ t('admin.common.saved') }} ✓</span>
        <span v-if="saveError" role="alert" class="text-sm text-danger">{{ saveError }}</span>
      </div>
    </template>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { useI18n } from 'vue-i18n'
import { ref, reactive, onMounted } from 'vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { adminApi } from '@/api/admin'

const { t } = useI18n()

const loading = ref(true)
const error = ref('')
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')

const form = reactive({ model: '', system_instruction: '' })
const languages = ref([])
const hasKey = ref(false)
const keyHint = ref('')
const keySource = ref('none')
const keyInput = ref('')
const clearKey = ref(false)

function slugify(text) {
  return (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function addLanguage() {
  languages.value.push({ code: '', name: '', native_name: '', rtl: false, enabled: true })
}

function applySettings(s) {
  form.model = s.model || ''
  form.system_instruction = s.system_instruction || ''
  languages.value = (s.languages || []).map(l => ({
    code: l.code || '', name: l.name || '', native_name: l.native_name || '',
    rtl: !!l.rtl, enabled: l.enabled !== false,
  }))
  hasKey.value = !!s.has_key
  keyHint.value = s.key_hint || ''
  keySource.value = s.key_source || 'none'
  keyInput.value = ''
  clearKey.value = false
}

async function save() {
  saveError.value = ''
  // Validate languages have a name; derive code if blank.
  const cleaned = languages.value
    .map(l => ({ ...l, name: (l.name || '').trim(), code: (l.code || '').trim() || slugify(l.name) }))
    .filter(l => l.name)
  if (cleaned.length !== languages.value.filter(l => (l.name || '').trim() || (l.code || '').trim()).length) {
    saveError.value = t('admin.translations.needName')
    return
  }

  const payload = {
    model: form.model.trim(),
    system_instruction: form.system_instruction,
    languages: cleaned,
  }
  if (clearKey.value) payload.clear_key = true
  else if (keyInput.value.trim()) payload.gemini_api_key = keyInput.value.trim()

  saving.value = true
  try {
    const s = await adminApi.updateTranslationSettings(payload)
    applySettings(s)
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
  } catch (e) {
    saveError.value = e?.response?.data?.languages || t('admin.translations.saveError')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    applySettings(await adminApi.getTranslationSettings())
  } catch {
    error.value = t('admin.translations.loadError')
  } finally {
    loading.value = false
  }
})
</script>
