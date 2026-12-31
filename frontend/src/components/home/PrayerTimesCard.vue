<template>
  <aside
    data-h-prayer
    class="prayer-card w-full"
    :aria-label="t('home.prayer.ariaLabel')"
  >
    <div class="prayer-card__surface">
      <div class="prayer-card__grid">
        <div class="prayer-card__lead">
          <div class="prayer-card__title-row">
            <span class="prayer-card__eyebrow">{{ t('home.prayer.until') }}</span>
            <h2 class="prayer-card__next-name">
              {{ t(`home.prayer.${schedule.nextId || 'fajr'}`) }}
            </h2>
            <span
              v-if="schedule.currentId"
              class="prayer-card__now-badge"
            >
              {{ t('home.prayer.now') }} · {{ t(`home.prayer.${schedule.currentId}`) }}
            </span>
          </div>
          <div class="prayer-card__countdown-row">
            <p
              class="prayer-card__countdown"
              :aria-live="countdownMs < 60_000 ? 'polite' : 'off'"
            >
              {{ countdownLabel }}
            </p>
            <p class="prayer-card__remaining-hint">
              {{ t('home.prayer.remaining') }}
            </p>
          </div>
        </div>

        <div class="prayer-card__schedule">
          <ul class="prayer-card__times" role="list">
            <li
              v-for="row in prayerRows"
              :key="row.id"
              class="prayer-card__slot"
              :class="{
                'is-current': row.isCurrent,
                'is-next': row.isNext && !row.isCurrent,
              }"
            >
              <span class="prayer-card__slot-name">{{ t(`home.prayer.${row.id}`) }}</span>
              <time
                class="prayer-card__slot-time"
                :datetime="row.at.toISOString()"
              >{{ formatClock(row.at) }}</time>
            </li>
          </ul>

          <div class="prayer-card__footer">
            <div class="prayer-card__location">
              <MapPin class="prayer-card__pin" aria-hidden="true" />
              <span>{{ t(locationLabelKey) }}</span>
              <span class="prayer-card__method-sep" aria-hidden="true">·</span>
              <span class="prayer-card__method">{{ t('home.prayer.methodNote') }}</span>
            </div>
            <div class="prayer-card__actions">
              <button
                v-if="geoStatus !== 'resolved' && locationSource !== 'ip' && locationSource !== 'stored'"
                type="button"
                class="prayer-card__action"
                @click="requestIpLocation"
              >
                {{ t('home.prayer.useLocation') }}
              </button>
              <button
                type="button"
                class="prayer-card__action"
                :aria-expanded="showCityPicker ? 'true' : 'false'"
                @click="showCityPicker = !showCityPicker"
              >
                {{ t('home.prayer.changeCity') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="showCityPicker"
        class="prayer-card__picker"
        role="listbox"
        :aria-label="t('home.prayer.changeCity')"
      >
        <button
          v-for="city in cityOptions"
          :key="city.id"
          type="button"
          role="option"
          class="prayer-card__city"
          :class="{ 'is-active': cityId === city.id }"
          :aria-selected="cityId === city.id ? 'true' : 'false'"
          @click="selectCity(city)"
        >
          {{ t(city.nameKey) }}
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { MapPin } from '@lucide/vue'
import { usePrayerTimes } from '@/composables/usePrayerTimes'

const { t } = useI18n()
const {
  schedule,
  prayerRows,
  countdownLabel,
  countdownMs,
  locationSource,
  locationLabelKey,
  cityId,
  geoStatus,
  showCityPicker,
  cityOptions,
  selectCity,
  requestIpLocation,
  formatClock,
} = usePrayerTimes()
</script>

<style scoped>
.prayer-card {
  --prayer-green: #0b3d2e;
  --prayer-mint: #9fd5c0;
  --prayer-ink: rgba(255, 255, 255, 0.92);
  --prayer-muted: rgba(255, 255, 255, 0.62);
  --prayer-faint: rgba(255, 255, 255, 0.36);
  --prayer-radius: 1rem;
  --prayer-inset: 1.15rem;
}

.prayer-card__surface {
  position: relative;
  padding: var(--prayer-inset) 1.25rem;
  border-radius: var(--prayer-radius);
  background: var(--prayer-green);
  border: 1px solid rgba(159, 213, 192, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 4px 16px rgba(0, 0, 0, 0.14);
  overflow: hidden;
}

.prayer-card__grid {
  position: relative;
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  align-items: center;
}

@media (min-width: 900px) {
  .prayer-card__grid {
    grid-template-columns: minmax(15.5rem, 1fr) minmax(0, 2fr);
    gap: 1.5rem;
  }
}

.prayer-card__lead {
  position: relative;
}

.prayer-card__eyebrow {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--prayer-mint);
}

.prayer-card__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.6rem;
}

.prayer-card__next-name {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--prayer-ink);
  line-height: 1.2;
  text-wrap: balance;
}

.prayer-card__now-badge {
  font-size: 0.75rem;
  color: var(--prayer-green);
  background: rgba(159, 213, 192, 0.92);
  padding: 0.15rem 0.5rem;
  border-radius: 0.375rem;
  font-weight: 600;
}

.prayer-card__countdown-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  margin-block-start: 0.35rem;
}

.prayer-card__countdown {
  margin: 0;
  font-size: clamp(1.85rem, 3.6vw, 2.35rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: #fff;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}

.prayer-card__remaining-hint {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--prayer-muted);
}

.prayer-card__schedule {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  min-width: 0;
}

.prayer-card__times {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0.5rem;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.35rem;
  border-radius: 0.75rem;
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.prayer-card__slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  padding: 0.4rem 0.25rem;
  border-radius: 0.5rem;
  text-align: center;
  min-width: 0;
}

.prayer-card__slot.is-current,
.prayer-card__slot.is-next {
  background: rgba(159, 213, 192, 0.15);
}

.prayer-card__slot-name {
  font-size: 0.75rem;
  color: var(--prayer-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.prayer-card__slot.is-current .prayer-card__slot-name,
.prayer-card__slot.is-next .prayer-card__slot-name {
  color: var(--prayer-mint);
  font-weight: 600;
}

.prayer-card__slot-time {
  font-size: 0.8125rem;
  color: rgba(255, 255, 255, 0.82);
  font-variant-numeric: tabular-nums;
}

.prayer-card__slot.is-current .prayer-card__slot-time,
.prayer-card__slot.is-next .prayer-card__slot-time {
  color: #fff;
  font-weight: 600;
}

.prayer-card__footer {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
}

.prayer-card__location {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  color: var(--prayer-muted);
  min-width: 0;
}

.prayer-card__pin {
  width: 0.875rem;
  height: 0.875rem;
  color: var(--prayer-mint);
  flex-shrink: 0;
}

.prayer-card__method-sep,
.prayer-card__method {
  color: var(--prayer-faint);
}

.prayer-card__actions {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.prayer-card__action {
  appearance: none;
  border: 1px solid rgba(159, 213, 192, 0.28);
  background: rgba(255, 255, 255, 0.04);
  color: var(--prayer-mint);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.35rem 0.7rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: background 160ms ease, border-color 160ms ease;
}

.prayer-card__action:hover {
  background: rgba(159, 213, 192, 0.12);
  border-color: rgba(159, 213, 192, 0.45);
}

.prayer-card__action:focus-visible {
  outline: 2px solid var(--prayer-mint);
  outline-offset: 2px;
}

.prayer-card__picker {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
  gap: 0.4rem;
  margin-block-start: 0.75rem;
  padding-block-start: 0.75rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.prayer-card__city {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.2);
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.45rem 0.65rem;
  border-radius: 0.5rem;
  text-align: start;
  cursor: pointer;
}

.prayer-card__city.is-active,
.prayer-card__city:hover {
  border-color: rgba(159, 213, 192, 0.35);
  background: rgba(159, 213, 192, 0.1);
  color: #fff;
}

.prayer-card__city:focus-visible {
  outline: 2px solid var(--prayer-mint);
  outline-offset: 2px;
}

@media (max-width: 480px) {
  .prayer-card__times {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .prayer-card__method-sep,
  .prayer-card__method {
    display: none;
  }
}
</style>
