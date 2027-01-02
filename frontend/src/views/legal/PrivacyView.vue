<template>
  <!-- Pattern: Marketing — legal -->
  <div>
    <PageHeader :title="t('privacy.title')" :description="t('privacy.lastUpdated')" />
    <PageShell width="reading">
    <div class="legal">

      <p v-if="locale !== 'en'"><strong>{{ t('englishPrevails') }}</strong></p>

      <i18n-t keypath="privacy.intro" tag="p" scope="parent">
        <template #link><a href="https://atharulilm.or.tz">atharulilm.or.tz</a></template>
      </i18n-t>

      <h2>{{ t('privacy.collectTitle') }}</h2>
      <ul>
        <i18n-t keypath="privacy.account" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.accountLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.learning" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.learningLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.location" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.locationLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.recordings" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.recordingsLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.events" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.eventsLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.usage" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.usageLabel') }}</strong></template>
        </i18n-t>
        <i18n-t keypath="privacy.technical" tag="li" scope="parent">
          <template #label><strong>{{ t('privacy.technicalLabel') }}</strong></template>
        </i18n-t>
      </ul>

      <h2>{{ t('privacy.useTitle') }}</h2>
      <ul>
        <li>{{ t('privacy.useAccount') }}</li>
        <li>{{ t('privacy.useProgress') }}</li>
        <li>{{ t('privacy.useImprove') }}</li>
        <li>{{ t('privacy.useProtect') }}</li>
      </ul>

      <h2>{{ t('privacy.cookiesTitle') }}</h2>
      <p>{{ t('privacy.cookies') }}</p>

      <h2>{{ t('privacy.storedTitle') }}</h2>
      <p>{{ t('privacy.stored') }}</p>

      <h2>{{ t('privacy.sharingTitle') }}</h2>
      <p>{{ t('privacy.sharing') }}</p>

      <h2>{{ t('privacy.rightsTitle') }}</h2>
      <ul>
        <li>{{ t('privacy.rightAccess') }}</li>
        <li>{{ t('privacy.rightDelete') }} {{ t('privacy.deletion') }}</li>
        <li>{{ t('privacy.rightOptOut') }}</li>
      </ul>

      <h2>{{ t('privacy.childrenTitle') }}</h2>
      <p>{{ t('privacy.children') }}</p>

      <h2>{{ t('privacy.changesTitle') }}</h2>
      <p>{{ t('privacy.changes') }}</p>

      <h2>{{ t('contact') }}</h2>
      <i18n-t keypath="privacy.contact" tag="p" scope="parent">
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
  title: t('privacy.title'),
  description: t('privacy.seoDescription'),
  url: `${SEO_ORIGIN}/privacy`,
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
