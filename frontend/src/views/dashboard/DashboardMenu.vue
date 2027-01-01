<!-- The dashboard's own navigation: a side menu on wide screens, a bottom bar on phones. -->
<template>
  <aside class="side bg-side-menu text-white" :class="{ 'side--above-player': player.hasItem }">
    <div class="pattern-side motif max-[799px]:hidden" aria-hidden="true" />
    <div>
      <div class="mb-[26px] ms-1.5 max-[799px]:hidden"><BrandLockup on-band class="brand" /></div>
      <nav v-dock="'dashboardMenu'" :aria-label="t('nav.mainNav')" class="menu font-medium">
        <RouterLink
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          class="dock-item item"
          :class="item.to === '/dashboard' ? 'item--accent font-semibold' : 'text-white'"
          :aria-current="item.to === '/dashboard' ? 'page' : undefined"
        >
          <svg class="dock-grow shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path :d="item.icon" /></svg>
          {{ t(item.label) }}
        </RouterLink>
      </nav>
    </div>
    <div class="flex flex-col gap-2.5 max-[799px]:hidden">
      <div class="tools flex gap-2.5">
        <LanguageSelect on-band class="min-w-0 flex-1" />
        <ThemeToggle on-band />
      </div>
      <RouterLink v-if="auth.hasAdminAccess" to="/admin" class="foot-link">{{ t('nav.admin') }}</RouterLink>
      <button type="button" class="foot-link" @click="logout">{{ t('nav.logout') }}</button>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { usePlayerStore } from '@/stores/player'
import BrandLockup from '@/components/common/BrandLockup.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
import { syncSaved } from '@/views/hadith/savedHadith.js'

const auth = useAuthStore()
const player = usePlayerStore()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })

const items = computed(() => [
  { to: '/dashboard', label: 'dashboard.overview', icon: 'M5 21V11a7 7 0 0 1 14 0v10z' },
  { to: '/learn', label: 'nav.learn', icon: 'M4 16v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM20 15h-3v5h3z' },
  { to: '/quran', label: 'nav.quran', icon: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14' },
  { to: '/hadith', label: 'nav.hadith', icon: 'M7 4h11v16H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 18a2 2 0 0 1 2-2h11M9 8h5' },
  { to: '/library', label: 'nav.library', icon: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3-1 2 15-3 1z' },
  ...(auth.can('videos') ? [{ to: '/videos', label: 'nav.videos', icon: 'M4 6h11v12H4zM15 10l5-3v10l-5-3z' }] : []),
])

function logout() {
  auth.logout()
  syncSaved()
  router.push('/')
}
</script>

<style scoped>
.side { position: relative; isolation: isolate; box-sizing: border-box; display: flex; flex: 0 0 236px; flex-direction: column; justify-content: space-between; gap: 32px; padding: 26px 18px 30px; }
.motif { position: absolute; z-index: -1; left: 0; bottom: 172px; width: 172px; height: 260px; transform: scaleX(-1); }
[dir='rtl'] .motif { left: auto; right: 0; transform: none; }
.brand :deep(svg) { width: 34px; height: 34px; color: #FDB93F; }
.menu { display: flex; flex-direction: column; gap: 4px; }
.item { display: flex; min-height: 48px; align-items: center; gap: 14px; border-radius: 999px; padding: 0 14px; }
/* Only the icon stroke and label take the accent colour — never the whole icon container. */
.item--accent, .item--accent:hover { color: #FDB93F; }
.tools :deep(button) { width: 46px; height: 46px; border-color: #4E6680; }
.tools :deep(select) { width: 100%; min-height: 46px; border-color: #4E6680; }
.foot-link { display: flex; min-height: 44px; align-items: center; padding: 0 14px; font-weight: 500; color: #fff; }
@media (max-width: 799px) {
  .side {
    order: 2; position: sticky; bottom: max(10px, env(safe-area-inset-bottom)); z-index: 30;
    flex: 0 1 auto; width: auto; margin: 8px 10px calc(10px + env(safe-area-inset-bottom)); padding: 6px 4px;
    border-radius: 20px; box-shadow: 0 8px 28px rgba(6, 18, 56, 0.28);
  }
  .side--above-player { bottom: calc(6.9rem + env(safe-area-inset-bottom)); }
  .menu { --dock: 0; flex-direction: row; justify-content: space-between; gap: 2px; overflow-x: auto; scrollbar-width: none; }
  .item { flex: 1 1 auto; min-width: max-content; flex-direction: column; justify-content: center; gap: 3px; border-radius: 14px; padding: 7px 6px; font-size: 14px; line-height: 1.2; white-space: nowrap; }
}
</style>
