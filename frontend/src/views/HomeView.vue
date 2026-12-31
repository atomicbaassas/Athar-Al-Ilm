<template>
  <!-- Pattern: Marketing — home -->
  <div class="home-page overflow-hidden">

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 1 — HERO                                              -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section
      data-hero-section
      class="relative bg-[#020205] overflow-hidden pt-24 pb-10 sm:pt-28 sm:pb-12 lg:pt-28 lg:pb-14 px-4 sm:px-6"
    >
      <!-- Hero content container -->
      <div class="relative z-10 max-w-7xl mx-auto w-full">

        <!-- Row 1: balanced 2-column hero copy + interactive app mockup -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">

          <!-- ── Left: copy ───────────────────────────────────────── -->
          <div class="lg:col-span-6">

            <!-- Quranic epigraph (outline only — transparent fill) -->
            <div
              data-h-badge
              class="hero-epigraph inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-1 rounded-md px-3.5 py-1.5 mb-5"
            >
              <p class="arabic-text hero-epigraph__ayah text-lg sm:text-xl" lang="ar" dir="rtl">
                وَقُل رَّبِّ زِدْنِي عِلْمًا
              </p>
              <span class="hero-epigraph__ref text-xs font-medium tracking-wide">
                — {{ t('home.heroVerseRef') }}
              </span>
            </div>

            <!-- Headline -->
            <h1 class="font-semibold tracking-tight leading-[0.98] text-white mb-4" style="font-size: clamp(2.5rem, 5.2vw, 4.4rem);">
              <span data-h-line class="block">{{ t('home.heroLine1') }}</span>
              <span data-h-line class="block hero-headline-accent">{{ t('home.heroLine2') }}</span>
              <span data-h-line class="block">{{ t('home.heroLine3') }}</span>
            </h1>

            <!-- Sub -->
            <p
              data-h-sub
              class="text-white/55 leading-relaxed mb-6 max-w-lg"
              style="font-size: clamp(0.95rem, 1.5vw, 1.125rem);"
            >
              {{ t('home.heroSub') }}
            </p>

            <!-- CTAs -->
            <div class="flex flex-wrap items-center gap-2.5">
              <RouterLink
                data-h-cta
                to="/learn"
                class="hero-cta-primary inline-flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white
                       px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200
                       shadow-sm hover:shadow-md hover:-translate-y-0.5"
              >
                <Book class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('home.heroCta1') }}
              </RouterLink>
              <RouterLink
                data-h-cta
                to="/quran"
                class="hero-cta-secondary inline-flex items-center justify-center gap-2 border border-white/30 hover:border-white/60 hover:bg-white/10
                       text-white/85 hover:text-white px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200"
              >
                <BookOpen class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('home.heroCta2') }}
              </RouterLink>
            </div>

            <!-- Compact value strip -->
            <div data-h-sub class="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
              <span class="inline-flex items-center gap-1.5">
                <Check class="w-3.5 h-3.5 text-brand-light shrink-0" aria-hidden="true" />
                {{ t('home.badgeFree') }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Check class="w-3.5 h-3.5 text-brand-light shrink-0" aria-hidden="true" />
                {{ t('home.badgeNoPaywalls') }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Check class="w-3.5 h-3.5 text-brand-light shrink-0" aria-hidden="true" />
                {{ t('home.badgeNoAds') }}
              </span>
            </div>

          </div>

          <!-- ── Right: app mockup ────────────────────────────────── -->
          <div data-h-mockup class="lg:col-span-6 relative sm:px-3 sm:py-2">
          <!-- Browser frame -->
          <div class="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/60"
               style="border: 1px solid rgba(255,255,255,0.08); background: #0d0d12;">

            <!-- Chrome bar -->
            <div class="flex items-center gap-3 px-4 py-2.5 border-b"
                 style="background:#131318; border-color:rgba(255,255,255,0.06);">
              <div class="flex gap-1.5 shrink-0">
                <span class="w-3 h-3 rounded-full" style="background:#ff5f57;"></span>
                <span class="w-3 h-3 rounded-full" style="background:#febc2e;"></span>
                <span class="w-3 h-3 rounded-full" style="background:#28c840;"></span>
              </div>
              <div class="flex-1 rounded-md px-3 py-1 text-xs font-mono"
                   style="background:#0a0a0f; color:rgba(255,255,255,0.25);">
                atharulilm.or.tz/learn
              </div>
              <div class="w-5 shrink-0"></div>
            </div>

            <!-- App header -->
            <div class="flex items-center justify-between px-4 py-2.5 border-b"
                 style="background:#0e0e14; border-color:rgba(255,255,255,0.05);">
              <span class="text-white text-sm font-semibold">Athar Al 'Ilm</span>
              <div class="hidden sm:flex gap-5 text-xs" style="color:rgba(255,255,255,0.35);">
                <span style="color:rgba(255,255,255,0.75);">{{ t('home.navLearn') }}</span>
                <span>{{ t('home.navDashboard') }}</span>
              </div>
              <div class="text-xs text-white font-semibold px-2.5 py-1 rounded-lg"
                   style="background:#0B3D2E;">{{ t('home.startFree') }}</div>
            </div>

            <!-- App body -->
            <div class="p-4" style="background:#09090f;">

              <!-- Page heading -->
              <div class="flex items-center justify-between mb-3">
                <p class="text-xs font-semibold uppercase tracking-widest" style="color:rgba(255,255,255,0.5);">
                  {{ t('home.curriculumTitle') }}
                </p>
                <p class="text-xs" style="color:rgba(255,255,255,0.2);">{{ t('home.tracksAvailable') }}</p>
              </div>

              <!-- Track cards -->
              <div class="grid grid-cols-3 gap-2 mb-3">

                <div data-hero-track-card class="rounded-xl p-3" style="background:rgba(31,107,82,0.1); border:1px solid rgba(31,107,82,0.25);">
                  <div class="mb-1.5">
                    <BookOpen class="w-4 h-4 text-brand-light" aria-hidden="true" />
                  </div>
                  <p class="text-xs font-semibold leading-tight mb-0.5" style="color:rgba(255,255,255,0.9);">{{ t('home.trackQuran') }}</p>
                  <p class="text-xs mb-2" style="color:rgba(255,255,255,0.3);">{{ t('home.subjectsCount', { n: 12 }) }}</p>
                  <div class="w-full rounded-full h-1" style="background:rgba(255,255,255,0.06);">
                    <div data-hero-progress class="h-1 rounded-full" style="width:0%;background:#0B3D2E;"></div>
                  </div>
                </div>

                <div data-hero-track-card class="rounded-xl p-3" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                  <div class="mb-1.5">
                    <Scale class="w-4 h-4 text-yellow-400" aria-hidden="true" />
                  </div>
                  <p class="text-xs font-semibold leading-tight mb-0.5" style="color:rgba(255,255,255,0.9);">{{ t('home.trackFiqh') }}</p>
                  <p class="text-xs mb-2" style="color:rgba(255,255,255,0.3);">{{ t('home.subjectsCount', { n: 8 }) }}</p>
                  <div class="w-full rounded-full h-1" style="background:rgba(255,255,255,0.06);"></div>
                </div>

                <div data-hero-track-card class="rounded-xl p-3" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                  <div class="mb-1.5">
                    <Moon class="w-4 h-4 text-purple-400" aria-hidden="true" />
                  </div>
                  <p class="text-xs font-semibold leading-tight mb-0.5" style="color:rgba(255,255,255,0.9);">{{ t('home.trackAqeedah') }}</p>
                  <p class="text-xs mb-2" style="color:rgba(255,255,255,0.3);">{{ t('home.subjectsCount', { n: 6 }) }}</p>
                  <div class="w-full rounded-full h-1" style="background:rgba(255,255,255,0.06);"></div>
                </div>

              </div>

              <!-- Recent lesson -->
              <div data-hero-lesson-row class="rounded-xl p-3" style="background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.04);">
                <p class="text-xs uppercase tracking-wider font-medium mb-2" style="color:rgba(255,255,255,0.25);">
                  {{ t('home.continueLearning') }}
                </p>
                <div class="flex items-center gap-2.5">
                  <div class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                       style="background:rgba(31,107,82,0.2); color:#3f9c7a;">3</div>
                  <div class="flex-1 min-w-0">
                    <p class="text-xs font-medium truncate" style="color:rgba(255,255,255,0.8);">{{ t('home.lessonTitle') }}</p>
                    <p class="text-xs" style="color:rgba(255,255,255,0.25);">{{ t('home.lessonMeta') }}</p>
                  </div>
                  <div class="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                       style="background:rgba(31,107,82,0.2);">
                    <ChevronRight class="w-3 h-3 icon-dir" style="color:#3f9c7a;" aria-hidden="true" />
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- Floating completion toast card -->
          <div data-hero-badge-success class="absolute -bottom-3 start-0 bg-[#14141a] border border-white/10 rounded-lg px-3 py-2 shadow-2xl shadow-black/50 hidden sm:block">
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style="background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.28);">
                <CircleCheck class="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <p class="text-white text-xs font-semibold leading-tight">{{ t('home.lessonCompleted') }}</p>
                <p class="text-white/45 text-xs leading-tight mt-0.5 truncate max-w-[11.5rem]">{{ t('home.lessonTitle') }}</p>
              </div>
            </div>
          </div>

          <!-- Floating streak card -->
          <div data-hero-badge-streak class="absolute -top-2 end-0 bg-[#14141a] border border-white/10 rounded-lg px-3 py-2 shadow-2xl shadow-black/50 hidden sm:block">
            <div class="flex items-center gap-2">
              <div class="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style="background:rgba(249,115,22,0.12); border:1px solid rgba(249,115,22,0.25);">
                <Flame class="w-4 h-4 text-orange-400 shrink-0" aria-hidden="true" />
              </div>
              <div>
                <p class="text-white text-xs font-semibold leading-tight">{{ t('home.streakValue', { n: 12 }) }}</p>
                <p class="text-white/45 text-xs leading-tight mt-0.5">{{ t('home.streakLabel') }}</p>
              </div>
            </div>
          </div>

        </div>
        </div>

        <!-- Row 2: full-width prayer times strip (timing UX only; C-SRC unchanged) -->
        <div class="mt-8 lg:mt-10">
          <PrayerTimesCard />
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 2 — STATS BAR                                         -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section
      data-stats-section
      class="border-y"
      style="background:#040408; border-color:rgba(255,255,255,0.06);"
    >
      <div class="max-w-5xl mx-auto">
        <div class="grid grid-cols-2 md:grid-cols-4">
          <div
            v-for="(item, i) in heroStats"
            :key="item.label"
            data-stat-item
            class="py-7 px-6 text-center border-b md:border-b-0"
            style="border-color:rgba(255,255,255,0.06);"
            :class="[i % 2 === 0 ? 'border-e' : '', i < heroStats.length - 1 ? 'md:border-e' : '']"
          >
            <p class="text-2xl sm:text-3xl font-semibold text-white mb-1">{{ item.value }}</p>
            <p class="text-xs font-semibold uppercase tracking-widest" style="color:rgba(255,255,255,0.35);">{{ item.label }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 3 — BENTO FEATURES                                    -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section class="py-20 sm:py-28 px-4" style="background:#020205;">
      <div class="max-w-7xl mx-auto">

        <!-- Section header -->
        <div class="text-center mb-12 max-w-2xl mx-auto">
          <p data-reveal class="section-eyebrow text-brand-light mb-4">
            <span class="w-4 h-px bg-brand-light inline-block align-middle me-2"></span>
            {{ t('home.diffBadge') }}
            <span class="w-4 h-px bg-brand-light inline-block align-middle ms-2"></span>
          </p>
          <h2 data-reveal class="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-tight mb-4">
            {{ t('home.diffTitle') }}
          </h2>
          <p data-reveal class="text-white/40 text-lg">{{ t('home.diffSub') }}</p>
        </div>

        <!-- Bento grid -->
        <div data-bento-grid class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">

          <!-- Card 1: Structured Curriculum (large) -->
          <div
            data-bento-card
            class="bento-card lg:col-span-7 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(31,107,82,0.15);">
              <Book class="w-6 h-6" style="color:#3f9c7a;" aria-hidden="true" />
            </div>
            <h3 class="text-white text-xl font-semibold mb-2">{{ t('home.diff1Title') }}</h3>
            <p class="text-white/40 text-sm leading-relaxed mb-6">{{ t('home.diff1Desc') }}</p>
            <!-- Hierarchy tree visual -->
            <div class="mt-auto rounded-xl p-4 space-y-2" style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.05);">
              <div class="flex items-center gap-2">
                <div class="w-5 h-5 rounded flex items-center justify-center shrink-0" style="background:rgba(31,107,82,0.3);"><Book class="w-3 h-3 text-brand-light" aria-hidden="true" /></div>
                <span class="text-xs text-white/60 font-medium">{{ t('home.bentoTrack', { name: t('home.trackQuran') }) }}</span>
              </div>
              <div class="flex items-center gap-2 ms-5">
                <ChevronRight class="w-3 h-3 shrink-0 text-white/30 icon-dir" aria-hidden="true" />
                <span class="text-xs text-white/35">{{ t('home.bentoSubject') }}</span>
              </div>
              <div class="flex items-center gap-2 ms-10">
                <div class="w-4 h-4 rounded flex items-center justify-center shrink-0" style="background:rgba(31,107,82,0.2);"><ChevronRight class="w-2.5 h-2.5 text-brand-light icon-dir" aria-hidden="true" /></div>
                <span class="text-xs text-white/25">{{ t('home.bentoLesson1') }}</span>
              </div>
              <div class="flex items-center gap-2 ms-10">
                <div class="w-4 h-4 rounded flex items-center justify-center shrink-0" style="background:rgba(255,255,255,0.04);"><ChevronRight class="w-2.5 h-2.5 text-white/20 icon-dir" aria-hidden="true" /></div>
                <span class="text-xs text-white/20">{{ t('home.bentoLesson2') }}</span>
              </div>
            </div>
          </div>

          <!-- Card 2: Scholar Verified (narrow) -->
          <div
            data-bento-card
            class="bento-card lg:col-span-5 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(5,150,105,0.15);">
              <ShieldCheck class="w-6 h-6" style="color:#10b981;" aria-hidden="true" />
            </div>
            <h3 class="text-white text-xl font-semibold mb-2">{{ t('home.diff2Title') }}</h3>
            <p class="text-white/40 text-sm leading-relaxed mb-6">{{ t('home.diff2Desc') }}</p>
            <!-- Trust badges -->
            <div class="mt-auto space-y-2">
              <div class="flex items-center gap-2.5 rounded-lg px-3 py-2.5" style="background:rgba(5,150,105,0.08); border:1px solid rgba(5,150,105,0.15);">
                <Check class="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span class="text-xs text-emerald-300/80 font-medium">{{ t('home.trustReviewed') }}</span>
              </div>
              <div class="flex items-center gap-2.5 rounded-lg px-3 py-2.5" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                <Check class="w-3.5 h-3.5 text-white/30 shrink-0" aria-hidden="true" />
                <span class="text-xs text-white/30 font-medium">{{ t('home.trustCitations') }}</span>
              </div>
              <div class="flex items-center gap-2.5 rounded-lg px-3 py-2.5" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                <Check class="w-3.5 h-3.5 text-white/30 shrink-0" aria-hidden="true" />
                <span class="text-xs text-white/30 font-medium">{{ t('home.trustNoOpinions') }}</span>
              </div>
            </div>
          </div>

          <!-- Card 3: Active Learning (narrow) -->
          <div
            data-bento-card
            class="bento-card lg:col-span-5 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(124,58,237,0.15);">
              <BookOpenCheck class="w-6 h-6" style="color:#a78bfa;" aria-hidden="true" />
            </div>
            <h3 class="text-white text-xl font-semibold mb-2">{{ t('home.diff3Title') }}</h3>
            <p class="text-white/40 text-sm leading-relaxed mb-6">{{ t('home.diff3Desc') }}</p>
            <!-- Mini quiz mockup -->
            <div class="mt-auto rounded-xl overflow-hidden" style="border:1px solid rgba(255,255,255,0.07);">
              <div class="px-4 py-3" style="background:rgba(0,0,0,0.3);">
                <p class="text-xs uppercase tracking-widest text-white/30 font-semibold mb-1">{{ t('home.quickCheck') }}</p>
                <p class="text-xs text-white/60 leading-snug">{{ t('home.quizQuestion1') }}</p>
              </div>
              <div class="p-3 space-y-1.5" style="background:rgba(0,0,0,0.15);">
                <div class="flex items-center gap-2 rounded-lg px-3 py-2" style="background:rgba(5,150,105,0.12); border:1px solid rgba(5,150,105,0.3);">
                  <span class="text-xs font-semibold text-emerald-400">A.</span>
                  <span class="text-xs text-emerald-300">{{ t('home.quizOptionA') }}</span>
                  <CircleCheck class="w-3.5 h-3.5 text-emerald-400 ms-auto shrink-0" aria-hidden="true" />
                </div>
                <div class="flex items-center gap-2 rounded-lg px-3 py-2" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.05);">
                  <span class="text-xs font-semibold text-white/25">B.</span>
                  <span class="text-xs text-white/25">{{ t('home.quizOptionB') }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Card 4: Arabic + RTL (large) -->
          <div
            data-bento-card
            class="bento-card lg:col-span-7 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(31,107,82,0.15);">
              <Globe class="w-6 h-6" style="color:#3f9c7a;" aria-hidden="true" />
            </div>
            <div class="flex items-start justify-between gap-4 mb-2">
              <h3 class="text-white text-xl font-semibold">{{ t('home.archTitle') }}</h3>
              <div class="flex gap-1.5 shrink-0">
                <span class="text-xs font-mono px-2 py-0.5 rounded-md" style="background:rgba(31,107,82,0.12); color:#3f9c7a; border:1px solid rgba(31,107,82,0.3);">EN</span>
                <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-brand text-white border border-brand">AR</span>
              </div>
            </div>
            <p class="text-white/40 text-sm leading-relaxed mb-6">
              {{ t('home.archDesc') }}
            </p>
            <!-- Arabic verse preview -->
            <div class="mt-auto rounded-xl p-4" style="background:rgba(5,150,105,0.06); border:1px solid rgba(5,150,105,0.15);">
              <p class="arabic-text text-2xl sm:text-3xl leading-loose mb-3" style="color:rgba(255,255,255,0.85);">
                وَقُل رَّبِّ زِدْنِي عِلْمًا
              </p>
              <p class="text-sm text-white/40 italic">{{ t('home.verseGlossTaha') }}</p>
              <p class="text-xs mt-1" style="color:rgba(5,150,105,0.7);">{{ t('home.verseRefTaha') }}</p>
            </div>
          </div>

          <!-- Card 5: Progress Tracking -->
          <div
            data-bento-card
            class="bento-card lg:col-span-6 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(31,107,82,0.15);">
              <ChartColumn class="w-6 h-6" style="color:#3f9c7a;" aria-hidden="true" />
            </div>
            <h3 class="text-white text-xl font-semibold mb-2">{{ t('home.progressTitle') }}</h3>
            <p class="text-white/40 text-sm leading-relaxed mb-6">
              {{ t('home.progressDesc') }}
            </p>
            <!-- Progress bars mockup -->
            <div class="mt-auto space-y-3">
              <div>
                <div class="flex justify-between mb-1.5">
                  <span class="text-xs text-white/40">{{ t('home.trackQuran') }}</span>
                  <span class="text-xs font-semibold" style="color:#3f9c7a;">34%</span>
                </div>
                <div class="w-full rounded-full h-1.5" style="background:rgba(255,255,255,0.06);">
                  <div class="h-1.5 rounded-full" style="width:34%; background:#3f9c7a;"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between mb-1.5">
                  <span class="text-xs text-white/40">{{ t('home.trackFiqh') }}</span>
                  <span class="text-xs font-semibold text-white/30">12%</span>
                </div>
                <div class="w-full rounded-full h-1.5" style="background:rgba(255,255,255,0.06);">
                  <div class="h-1.5 rounded-full" style="width:12%; background:rgba(31,107,82,0.5);"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between mb-1.5">
                  <span class="text-xs text-white/40">{{ t('home.trackSeerah') }}</span>
                  <span class="text-xs font-semibold text-white/20">0%</span>
                </div>
                <div class="w-full rounded-full h-1.5" style="background:rgba(255,255,255,0.06);"></div>
              </div>
            </div>
          </div>

          <!-- Card 6: Free for the Ummah -->
          <div
            data-bento-card
            class="bento-card lg:col-span-6 rounded-2xl p-6 sm:p-7 flex flex-col"
            style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" style="background:rgba(11,61,46,0.2);">
              <Shield class="w-6 h-6 text-brand-light" aria-hidden="true" />
            </div>
            <h3 class="text-white text-xl font-semibold mb-2">{{ t('home.diff4Title') }}</h3>
            <p class="text-white/40 text-sm leading-relaxed mb-6">{{ t('home.diff4Desc') }}</p>
            <div class="mt-auto flex flex-wrap gap-2">
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-brand text-white border border-brand">
                {{ t('home.badgeFree') }}
              </span>
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md text-white/40" style="border:1px solid rgba(255,255,255,0.1);">
                {{ t('home.badgeNoPaywalls') }}
              </span>
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md text-white/40" style="border:1px solid rgba(255,255,255,0.1);">
                {{ t('home.badgeNoAds') }}
              </span>
            </div>
          </div>

        </div>
      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 4 — LESSON READER SHOWCASE                            -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section data-reader-section class="py-20 sm:py-28 px-4" style="background:#040408;">
      <div class="max-w-6xl mx-auto">

        <!-- Header -->
        <div class="text-center mb-12">
          <p data-reveal class="section-eyebrow text-brand-light mb-4">
            <span class="w-4 h-px bg-brand-light inline-block align-middle me-2"></span>
            {{ t('home.experienceBadge') }}
            <span class="w-4 h-px bg-brand-light inline-block align-middle ms-2"></span>
          </p>
          <h2 data-reveal class="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-tight mb-4">
            {{ t('home.experienceTitle') }}
          </h2>
          <p data-reveal class="text-white/40 text-lg max-w-xl mx-auto">
            {{ t('home.experienceSub') }}
          </p>
        </div>

        <!-- Lesson reader mockup -->
        <div data-reveal class="relative mx-auto max-w-2xl">
          <div class="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/70"
               style="border:1px solid rgba(255,255,255,0.08); background:#0a0a0f;">

            <!-- Progress bar -->
            <div class="h-1" style="background:rgba(255,255,255,0.04);">
              <div data-reader-progress class="h-full" style="width:0%; background:#3f9c7a;"></div>
            </div>

            <!-- Lesson header -->
            <div class="px-6 pt-6 pb-4 border-b" style="border-color:rgba(255,255,255,0.06);">
              <p class="text-xs uppercase tracking-widest font-semibold mb-3" style="color:rgba(255,255,255,0.3);">
                {{ t('home.readerMeta') }}
              </p>
              <h3 class="text-white text-lg sm:text-xl font-semibold leading-snug">{{ t('home.lessonTitle') }}</h3>
              <p class="text-xs mt-1.5 flex items-center gap-3" style="color:rgba(255,255,255,0.3);">
                <span>{{ t('home.readerReadTime') }}</span>
                <span>·</span>
                <span style="color:#10b981;" class="inline-flex items-center gap-1">
                  <Check class="w-3 h-3 shrink-0" aria-hidden="true" />
                  {{ t('home.verifiedByScholar') }}
                </span>
              </p>
            </div>

            <!-- Content -->
            <div class="p-6 space-y-5">

              <!-- Text paragraph (skeleton lines) -->
              <div class="space-y-2">
                <div data-reader-line class="h-2.5 rounded-full" style="background:rgba(255,255,255,0.06); width:100%;"></div>
                <div data-reader-line class="h-2.5 rounded-full" style="background:rgba(255,255,255,0.06); width:92%;"></div>
                <div data-reader-line class="h-2.5 rounded-full" style="background:rgba(255,255,255,0.06); width:78%;"></div>
              </div>

              <!-- Verse block -->
              <div data-reader-verse class="rounded-xl p-4" style="border: 1px solid rgba(16,185,129,0.28); background:rgba(5,150,105,0.08);">
                <p class="arabic-text text-xl sm:text-2xl leading-loose mb-2" style="color:rgba(255,255,255,0.8);">
                  وَمَا آتَاكُمُ الرَّسُولُ فَخُذُوهُ
                </p>
                <p class="text-xs italic" style="color:rgba(16,185,129,0.7);">{{ t('home.verseGlossHashr') }} — {{ t('home.verseRefHashr') }}</p>
              </div>

              <!-- More text -->
              <div class="space-y-2">
                <div data-reader-line class="h-2.5 rounded-full" style="background:rgba(255,255,255,0.05); width:100%;"></div>
                <div data-reader-line class="h-2.5 rounded-full" style="background:rgba(255,255,255,0.05); width:88%;"></div>
              </div>

              <!-- Quiz element -->
              <div data-reader-quiz class="rounded-xl overflow-hidden" style="border:1px solid rgba(255,255,255,0.07);">
                <div class="px-4 py-3" style="background:rgba(255,255,255,0.03);">
                  <p class="text-xs uppercase tracking-widest text-white/30 font-semibold mb-1">{{ t('home.quickCheck') }}</p>
                  <p class="text-xs text-white/50">{{ t('home.quizQuestion2') }}</p>
                </div>
                <div class="grid grid-cols-2 gap-1.5 p-3" style="background:rgba(0,0,0,0.2);">
                  <div class="text-xs px-2.5 py-2 rounded-lg text-white/25" style="border:1px solid rgba(255,255,255,0.05);">{{ t('home.optIjma') }}</div>
                  <div
                    class="text-xs px-2.5 py-2 rounded-lg flex items-center justify-center gap-1 transition-all duration-500"
                    :class="quizAnswered ? 'text-emerald-300' : 'text-white/25'"
                    :style="quizAnswered
                      ? 'border:1px solid rgba(5,150,105,0.3); background:rgba(5,150,105,0.1);'
                      : 'border:1px solid rgba(255,255,255,0.05);'"
                  >
                    {{ t('home.optSunnah') }}
                    <Check v-if="quizAnswered" class="w-3 h-3 shrink-0" aria-hidden="true" />
                  </div>
                  <div class="text-xs px-2.5 py-2 rounded-lg text-white/25" style="border:1px solid rgba(255,255,255,0.05);">{{ t('home.optQiyas') }}</div>
                  <div class="text-xs px-2.5 py-2 rounded-lg text-white/25" style="border:1px solid rgba(255,255,255,0.05);">{{ t('home.optIstihsan') }}</div>
                </div>
              </div>

            </div>

            <!-- Bottom nav -->
            <div class="px-6 py-4 border-t grid grid-cols-2 gap-3" style="border-color:rgba(255,255,255,0.06);">
              <div class="rounded-xl p-3 text-center" style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                <p class="text-xs text-white/25"><span class="inline-block rtl:rotate-180" aria-hidden="true">←</span> {{ t('home.readerPrev') }}</p>
                <p class="text-xs text-white/40 mt-0.5 truncate">{{ t('home.readerPrevTitle') }}</p>
              </div>
              <div class="rounded-xl p-3 text-center" style="background:rgba(31,107,82,0.15); border:1px solid rgba(31,107,82,0.25);">
                <p class="text-xs text-brand-light">{{ t('home.readerNext') }} <span class="inline-block rtl:rotate-180" aria-hidden="true">→</span></p>
                <p class="text-xs text-white/60 mt-0.5 truncate">{{ t('home.readerNextTitle') }}</p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 5 — THE PROBLEM                                       -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section class="py-20 sm:py-28 px-4" style="background:#020205;">
      <div class="max-w-6xl mx-auto">

        <!-- Top: stat + headline -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-20 items-start mb-12">
          <div data-reveal>
            <p class="section-eyebrow text-brand-light mb-4">
              <span class="w-4 h-px bg-brand-light inline-block align-middle me-2"></span>
              {{ t('home.problemBadge') }}
            </p>
            <p class="font-semibold leading-none text-white tracking-tighter mb-4" style="font-size:clamp(3.5rem,8vw,6rem);">
              1.8<span class="text-brand-light">B</span>
            </p>
            <p class="text-white/35 leading-relaxed max-w-xs" style="font-size:1rem;">
              {{ t('home.problemStat') }}
            </p>
            <div class="mt-8 w-12 h-px bg-brand"></div>
          </div>

          <div data-reveal class="lg:pt-4">
            <h2 class="text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-white mb-5">
              {{ t('home.problemTitle') }}
            </h2>
            <p class="text-white/35 leading-relaxed">{{ t('home.problemSub') }}</p>
          </div>
        </div>

        <!-- Pain points -->
        <div class="space-y-4">
          <div
            v-for="(pain, i) in painPoints"
            :key="pain.key"
            data-reveal
            class="group flex items-start gap-4 sm:gap-6 rounded-2xl p-5 sm:p-6 transition-all duration-300"
            style="background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.06);"
            :style="{ transitionDelay: (i * 0.05) + 's' }"
          >
            <div class="icon-circle shrink-0" style="background:rgba(239,68,68,0.1);">
              <component :is="pain.icon" class="w-5 h-5 text-red-400" aria-hidden="true" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold text-white text-base sm:text-lg mb-1">{{ t(`home.${pain.key}Title`) }}</h3>
              <p class="text-white/40 leading-relaxed text-sm sm:text-base">{{ t(`home.${pain.key}Desc`) }}</p>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 6 — ROADMAP                                           -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section class="py-20 sm:py-28 px-4" style="background:#040408;">
      <div class="max-w-6xl mx-auto">

        <div class="text-center mb-12">
          <p data-reveal class="section-eyebrow text-brand-light mb-4">
            <span class="w-4 h-px bg-brand-light inline-block align-middle me-2"></span>
            {{ t('home.roadmapBadge') }}
          </p>
          <h2 data-reveal class="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-tight mb-4">
            {{ t('home.roadmapTitle') }}
          </h2>
          <p data-reveal class="text-white/40 text-lg">{{ t('home.roadmapSub') }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="(phase, i) in phases"
            :key="phase.key"
            data-reveal
            class="relative rounded-2xl p-6 transition-all duration-300"
            :style="phase.current
              ? 'background:rgba(31,107,82,0.08); border:1px solid rgba(31,107,82,0.3); box-shadow: 0 0 40px rgba(31,107,82,0.08);'
              : phase.done
                ? 'background:rgba(5,150,105,0.06); border:1px solid rgba(5,150,105,0.25);'
                : 'background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.07);'"
          >
            <div class="flex items-center justify-between mb-5">
              <span
                class="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest px-2.5 py-1 rounded-md"
                :style="phase.done
                  ? 'background:#059669; color:#fff;'
                  : phase.current
                    ? 'background:#0B3D2E; color:#fff;'
                    : 'background:rgba(255,255,255,0.06); color:rgba(255,255,255,0.3); border:1px solid rgba(255,255,255,0.08);'"
              >
                <Check v-if="phase.done" class="w-3 h-3 shrink-0" aria-hidden="true" />
                {{ phase.done ? t('home.roadmapCompleteBadge') : phase.current ? t('home.roadmapCurrentBadge') : t('home.roadmapPlannedBadge') }}
              </span>
            </div>
            <div class="icon-circle mb-4" :style="phase.current ? 'background:rgba(31,107,82,0.2);' : phase.done ? 'background:rgba(5,150,105,0.18);' : 'background:rgba(255,255,255,0.04);'">
              <component :is="phase.icon" class="w-5 h-5" :style="phase.current ? 'color:#3f9c7a;' : phase.done ? 'color:#10b981;' : 'color:rgba(255,255,255,0.2);'" aria-hidden="true" />
            </div>
            <h3 class="font-semibold text-lg mb-2" :style="phase.current ? 'color:#3f9c7a;' : phase.done ? 'color:#10b981;' : 'color:rgba(255,255,255,0.7);'">
              {{ t(`home.${phase.key}Title`) }}
            </h3>
            <p class="text-sm leading-relaxed" style="color:rgba(255,255,255,0.35);">{{ t(`home.${phase.key}Desc`) }}</p>
          </div>
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 7 — WHO IT'S FOR                                      -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section class="py-20 sm:py-28 px-4" style="background:#020205;">
      <div class="max-w-6xl mx-auto">

        <div class="text-center mb-12">
          <p data-reveal class="section-eyebrow text-brand-light mb-4">
            <span class="w-4 h-px bg-brand-light inline-block align-middle me-2"></span>
            {{ t('home.audienceBadge') }}
          </p>
          <h2 data-reveal class="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-tight">
            {{ t('home.audienceTitle') }}
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="(item, i) in audience"
            :key="item.key"
            data-reveal
            class="group relative rounded-2xl p-6 sm:p-7 overflow-hidden transition-all duration-300 hover:-translate-y-1"
            style="background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.07);"
          >
            <div class="icon-circle mb-5" :style="`background:${item.bgColor};`">
              <component :is="item.icon" class="w-5 h-5" :style="`color:${item.accent};`" aria-hidden="true" />
            </div>
            <h3 class="font-semibold text-base sm:text-lg mb-2 transition-colors duration-200" :style="`color:${item.accent};`">
              {{ t(`home.${item.key}Title`) }}
            </h3>
            <p class="text-sm leading-relaxed" style="color:rgba(255,255,255,0.35);">{{ t(`home.${item.key}Desc`) }}</p>
          </div>
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- SECTION 8 — FINAL CTA                                         -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <section
      class="home-final-cta relative py-20 sm:py-28 px-4 overflow-hidden bg-brand text-white"
    >
      <div class="relative z-10 max-w-2xl mx-auto text-center">

        <div data-reveal class="mb-8">
          <p class="arabic-center text-3xl sm:text-4xl text-white/80 mb-2">{{ t('home.finalDecorVerse') }}</p>
          <p class="text-white/70 text-sm">{{ t('home.finalVerseRef') }}</p>
        </div>

        <h2 data-reveal class="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-tight mb-4 tracking-tight">
          {{ t('home.finalTitle') }}
          <span class="text-white/90 italic">{{ t('home.finalTitleAccent') }}</span>
        </h2>

        <p data-reveal class="text-white/80 text-lg leading-relaxed max-w-lg mx-auto mb-12">
          {{ t('home.finalSub') }}
        </p>

        <div data-reveal class="flex flex-wrap gap-3 justify-center">
          <RouterLink
            v-if="!auth.isLoggedIn"
            to="/register"
            class="bg-white hover:bg-gray-50 text-brand px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 shadow-sm hover:-translate-y-0.5 hover:shadow-md"
          >
            {{ t('home.finalCta1') }}
          </RouterLink>
          <RouterLink
            to="/learn"
            :class="auth.isLoggedIn
              ? 'bg-white hover:bg-gray-50 text-brand shadow-sm hover:shadow-md'
              : 'border border-white/30 hover:border-white/60 hover:bg-white/10 text-white/85 hover:text-white'"
            class="px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            {{ t('home.finalCta2') }}
          </RouterLink>
        </div>

      </div>
    </section>

    <!-- ══════════════════════════════════════════════════════════════ -->
    <!-- FOOTER                                                        -->
    <!-- ══════════════════════════════════════════════════════════════ -->
    <footer style="background:#020205; border-top:1px solid rgba(255,255,255,0.06);">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6 sm:pt-12 sm:pb-8">

        <!-- Balanced top navigation row -->
        <div class="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8">

          <!-- About column -->
          <div class="md:col-span-4 space-y-3">
            <p class="text-xs font-semibold uppercase tracking-widest" style="color:rgba(255,255,255,0.35);">
              {{ t('brand.lockup') }}
            </p>
            <p class="text-sm leading-relaxed max-w-xs" style="color:rgba(255,255,255,0.5);">
              {{ t('home.footerTagline') }}
            </p>
            <p class="text-xs" style="color:rgba(255,255,255,0.35);">
              {{ t('home.badgeFree') }} · {{ t('home.badgeNoPaywalls') }} · {{ t('home.badgeNoAds') }}
            </p>
          </div>

          <!-- Platform links (compact 2-column grid so row height stays balanced) -->
          <div class="md:col-span-5">
            <p class="text-xs font-semibold uppercase tracking-widest mb-3" style="color:rgba(255,255,255,0.35);">
              {{ t('home.footerPlatform') }}
            </p>
            <ul class="grid grid-cols-2 gap-x-6 gap-y-2">
              <li v-for="link in footerPlatform" :key="link.label">
                <RouterLink :to="link.to" class="footer-link text-sm transition-colors duration-200">
                  {{ link.label }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <!-- Community & Legal links -->
          <div class="md:col-span-3">
            <p class="text-xs font-semibold uppercase tracking-widest mb-3" style="color:rgba(255,255,255,0.35);">
              {{ t('home.footerCommunity') }} &amp; {{ t('home.footerLegal') }}
            </p>
            <ul class="space-y-2">
              <li v-for="link in footerCommunityAndLegal" :key="link.label">
                <RouterLink
                  v-if="link.to"
                  :to="link.to"
                  class="footer-link text-sm transition-colors duration-200"
                >{{ link.label }}</RouterLink>
                <a
                  v-else
                  :href="link.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="footer-link text-sm transition-colors duration-200"
                >{{ link.label }}</a>
              </li>
            </ul>
          </div>

        </div>

        <!-- Large-type brand display with logo (scales fluidly to full container width) -->
        <div class="footer-brand-wrap w-full overflow-hidden py-5 sm:py-7" style="border-top:1px solid rgba(255,255,255,0.06);">
          <RouterLink
            to="/"
            class="footer-brand-display group flex w-full items-center justify-center whitespace-nowrap"
            :class="locale === 'ar' ? 'footer-brand-display--ar' : ''"
            :aria-label="t('brand.lockup')"
          >
            <img
              src="/logo-mark.svg?v=quiet-mihrab"
              :alt="t('brand.lockup')"
              class="footer-brand-mark shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <span
              class="footer-brand-wordmark block font-semibold select-none"
              :class="locale === 'ar' ? 'font-arabic tracking-normal' : 'tracking-[-0.04em]'"
              :lang="locale === 'ar' ? 'ar' : locale === 'sw' ? 'sw' : 'en'"
            >
              {{ t('brand.lockup') }}
            </span>
          </RouterLink>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5" style="border-top:1px solid rgba(255,255,255,0.06);">
          <p class="text-xs max-w-xl text-center sm:text-start" style="color:rgba(255,255,255,0.4);">
            © {{ new Date().getFullYear() }} Athar Al 'Ilm.
            {{ t('home.madeWithLove') }}
          </p>
          <p class="text-xs text-center sm:text-end" style="color:rgba(255,255,255,0.4); line-height:1.4;">
            {{ t('home.developedBy') }}
            <a href="https://aionexus.co.tz" target="_blank" rel="noopener noreferrer" class="underline decoration-white/20 hover:decoration-white/50">AIO Nexus Solutions</a>
          </p>
        </div>

      </div>
    </footer>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PrayerTimesCard from '@/components/home/PrayerTimesCard.vue'
import {
  Book,
  BookOpen,
  BookOpenCheck,
  Brain,
  ChartColumn,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Clock,
  Code,
  Flame,
  Globe,
  GraduationCap,
  LayoutGrid,
  MessageSquare,
  Monitor,
  Moon,
  Pencil,
  Scale,
  Shield,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from '@lucide/vue'

const quizAnswered = ref(false)

const { t, locale } = useI18n()
const auth = useAuthStore()

useSeo(() => ({
  description: t('home.seoDescription'),
  url:         `${SEO_ORIGIN}/`,
}))

// ── GSAP + Lenis refs ──────────────────────────────────────────────
let gsapCtx = null
let lenis   = null

// ── Static data ────────────────────────────────────────────────────

const heroStats = computed(() => [
  { value: '1.8B', label: t('home.statMuslims') },
  { value: '6',    label: t('home.statTracks')  },
  { value: '100%', label: t('home.statFree')    },
  { value: '3',    label: t('home.statLanguages') },
])

const painPoints = [
  { key: 'pain1', icon: LayoutGrid },
  { key: 'pain2', icon: ShieldOff },
  { key: 'pain3', icon: CirclePause },
]

const phases = [
  { key: 'phase1', done: true,  current: false, icon: Monitor },
  { key: 'phase2', done: false, current: true,  icon: Brain },
  { key: 'phase3', done: false, current: false, icon: MessageSquare },
  { key: 'phase4', done: false, current: false, icon: Smartphone },
  { key: 'phase5', done: false, current: false, icon: Pencil },
  { key: 'phase6', done: false, current: false, icon: Globe },
]

const audience = [
  { key: 'audience1', accent: '#059669', bgColor: 'rgba(5,150,105,0.1)',  icon: Globe },
  { key: 'audience2', accent: '#2563eb', bgColor: 'rgba(37,99,235,0.1)',  icon: Clock },
  { key: 'audience3', accent: '#7c3aed', bgColor: 'rgba(124,58,237,0.1)', icon: BookOpen },
  { key: 'audience4', accent: '#b45309', bgColor: 'rgba(180,83,9,0.1)',   icon: GraduationCap },
  { key: 'audience5', accent: '#475569', bgColor: 'rgba(71,85,105,0.1)',  icon: Code },
]

// Videos is gated to the 'videos' section (admins/content roles), so it only
// appears in the footer for those users — not students or the public.
const footerPlatform = computed(() => [
  { label: t('home.linkStartLearning'), to: '/learn' },
  { label: t('home.linkQuran'),         to: '/quran' },
  { label: t('nav.hadith'),             to: '/hadith' },
  { label: t('home.linkLibrary'),       to: '/library' },
  ...(auth.can('videos') ? [{ label: t('home.linkVideos'), to: '/videos' }] : []),
  { label: t('home.navDashboard'),      to: '/dashboard' },
  { label: t('nav.getStarted'),         to: '/register' },
  { label: t('home.linkLogin'),         to: '/login' },
])

const footerCommunityAndLegal = computed(() => [
  { label: t('home.linkContributors'), to: '/contributors' },
  { label: t('home.linkPrivacy'),      to: '/privacy' },
  { label: t('home.linkTerms'),        to: '/terms' },
])

// ── Lifecycle ──────────────────────────────────────────────────────
onMounted(async () => {
  // Reduced motion: skip Lenis/GSAP; CSS already keeps content visible.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('no-home-motion')
    return
  }

  // CSS already hides motion targets from first paint (SSG-safe). Reveal if GSAP never starts.
  const failSafe = window.setTimeout(() => {
    document.documentElement.classList.add('no-home-motion')
  }, 4000)

  try {
  // Dynamic imports — don't block initial render
  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis'),
  ])
  window.clearTimeout(failSafe)

  gsap.registerPlugin(ScrollTrigger)

  // ── Lenis smooth scroll ──────────────────────────────────────────
  lenis = new Lenis({
    duration: 1.2,
    easing: t => 1 - Math.pow(1 - t, 4),
    smoothWheel: true,
  })

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(time => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)

  // ── GSAP animations ──────────────────────────────────────────────
  gsapCtx = gsap.context(() => {

    // Hero entrance timeline (CSS already at opacity 0 via .js-home-motion)
    const heroTL = gsap.timeline({ delay: 0.05 })
    heroTL
      .fromTo('[data-h-badge]',  { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' })
      .fromTo('[data-h-line]',   { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.11, duration: 0.8, ease: 'power3.out' }, '-=0.3')
      .fromTo('[data-h-sub]',    { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, ease: 'power2.out' }, '-=0.45')
      .fromTo('[data-h-cta]',    { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, ease: 'power2.out' }, '-=0.4')
      .fromTo('[data-h-prayer]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out' }, '-=0.25')
      .fromTo('[data-h-mockup]', { y: 70, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: 'power3.out' }, 0.25)

    // ── Hero mockup internal "live demo" animations ───────────────
    // Runs after mockup entrance completes (~1.7s from page load)
    const mockupTL = gsap.timeline({ delay: 1.7 })
    mockupTL
      .fromTo('[data-hero-badge-streak]', {
        y: -20, opacity: 0, scale: 0.8,
      }, { y: 0, opacity: 1, scale: 1, duration: 0.65, ease: 'back.out(1.8)' })
      .fromTo('[data-hero-track-card]', {
        y: 10, opacity: 0,
      }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.45, ease: 'power2.out' }, '-=0.3')
      .to('[data-hero-progress]', {
        width: '34%', duration: 1.6, ease: 'power2.inOut',
      }, '-=0.1')
      .fromTo('[data-hero-lesson-row]', {
        y: 10, opacity: 0,
      }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, '-=1.3')
      .fromTo('[data-hero-badge-success]', {
        y: 20, opacity: 0, scale: 0.8,
      }, { y: 0, opacity: 1, scale: 1, duration: 0.65, ease: 'back.out(1.8)' }, '-=0.8')

    // Stats bar
    ScrollTrigger.create({
      trigger: '[data-stats-section]',
      start: 'top 82%',
      once: true,
      onEnter: () => {
        gsap.fromTo('[data-stat-item]', {
          y: 22, opacity: 0,
        }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.6, ease: 'power2.out' })
      },
    })

    // Bento cards stagger
    ScrollTrigger.create({
      trigger: '[data-bento-grid]',
      start: 'top 78%',
      once: true,
      onEnter: () => {
        gsap.fromTo('[data-bento-card]', {
          y: 44, opacity: 0,
        }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power2.out' })
      },
    })

    // ── Lesson reader mockup "live demo" animations ───────────────
    ScrollTrigger.create({
      trigger: '[data-reader-section]',
      start: 'top 72%',
      once: true,
      onEnter: () => {
        const readerTL = gsap.timeline()
        readerTL
          .to('[data-reader-progress]', {
            width: '38%', duration: 2, ease: 'power2.out',
          })
          .fromTo('[data-reader-line]', {
            scaleX: 0, transformOrigin: 'left center',
          }, { scaleX: 1, stagger: 0.1, duration: 0.45, ease: 'power2.out' }, '-=1.7')
          .fromTo('[data-reader-verse]', {
            x: 24, opacity: 0,
          }, { x: 0, opacity: 1, duration: 0.7, ease: 'power2.out' }, '-=0.9')
          .fromTo('[data-reader-quiz]', {
            y: 18, opacity: 0,
          }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.5')

        // Quiz answer selection fires ~2.4s after section enters view
        setTimeout(() => { quizAnswered.value = true }, 2400)
      },
    })

    // Generic [data-reveal] elements (pre-hidden by .js-home-motion CSS)
    gsap.utils.toArray('[data-reveal]').forEach(el => {
      gsap.fromTo(el, {
        y: 36, opacity: 0,
      }, {
        y: 0, opacity: 1, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 87%', once: true },
      })
    })

  }, '.home-page')
  } catch {
    // GSAP/Lenis failed — show content instead of leaving it at opacity 0
    window.clearTimeout(failSafe)
    document.documentElement.classList.add('no-home-motion')
  }
})

onUnmounted(() => {
  gsapCtx?.revert()
  lenis?.destroy()
  document.documentElement.classList.remove('no-home-motion')
  quizAnswered.value = false
})
</script>

