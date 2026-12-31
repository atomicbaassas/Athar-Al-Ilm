<template>
  <!-- Pattern: Detail / Record -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="track?.title || t('admin.common.track')" :description="track?.slug || ''" />

    <!-- Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
      <div class="lg:col-span-2 space-y-3">
        <div class="bg-panel rounded-2xl h-16" />
        <div class="bg-panel rounded-2xl h-16" />
        <div class="bg-panel rounded-2xl h-16" />
      </div>
      <div class="bg-panel rounded-2xl h-72" />
    </div>

    <div v-else-if="loadError" class="text-center py-16 text-quiet">{{ loadError }}</div>

    <div v-else-if="!track" class="text-center py-16 text-quiet">{{ t('admin.trackDetail.notFound') }}</div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-4">

      <!-- Main: subjects + lessons -->
      <div class="lg:col-span-2 space-y-4">

        <!-- Subjects header -->
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-body">
            {{ t('admin.common.subjects') }}
            <span class="ms-1.5 text-xs font-normal text-quiet">({{ subjects.length }})</span>
          </h2>
          <RouterLink
            :to="{ name: 'admin-subject-new', query: { track: storedSlug } }"
            class="text-sm font-semibold text-navy hover:underline transition-colors"
          >
            {{ t('admin.trackDetail.addSubject') }}
          </RouterLink>
        </div>

        <!-- Empty state -->
        <div v-if="subjects.length === 0" class="text-sm text-quiet py-12 text-center border-2 border-dashed border-divider rounded-2xl">
          {{ t('admin.trackDetail.noSubjects') }}
        </div>

        <!-- Subject accordion cards -->
        <div class="space-y-3">
          <div
            v-for="subj in sortedSubjects"
            :key="subj.slug"
            class="bg-white border border-divider rounded-2xl overflow-hidden shadow-sm transition-shadow hover:shadow-md"
          >
            <!-- Subject header -->
            <div class="flex items-center gap-3 px-5 py-4">
              <button
                :aria-label="t('admin.trackDetail.lessonsIn', { name: subj.title })" :aria-expanded="expanded.has(subj.slug)" @click="toggleSubject(subj.slug)"
                class="shrink-0 w-6 h-6 flex items-center justify-center text-quiet hover:text-body transition-transform duration-200"
                :class="expanded.has(subj.slug) ? 'rotate-90 rtl:-rotate-90' : ''"
              >
                <svg class="icon-dir w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                </svg>
              </button>

              <span
                class="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-md"
                :class="subj.is_published ? 'bg-navy text-on-navy' : 'bg-panel text-quiet'"
              >
                {{ t(subj.is_published ? 'admin.common.published' : 'admin.common.draft') }}
              </span>

              <span class="font-semibold text-heading flex-1 truncate">{{ subj.title }}</span>

              <span class="text-xs text-quiet shrink-0 me-2">
                {{ t('admin.trackDetail.lessonCount', { n: (lessons[subj.slug] || []).length }) }}
              </span>

              <div class="flex items-center gap-1 shrink-0">
                <button v-tooltip.top="t(subj.is_published ? 'admin.common.unpublish' : 'admin.common.publish')"
                  @click="togglePublishSubject(subj)"
                  :aria-label="t(subj.is_published ? 'admin.common.unpublish' : 'admin.common.publish')"
                  class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-navy/10 hover:text-navy flex items-center justify-center text-quiet transition-colors"
                >
                  <svg v-if="subj.is_published" class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                  <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                  </svg>
                </button>

                <RouterLink
                  :to="{ name: 'admin-subject-edit', params: { slug: subj.slug } }"
                  :aria-label="t('admin.trackDetail.editSubject')"
                  class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-navy/10 hover:text-navy flex items-center justify-center text-quiet transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                  </svg>
                </RouterLink>

                <RouterLink
                  :to="{ name: 'admin-lesson-new', query: { subject: subj.slug } }"
                  :aria-label="t('admin.trackDetail.addLesson')"
                  class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-navy/10 hover:text-navy flex items-center justify-center text-quiet transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                  </svg>
                </RouterLink>

                <button v-tooltip.top="t('admin.trackDetail.deleteSubject')"
                  @click="deleteTarget = { type: 'subject', item: subj }"
                  :aria-label="t('admin.trackDetail.deleteSubject')"
                  class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-danger-bg hover:text-danger flex items-center justify-center text-quiet transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                  </svg>
                </button>
              </div>
            </div>

            <!-- Lessons (expandable) -->
            <div v-show="expanded.has(subj.slug)" class="border-t border-divider">
              <div v-if="loadingLessons[subj.slug]" class="px-8 py-3 text-xs text-quiet animate-pulse">
                {{ t('admin.trackDetail.loadingLessons') }}
              </div>
              <div v-else-if="!lessons[subj.slug]?.length" class="px-8 py-4 text-sm text-quiet italic text-center">
                {{ t('admin.trackDetail.noLessons') }}
              </div>

              <div
                v-for="lesson in sortedLessons(subj.slug)"
                :key="lesson.slug"
                class="flex items-center gap-3 px-8 py-3 border-b border-divider last:border-0 hover:bg-page transition-colors"
              >
                <span
                  class="shrink-0 text-xs font-semibold px-1.5 py-0.5 rounded-md"
                  :class="lesson.status === 'published' ? 'bg-navy text-on-navy' : 'bg-panel text-quiet'"
                >
                  {{ t(lesson.status === 'published' ? 'admin.trackDetail.live' : 'admin.common.draft') }}
                </span>
                <span class="text-sm text-body flex-1 truncate">{{ lesson.title }}</span>
                <span class="text-xs text-quiet shrink-0">{{ t('admin.trackDetail.lessonMeta', { blocks: lesson.block_count, minutes: lesson.estimated_minutes }) }}</span>

                <div class="flex items-center gap-1 shrink-0">
                  <button v-tooltip.top="t(lesson.status === 'published' ? 'admin.common.unpublish' : 'admin.common.publish')"
                    @click="togglePublishLesson(lesson, subj.slug)"
                    :aria-label="t(lesson.status === 'published' ? 'admin.common.unpublish' : 'admin.common.publish')"
                    class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-navy/10 hover:text-navy flex items-center justify-center text-quiet transition-colors"
                  >
                    <svg v-if="lesson.status === 'published'" class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                    </svg>
                    <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                    </svg>
                  </button>

                  <RouterLink
                    :to="{ name: 'admin-lesson-edit', params: { slug: lesson.slug } }"
                    :aria-label="t('admin.trackDetail.editLesson')"
                    class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-navy/10 hover:text-navy flex items-center justify-center text-quiet transition-colors"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  </RouterLink>

                  <button v-tooltip.top="t('admin.trackDetail.deleteLesson')"
                    @click="deleteTarget = { type: 'lesson', item: lesson, subjectSlug: subj.slug }"
                    :aria-label="t('admin.trackDetail.deleteLesson')"
                    class="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-panel hover:bg-danger-bg hover:text-danger flex items-center justify-center text-quiet transition-colors"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                    </svg>
                  </button>
                </div>
              </div>

              <!-- Add lesson footer -->
              <div class="px-8 py-3 border-t border-divider bg-page">
                <RouterLink
                  :to="{ name: 'admin-lesson-new', query: { subject: subj.slug } }"
                  class="text-xs font-medium text-navy hover:underline"
                >
                  {{ t('admin.trackDetail.addLessonTo', { name: subj.title }) }}
                </RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar: Track Settings -->
      <div class="lg:col-span-1">
        <div class="lg:sticky lg:top-24 bg-white border border-divider rounded-2xl shadow-sm overflow-hidden">

          <!-- Sidebar header -->
          <div class="px-5 py-4 border-b border-divider">
            <h3 class="text-sm font-semibold text-body">{{ t('admin.trackDetail.settings') }}</h3>
          </div>

          <div class="p-5 space-y-4">

            <div>
              <label for="trackdetail-title" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
              <input id="trackdetail-title"
                v-model="form.title"
                @input="autofillSlug"
                type="text"
                :placeholder="t('admin.trackDetail.titlePlaceholder')"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>

            <div>
              <label for="trackdetail-slug" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.trackDetail.slug') }}</label>
              <div class="flex gap-1.5">
                <input id="trackdetail-slug"
                  v-model="form.slug"
                  dir="ltr"
                  @input="slugEdited = true"
                  type="text"
                  class="flex-1 border border-divider rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40"
                />
                <button
                  type="button"
                  @click="regenerateSlug"
                  class="px-2.5 py-2 text-xs text-quiet border border-divider rounded-xl hover:border-navy/40 hover:text-navy transition-colors whitespace-nowrap"
                >
                  {{ t('admin.trackDetail.regen') }}
                </button>
              </div>
            </div>

            <div>
              <label for="trackdetail-description" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
              <textarea id="trackdetail-description"
                v-model="form.description"
                rows="3"
                :placeholder="t('admin.trackDetail.descriptionPlaceholder')"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
              />
            </div>

            <div v-if="features.isEnabled('learn_page_media')">
              <label class="block text-xs font-medium text-body mb-1.5">{{ t('admin.trackDetail.thumbnail') }}</label>
              <div v-if="form.thumbnail_url" class="mb-2 rounded-xl overflow-hidden h-20 bg-panel">
                <img :src="form.thumbnail_url" class="w-full h-full object-cover" />
              </div>
              <label class="text-xs font-medium text-navy hover:underline cursor-pointer">
                {{ t(uploading ? 'admin.trackDetail.uploading' : 'admin.trackDetail.uploadImage') }}
                <input type="file" accept="image/*" class="hidden" @change="onThumbnailUpload" :disabled="uploading" />
              </label>
            </div>
            <div v-else>
              <label for="trackdetail-thumbnail-url" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.trackDetail.thumbnailUrl') }}</label>
              <input id="trackdetail-thumbnail-url"
                v-model="form.thumbnail_url"
                type="url"
                dir="ltr"
                placeholder="https://…"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
              <div v-if="form.thumbnail_url" class="mt-2 rounded-xl overflow-hidden h-20 bg-panel">
                <img :src="form.thumbnail_url" class="w-full h-full object-cover" />
              </div>
            </div>

            <div>
              <label for="trackdetail-order" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.trackDetail.displayOrder') }}</label>
              <input id="trackdetail-order"
                v-model.number="form.order"
                type="number" min="0"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>

            <!-- Published toggle -->
            <div class="flex items-center justify-between py-1 border-t border-divider pt-3">
              <div>
                <p class="text-sm font-medium text-body">{{ t('admin.common.published') }}</p>
                <p class="text-xs text-quiet mt-0.5">{{ t('admin.trackDetail.visibleAll') }}</p>
              </div>
              <button
                type="button"
                role="switch" :aria-checked="form.is_published" :aria-label="t('admin.common.published')" @click="form.is_published = !form.is_published"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="form.is_published ? 'bg-navy' : 'bg-field'"
              >
                <span
                  class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  :class="form.is_published ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'"
                />
              </button>
            </div>

            <div v-if="saveError" class="text-xs text-danger bg-danger-bg border border-danger/40 rounded-lg px-3 py-2">
              {{ saveError }}
            </div>
            <div v-if="saveSuccess" class="text-xs text-heading bg-panel border border-divider rounded-lg px-3 py-2">
              {{ t('admin.trackDetail.savedMessage') }}
            </div>

            <button
              type="button"
              @click="saveTrack"
              :disabled="saving"
              class="w-full bg-navy hover:bg-navy/90 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-11"
            >
              {{ t(saving ? 'admin.common.saving' : 'admin.trackDetail.saveTrack') }}
            </button>

            <!-- Stats -->
            <div class="pt-3 border-t border-divider space-y-1 text-xs text-quiet">
              <p>{{ t('admin.trackDetail.subjectCount', subjects.length) }}</p>
              <p>{{ t('admin.trackDetail.totalLessons', totalLessons) }}</p>
              <RouterLink
                :to="{ name: 'admin-track-edit', params: { slug: storedSlug } }"
                class="block text-navy hover:underline mt-1"
              >
                {{ t('admin.trackDetail.advancedEditor') }}
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Analytics -->
      <div class="lg:col-span-3 space-y-5">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-body">{{ t('admin.trackDetail.analytics') }}</h2>
          <div v-if="trackStats" class="flex rounded-lg border border-divider overflow-hidden text-xs">
            <button
              v-for="d in [7, 30, 90]"
              :key="d"
              @click="statsDays = d"
              class="px-2.5 py-1 transition-colors"
              :class="statsDays === d ? 'bg-navy text-white font-semibold' : 'text-quiet hover:text-body'"
            >
              {{ t('admin.trackDetail.daysShort', { n: d }) }}
            </button>
          </div>
        </div>

        <div v-if="loadingStats" class="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          <div v-for="n in 4" :key="n" class="bg-panel rounded-2xl h-24" />
        </div>

        <template v-else-if="trackStats">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.enrolled') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.enrolled_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.notStarted', { n: trackStats.not_started_count.toLocaleString(locale) }) }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.inProgress') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.in_progress_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.startedNotFinished') }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.completed') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.completed_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.finishedAll') }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.lastOpened') }}</p>
              <p v-if="trackStats.last_opened" class="text-sm font-semibold text-heading leading-tight">{{ formatLastOpened(trackStats.last_opened.viewed_at) }}</p>
              <p v-else class="text-2xl font-semibold text-quiet">—</p>
              <p v-if="trackStats.last_opened" class="text-xs text-quiet mt-1 truncate">{{ t('admin.trackDetail.openedBy', { name: trackStats.last_opened.user_name }) }}</p>
            </div>
          </div>

          <div class="athar-card">
            <h3 class="text-sm font-semibold text-heading mb-4">{{ t('admin.trackDetail.readersHeading', { n: statsDays }) }}</h3>
            <div class="relative h-56">
              <Bar v-if="readersHasData" :aria-label="t('admin.trackDetail.readersPerDay')" :data="readersData" :options="readersChartOptions" />
              <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-quiet text-center px-4">
                {{ t('admin.trackDetail.noReaders', { n: statsDays }) }}
              </p>
            </div>
          </div>
        </template>

        <div v-else class="text-sm text-quiet py-6 text-center border-2 border-dashed border-divider rounded-2xl">
          {{ t('admin.trackDetail.analyticsError') }}
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      @click.self="deleteTarget = null"
    >
      <div class="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-2">
          {{ t(deleteTarget.type === 'subject' ? 'admin.trackDetail.deleteSubjectHeading' : 'admin.trackDetail.deleteLessonHeading') }}
        </h3>
        <p class="text-sm text-quiet mb-5">
          <template v-for="(part, i) in t(deleteTarget.type === 'subject' ? 'admin.trackDetail.deleteSubjectBody' : 'admin.trackDetail.deleteLessonBody', { name: '{name}' }).split('{name}')" :key="i"><strong v-if="i">{{ deleteTarget.item.title }}</strong>{{ part }}</template>
        </p>
        <p v-if="deleteError" class="text-xs text-danger bg-danger-bg border border-danger/40 rounded-lg px-3 py-2 mb-4">
          {{ deleteError }}
        </p>
        <div class="flex gap-3 justify-end">
          <button @click="deleteTarget = null" class="px-4 py-2 text-sm text-body hover:text-heading">{{ t('admin.common.cancel') }}</button>
          <button
            :disabled="deleting"
            @click="doDelete"
            class="px-4 py-2 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11"
          >
            {{ t(deleting ? 'admin.common.deleting' : 'admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip,
} from 'chart.js'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import { formatDateTime } from '@/utils/datetime'
import { seriesChartData, hasSeriesValues, chartOptions } from '@/utils/chartData'
import { numberOrUndefined } from '@/composables/useUnsavedChanges'

const { t, locale } = useI18n()

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const route = useRoute()
const router = useRouter()
const features = useFeaturesStore()

const track = ref(null)
const subjects = ref([])
const lessons = reactive({})
const loadingLessons = reactive({})
const expanded = ref(new Set())
const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const deleteTarget = ref(null)
const deleteError = ref('')
const saveError = ref('')
const saveSuccess = ref(false)
const uploading = ref(false)
const loadError = ref('')
const storedSlug = ref(route.params.slug || '')
let slugEdited = false

const trackStats = ref(null)
const loadingStats = ref(true)
const statsDays = ref(30)

const readersHasData = computed(() => hasSeriesValues(trackStats.value?.readers_series))

const readersData = computed(() =>
  seriesChartData(trackStats.value?.readers_series, { label: t('admin.trackDetail.readers'), color: '#061238' })
)

const readersChartOptions = chartOptions()

function formatLastOpened(iso) {
  return formatDateTime(iso, { year: undefined })
}

async function loadStats() {
  loadingStats.value = true
  try {
    trackStats.value = await adminApi.getTrackStats(storedSlug.value, statsDays.value)
  } catch {
    trackStats.value = null
  } finally {
    loadingStats.value = false
  }
}

watch(statsDays, loadStats)
watch(deleteTarget, () => { deleteError.value = '' })

const form = ref({
  title: '',
  slug: '',
  description: '',
  thumbnail_url: '',
  order: 0,
  is_published: false,
})

const totalLessons = computed(() =>
  Object.values(lessons).reduce((sum, arr) => sum + arr.length, 0)
)

// Published items on top, then by manual order.
const sortedSubjects = computed(() =>
  [...subjects.value].sort((a, b) =>
    (Number(b.is_published) - Number(a.is_published)) || ((a.order ?? 0) - (b.order ?? 0))
  )
)

function sortedLessons(slug) {
  return [...(lessons[slug] || [])].sort((a, b) =>
    (Number(b.status === 'published') - Number(a.status === 'published')) || ((a.order ?? 0) - (b.order ?? 0))
  )
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function autofillSlug() {
  if (!slugEdited) form.value.slug = slugify(form.value.title)
}

function regenerateSlug() {
  form.value.slug = slugify(form.value.title)
  slugEdited = false
}

function toggleSubject(slug) {
  const s = new Set(expanded.value)
  if (s.has(slug)) {
    s.delete(slug)
  } else {
    s.add(slug)
    if (!lessons[slug]) loadLessons(slug)
  }
  expanded.value = s
}

async function loadLessons(subjectSlug) {
  loadingLessons[subjectSlug] = true
  try {
    lessons[subjectSlug] = await adminApi.listLessons(subjectSlug)
  } finally {
    loadingLessons[subjectSlug] = false
  }
}

async function togglePublishSubject(subj) {
  const prev = subj.is_published
  subj.is_published = !prev
  try {
    await adminApi.updateSubject(subj.slug, { is_published: subj.is_published })
  } catch {
    subj.is_published = prev
  }
}

async function togglePublishLesson(lesson, subjectSlug) {
  const prev = lesson.status
  lesson.status = prev === 'published' ? 'draft' : 'published'
  try {
    await adminApi.updateLesson(lesson.slug, { status: lesson.status })
  } catch {
    lesson.status = prev
  }
}

async function onThumbnailUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'thumbnail')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error('upload failed')
    form.value.thumbnail_url = public_url
  } catch {
    saveError.value = t('admin.trackDetail.uploadError')
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

function adoptSlug(newSlug) {
  const next = (newSlug || '').trim()
  if (!next || next === storedSlug.value) return
  storedSlug.value = next
  router.replace({ name: 'admin-track-detail', params: { slug: next } })
}

async function saveTrack() {
  if (loadError.value || !track.value) return
  saveError.value = ''
  saveSuccess.value = false
  saving.value = true
  try {
    const updated = await adminApi.updateTrack(storedSlug.value, {
      title: form.value.title,
      slug: form.value.slug,
      description: form.value.description,
      thumbnail_url: form.value.thumbnail_url,
      order: numberOrUndefined(form.value.order),
      is_published: form.value.is_published,
    })
    track.value = updated
    adoptSlug(form.value.slug)
    saveSuccess.value = true
    setTimeout(() => { saveSuccess.value = false }, 3000)
  } catch (e) {
    const data = e.response?.data
    saveError.value = typeof data === 'object' ? Object.values(data).flat().join(' ') : t('admin.trackDetail.saveError')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    const { type, item, subjectSlug } = deleteTarget.value
    if (type === 'subject') {
      await adminApi.deleteSubject(item.slug)
      subjects.value = subjects.value.filter(s => s.slug !== item.slug)
    } else {
      await adminApi.deleteLesson(item.slug)
      if (subjectSlug && lessons[subjectSlug]) {
        lessons[subjectSlug] = lessons[subjectSlug].filter(l => l.slug !== item.slug)
      }
    }
    deleteTarget.value = null
  } catch (e) {
    deleteError.value = e.response?.data?.detail || t('admin.trackDetail.deleteError')
  } finally {
    deleting.value = false
  }
}

onMounted(async () => {
  loadStats()
  try {
    const [trackData, subjectsData] = await Promise.all([
      adminApi.getTrack(storedSlug.value),
      adminApi.listSubjects(storedSlug.value),
    ])
    track.value = trackData
    subjects.value = subjectsData
    form.value = {
      title: trackData.title,
      slug: trackData.slug,
      description: trackData.description || '',
      thumbnail_url: trackData.thumbnail_url || '',
      order: trackData.order ?? 0,
      is_published: trackData.is_published,
    }
    slugEdited = true

    // Pre-load lessons for all subjects so counts are visible
    await Promise.all(subjectsData.map(s => loadLessons(s.slug).catch(() => {})))
  } catch (e) {
    track.value = null
    loadError.value = e.response?.status === 404
      ? t('admin.trackDetail.notFound')
      : t('admin.trackDetail.loadError')
  } finally {
    loading.value = false
  }
})
</script>
