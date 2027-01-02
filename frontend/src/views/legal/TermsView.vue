<template>
  <!-- Pattern: Marketing — legal -->
  <div>
    <PageHeader :title="t('terms.title')" :description="t('lastUpdated')" />
    <PageShell width="reading">
    <div class="legal">

      <p v-if="locale !== 'en'"><strong>{{ t('englishPrevails') }}</strong></p>

      <i18n-t keypath="terms.intro" tag="p" scope="parent">
        <template #link><a href="https://atharulilm.or.tz">atharulilm.or.tz</a></template>
      </i18n-t>

      <h2>{{ t('terms.aboutTitle') }}</h2>
      <p>{{ t('terms.about') }}</p>

      <h2>{{ t('terms.accountTitle') }}</h2>
      <ul>
        <li>{{ t('terms.accountAccurate') }}</li>
        <li>{{ t('terms.accountPassword') }}</li>
        <li>{{ t('terms.accountNotify') }}</li>
        <li>{{ t('terms.accountSuspend') }}</li>
      </ul>

      <h2>{{ t('terms.useTitle') }}</h2>
      <p>{{ t('terms.useLead') }}</p>
      <ul>
        <li>{{ t('terms.useUnlawful') }}</li>
        <li>{{ t('terms.useAttack') }}</li>
        <li>{{ t('terms.useMisrepresent') }}</li>
        <li>{{ t('terms.useScrape') }}</li>
      </ul>

      <h2>{{ t('terms.ipTitle') }}</h2>
      <i18n-t keypath="terms.ip" tag="p" scope="parent">
        <template #link><a href="https://github.com/atomicbaassas/Athar-Al-Ilm" target="_blank" rel="noopener noreferrer">GitHub</a></template>
      </i18n-t>

      <h2>{{ t('terms.religiousTitle') }}</h2>
      <p>{{ t('terms.religious') }}</p>

      <h2>{{ t('terms.warrantyTitle') }}</h2>
      <p>{{ t('terms.warranty') }}</p>

      <h2>{{ t('terms.liabilityTitle') }}</h2>
      <p>{{ t('terms.liability') }}</p>

      <h2>{{ t('terms.linksTitle') }}</h2>
      <p>{{ t('terms.links') }}</p>

      <h2>{{ t('terms.changesTitle') }}</h2>
      <p>{{ t('terms.changes') }}</p>

      <h2>{{ t('contact') }}</h2>
      <i18n-t keypath="terms.contact" tag="p" scope="parent">
        <template #email><a href="mailto:admin@atharulilm.or.tz">admin@atharulilm.or.tz</a></template>
      </i18n-t>
    </div>
    </PageShell>
  </div>
</template>

<script setup>
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { useI18n } from 'vue-i18n'
import messages from '@/i18n/pages/legal.json'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const { t, locale } = useI18n({ messages })

useSeo(() => ({
  title: t('terms.title'),
  description: t('terms.seoDescription'),
  url: `${SEO_ORIGIN}/terms`,
}))
</script>

<style scoped>
@reference '../../assets/main.css';
.legal { color: rgb(var(--body)); }
.legal :deep(p) { line-height: 1.75; margin-bottom: 1rem; color: rgb(var(--body)); }
.legal :deep(h2) {
  font-size: theme(--text-2xl);
  font-weight: 500;
  line-height: 1.3;
  color: rgb(var(--heading));
  margin-top: 2.25rem;
  margin-bottom: 0.75rem;
}
.legal :deep(ul) { list-style: disc; padding-inline-start: 1.5rem; margin-bottom: 1rem; }
.legal :deep(li) { line-height: 1.7; margin-bottom: 0.5rem; color: rgb(var(--body)); }
.legal :deep(a) { color: rgb(var(--heading)); text-decoration: underline; text-underline-offset: 2px; }
.legal :deep(a:hover) { color: rgb(var(--link-hover)); }
</style>
