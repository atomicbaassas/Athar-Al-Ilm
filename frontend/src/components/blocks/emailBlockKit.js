// Email-specific block constants + helpers used by EmailBlockEditor.vue.
// Mirrors blockKit.js but with email's own layout-block vocabulary (text,
// header, image, button, divider, spacer) — no verse/hadith/quiz.
import {
  ArrowUpDown,
  FileText,
  Hash,
  Image,
  Link,
  SlidersHorizontal,
} from '@lucide/vue'

export const EMAIL_BLOCK_TYPES = [
  { value: 'text',    label: 'Text',    icon: FileText,          iconColor: 'text-gray-500' },
  { value: 'header',  label: 'Header',  icon: Hash,              iconColor: 'text-blue-600' },
  { value: 'image',   label: 'Image',   icon: Image,             iconColor: 'text-orange-500' },
  { value: 'button',  label: 'Button',  icon: Link,              iconColor: 'text-[#0B3D2E]' },
  { value: 'divider', label: 'Divider', icon: SlidersHorizontal, iconColor: 'text-gray-400' },
  { value: 'spacer',  label: 'Spacer',  icon: ArrowUpDown,       iconColor: 'text-gray-400' },
]

export const EMAIL_BLOCK_DEFAULTS = {
  text:    { text: '' },
  header:  { text: '', level: 'h2' },
  image:   { url: '', alt: '', link: '' },
  button:  { label: '', url: '' },
  divider: {},
  spacer:  { height: 24 },
}

export const EMAIL_BLOCK_BADGE_CLASSES = {
  text:    'bg-gray-100 text-gray-600',
  header:  'bg-blue-100 text-blue-700',
  image:   'bg-orange-100 text-orange-600',
  button:  'bg-[#0B3D2E]/10 text-[#0B3D2E]',
  divider: 'bg-gray-100 text-gray-500',
  spacer:  'bg-gray-100 text-gray-400',
}

export const EMAIL_BLOCK_HEADER_CLASSES = {
  text:    'bg-gray-50 border-gray-100',
  header:  'bg-blue-50 border-blue-100',
  image:   'bg-orange-50 border-orange-100',
  button:  'bg-[#0B3D2E]/5 border-[#0B3D2E]/10',
  divider: 'bg-gray-50 border-gray-100',
  spacer:  'bg-gray-50 border-gray-100',
}

export const EMAIL_BLOCK_BORDER_CLASSES = {
  text:    'border-gray-200',
  header:  'border-blue-200',
  image:   'border-orange-200',
  button:  'border-[#0B3D2E]/30',
  divider: 'border-gray-200',
  spacer:  'border-gray-200',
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
