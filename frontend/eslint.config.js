import globals from 'globals'
import pluginVue from 'eslint-plugin-vue'
import vuejsAccessibility from 'eslint-plugin-vuejs-accessibility'

const colourAttrs = 'class|style|fill|stroke|stop-color|flood-color|color'
const hex = '/#[0-9a-fA-F]{3,8}\\b/'
const outline = '/(^|\\s)(\\S+:)?outline-none(\\s|$)/'

// Project rules: one built-in selector rule each, so each can be listed on its own.
const restrictedTemplate = pluginVue.rules['no-restricted-syntax']
const athar = {
  rules: {
    'no-dark-classes': restrictedTemplate,
    'no-hex-colours': restrictedTemplate,
    'no-outline-none': restrictedTemplate,
  },
}

// Shorten this list whenever you edit one of these files.
const legacy = {
  'no-restricted-properties': [
    'src/components/common/AppDialog.vue',
    'src/composables/useUnsavedChanges.js',
    'src/views/admin/LessonEditorView.vue',
  ],
  'athar/no-hex-colours': [
    'src/components/common/TrackCover.vue',
    'src/components/home/HomeHero.vue',
    'src/components/home/JoinSection.vue',
    'src/components/home/LearnSection.vue',
    'src/components/home/PrayerScene.vue',
    'src/components/home/QuranSample.vue',
    'src/components/home/SourcesSection.vue',
    'src/views/dashboard/DashboardView.vue',
  ],
  'athar/no-outline-none': [
    'src/components/common/SearchBox.vue',
    'src/views/quran/MushafPage.vue',
  ],
  'no-unused-vars': [
    'src/api/quran.js',
    'src/assets/theme.contrast.test.js',
    'src/components/EnrollLanguageModal.vue',
    'src/ssg/includedRoutes.js',
    'src/stores/progress.js',
    'src/views/admin/AdminEmailCampaignsView.vue',
    'src/views/admin/AdminTrackDetailView.vue',
    'src/views/hadith/hadithDetails.test.js',
    'src/views/launch/LaunchView.vue',
    'src/views/quran/AyahCard.vue',
    'src/views/quran/LargeAudioPlayer.vue',
    'src/views/quran/QuranView.vue',
    'src/views/videos/VideosView.vue',
  ],
  'vuejs-accessibility/label-has-for': [
    'src/views/admin/AdminAutomationsView.vue',
    'src/views/admin/AdminBadgesView.vue',
    'src/views/admin/AdminBookEditorView.vue',
    'src/views/admin/AdminCategoriesView.vue',
    'src/views/admin/AdminEmailCampaignsView.vue',
    'src/views/admin/AdminEmailSettingsView.vue',
    'src/views/admin/AdminEmailTemplatesView.vue',
    'src/views/admin/AdminIntegrationsView.vue',
    'src/views/admin/AdminRegistrationsView.vue',
    'src/views/admin/AdminRolesView.vue',
    'src/views/admin/AdminTranslationsView.vue',
    'src/views/admin/LessonEditorView.vue',
    'src/views/admin/TrackEditorView.vue',
  ],
  'vuejs-accessibility/no-static-element-interactions': [
    'src/components/admin/AdminMenu.vue',
    'src/components/audio/FullScreenPlayer.vue',
    'src/components/common/AppDialog.vue',
    'src/views/admin/AdminLayout.vue',
    'src/views/curriculum/CurriculumView.vue',
    'src/views/dashboard/DashboardSearch.vue',
  ],
  'vuejs-accessibility/click-events-have-key-events': [
    'src/components/admin/AdminMenu.vue',
    'src/components/common/AppDialog.vue',
    'src/views/admin/AdminLayout.vue',
  ],
  'vuejs-accessibility/mouse-events-have-key-events': [
    'src/components/FeedbackForm.vue',
  ],
  'vuejs-accessibility/media-has-caption': [
    'src/components/audio/MiniPlayer.vue',
    'src/components/blocks/BlockEditor.vue',
    'src/components/blocks/BlockRenderer.vue',
    'src/views/library/BookView.vue',
    'src/views/quran/QuranView.vue',
  ],
  'vuejs-accessibility/form-control-has-label': [
    'src/components/blocks/BlockEditor.vue',
    'src/components/blocks/EmailBlockEditor.vue',
    'src/components/common/PasswordField.vue',
    'src/views/admin/AdminBookEditorView.vue',
  ],
  'vuejs-accessibility/iframe-has-title': [
    'src/components/blocks/BlockEditor.vue',
    'src/components/blocks/BlockRenderer.vue',
  ],
  'vuejs-accessibility/no-redundant-roles': [
    'src/views/hadith/HadithTopicList.vue',
    'src/views/hadith/HadithView.vue',
  ],
  'vuejs-accessibility/interactive-supports-focus': [
    'src/views/quran/LargeAudioPlayer.vue',
  ],
}

export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'playwright-report/**', 'test-results/**'] },
  ...pluginVue.configs['flat/essential'],
  ...vuejsAccessibility.configs['flat/recommended'],
  {
    files: ['**/*.{js,mjs,vue}'],
    plugins: { athar },
    languageOptions: { globals: { ...globals.browser, ...globals.node, __SSG_API_BASE__: 'readonly' } },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
    },
  },
  {
    files: ['src/**/*.{js,vue}'],
    rules: {
      'no-restricted-globals': ['error', { name: 'confirm', message: 'Use AppDialog, not confirm().' }],
      'no-restricted-properties': ['error', { object: 'window', property: 'confirm', message: 'Use AppDialog, not window.confirm().' }],
    },
  },
  {
    files: ['src/**/*.vue'],
    rules: {
      'athar/no-dark-classes': ['error', {
        selector: 'VAttribute[key.name="class"] VLiteral[value=/(^|[\\s:])dark:/], VAttribute[key.argument.name="class"] Literal[value=/(^|[\\s:])dark:/], VAttribute[key.argument.name="class"] TemplateElement[value.raw=/(^|[\\s:])dark:/]',
        message: 'No dark: classes. Use colour roles (bg-card, text-heading) from the theme.',
      }],
      'athar/no-hex-colours': ['error', {
        selector: `VAttribute[key.name=/^(${colourAttrs})$/] VLiteral[value=${hex}], VAttribute[key.argument.name=/^(${colourAttrs})$/] Literal[value=${hex}], VAttribute[key.argument.name=/^(${colourAttrs})$/] TemplateElement[value.raw=${hex}]`,
        message: 'No hex colours in templates. Use colour roles or CSS variables (rgb(var(--...))).',
      }],
      'athar/no-outline-none': ['error', {
        selector: `VStartTag:not(:has(VAttribute[key.name="tabindex"] VLiteral[value="-1"]), :has(VAttribute[key.argument.name="tabindex"] UnaryExpression[operator="-"] Literal[value=1])):has(VAttribute[key.name="class"] VLiteral[value=${outline}], VAttribute[key.argument.name="class"] Literal[value=${outline}], VAttribute[key.argument.name="class"] TemplateElement[value.raw=${outline}])`,
        message: 'No outline-none. Use focus-visible:outline (or tabindex="-1" for programmatic focus).',
      }],
    },
  },
  ...Object.entries(legacy).map(([rule, files]) => ({ files, rules: { [rule]: 'off' } })),
]
