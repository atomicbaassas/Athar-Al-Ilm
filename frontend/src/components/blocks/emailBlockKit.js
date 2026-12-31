// Email-specific block constants + helpers used by EmailBlockEditor.vue.
// Mirrors blockKit.js but with email's own layout-block vocabulary (text,
// header, image, button, divider, spacer) — no verse/hadith/quiz.

export const EMAIL_BLOCK_TYPES = [
  { value: 'text',    labelKey: 'admin.blocks.type.text', icon: 'M4 6h16M4 12h16M4 18h7' },
  { value: 'header',  labelKey: 'admin.blocks.type.header', icon: 'M4 6h16M4 12h10M4 18h6' },
  { value: 'image',   labelKey: 'admin.blocks.type.image', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { value: 'button',  labelKey: 'admin.blocks.type.button', icon: 'M9 12h6m-6 4h6M5 8h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8a2 2 0 012-2z' },
  { value: 'divider', labelKey: 'admin.blocks.type.divider', icon: 'M4 12h16' },
  { value: 'spacer',  labelKey: 'admin.blocks.type.spacer', icon: 'M12 4v4m0 8v4M4 12h1m14 0h1' },
]

export const EMAIL_BLOCK_DEFAULTS = {
  text:    { text: '' },
  header:  { text: '', level: 'h2' },
  image:   { url: '', alt: '', link: '' },
  button:  { label: '', url: '' },
  divider: {},
  spacer:  { height: 24 },
}

// Mirrors apps.emails.personalize.MERGE_TAG_CATALOGUE — drives the merge-tag
// palette shown next to the block editor.
export const MERGE_TAG_CATALOGUE = {
  universal: ['full_name', 'email'],
  verification: ['verify_url'],
  password_reset: ['reset_url'],
  badge_earned: ['badge_name', 'badge_reward'],
  automation: ['track_title'],
}
