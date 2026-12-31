<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="detail">
    <AdminPageHeader :title="t('admin.feedback.title')" :description="t('admin.feedback.description')" />

    <AdminList
      :count="rows.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.feedback.emptyTitle')"
      :empty-text="t('admin.feedback.emptyDescription')"
    >
      <template #empty>
        <RouterLink :to="{ name: 'admin-curriculum' }" class="athar-btn-primary">{{ t('admin.feedback.openCurriculum') }}</RouterLink>
      </template>

      <li v-for="row in rows" :key="row.track_slug" class="px-4 py-5 sm:px-5">
        <div class="flex items-start justify-between gap-4 mb-4">
          <div class="min-w-0">
            <h2 class="text-base font-medium text-heading break-words">{{ row.track_slug }}</h2>
            <p class="text-xs text-quiet mt-0.5">{{ t('admin.feedback.responses', row.count) }}</p>
          </div>
          <div class="text-end shrink-0">
            <div class="flex items-center gap-1.5">
              <span class="text-2xl font-semibold text-heading">{{ row.average.toFixed(1) }}</span>
              <svg class="w-5 h-5 text-highlight" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
            </div>
          </div>
        </div>

        <!-- Distribution -->
        <div class="space-y-1.5 mb-4">
          <div v-for="n in [5,4,3,2,1]" :key="n" class="flex items-center gap-2 text-xs">
            <span class="w-3 text-quiet">{{ n }}</span>
            <svg class="w-3 h-3 text-highlight" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
            <div class="flex-1 h-2 bg-panel rounded-full overflow-hidden">
              <div class="h-full bg-highlight rounded-full" :style="{ width: fillWidth(pct(row, n)) }" />
            </div>
            <span class="w-6 text-end text-quiet">{{ row.distribution[String(n)] || 0 }}</span>
          </div>
        </div>

        <!-- Recent comments -->
        <div v-if="row.recent_comments.length" class="pt-4 border-t border-divider space-y-3">
          <p class="text-xs font-medium text-quiet">{{ t('admin.feedback.recentComments') }}</p>
          <div v-for="(c, i) in row.recent_comments" :key="i" class="text-sm">
            <div class="flex items-center gap-2 mb-1">
              <div v-if="c.user?.avatar_url" class="w-6 h-6 rounded-full overflow-hidden shrink-0 bg-panel">
                <img :src="c.user.avatar_url" class="w-full h-full object-cover" alt="" />
              </div>
              <div v-else class="w-6 h-6 rounded-full shrink-0 bg-navy/10 text-navy text-xs font-semibold flex items-center justify-center">
                {{ initials(c.user) }}
              </div>
              <span class="font-medium text-heading truncate">{{ displayName(c.user) }}</span>
              <span v-if="c.user?.joined_at" class="text-xs text-quiet shrink-0">{{ t('admin.feedback.joined', { date: formatDate(c.user.joined_at) }) }}</span>
            </div>
            <div class="flex items-center gap-1 mb-0.5">
              <svg v-for="s in c.rating" :key="s" class="w-3 h-3 text-highlight" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
            </div>
            <p class="text-body break-words">{{ c.comment }}</p>
          </div>
        </div>
      </li>
    </AdminList>
  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { useI18n } from 'vue-i18n'
import { ref, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/datetime'
import { percentOf, fillWidth } from '@/utils/chartData'
import AdminList from '@/components/admin/AdminList.vue'

const { t } = useI18n()

const rows = ref([])
const loading = ref(true)
const error = ref('')

function pct(row, n) {
  return percentOf(row.distribution[String(n)] || 0, row.count)
}

function displayName(u) {
  if (!u) return t('admin.feedback.deletedUser')
  return u.full_name || u.email || t('admin.feedback.unknown')
}

function initials(u) {
  const name = u ? (u.full_name || u.email || '?') : '?'
  return name.trim().charAt(0).toUpperCase()
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await adminApi.listFeedback()
  } catch {
    error.value = t('admin.feedback.loadError')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
