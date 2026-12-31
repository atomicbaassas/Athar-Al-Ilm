// Shared content-block constants + helpers used by BlockEditor.vue and any view
// that needs block defaults (e.g. the lesson editor's load/normalize logic).
import {
  BookOpen,
  CircleHelp,
  FileText,
  Image,
  MessageSquare,
  Music,
  Video,
} from '@lucide/vue'

export const BLOCK_TYPES = [
  { value: 'text',   label: 'Text',   icon: FileText,      iconColor: 'text-gray-500' },
  { value: 'verse',  label: 'Verse',  icon: BookOpen,      iconColor: 'text-emerald-600' },
  { value: 'hadith', label: 'Hadith', icon: MessageSquare, iconColor: 'text-amber-600' },
  { value: 'image',  label: 'Image',  icon: Image,         iconColor: 'text-orange-500' },
  { value: 'video',  label: 'Video',  icon: Video,         iconColor: 'text-red-500' },
  { value: 'audio',  label: 'Audio',  icon: Music,         iconColor: 'text-sky-600' },
  { value: 'quiz',   label: 'Quiz',   icon: CircleHelp,    iconColor: 'text-purple-500' },
]

export const BLOCK_BADGE_CLASSES = {
  text:   'bg-gray-100 text-gray-600',
  verse:  'bg-emerald-100 text-emerald-700',
  hadith: 'bg-amber-100 text-amber-700',
  image:  'bg-orange-100 text-orange-600',
  video:  'bg-red-100 text-red-600',
  audio:  'bg-sky-100 text-sky-700',
  quiz:   'bg-purple-100 text-purple-600',
}

export const BLOCK_HEADER_CLASSES = {
  text:   'bg-gray-50 border-gray-100',
  verse:  'bg-emerald-50 border-emerald-100',
  hadith: 'bg-amber-50 border-amber-100',
  image:  'bg-orange-50 border-orange-100',
  video:  'bg-red-50 border-red-100',
  audio:  'bg-sky-50 border-sky-100',
  quiz:   'bg-purple-50 border-purple-100',
}

export const BLOCK_BORDER_CLASSES = {
  text:   'border-gray-200',
  verse:  'border-emerald-200',
  hadith: 'border-amber-200',
  image:  'border-orange-200',
  video:  'border-red-200',
  audio:  'border-sky-200',
  quiz:   'border-purple-200',
}

export const BLOCK_DEFAULTS = {
  text:   { text: '', source: '' },
  verse:  { arabic: '', translation: '', surah: '', ayah: null },
  hadith: { text: '', source: '', narrator: '' },
  image:  { url: '', caption: '' },
  video:  { url: '', caption: '' },
  audio:  { url: '', caption: '', speaker: '', source: '' },
  quiz:   { question: '', options: ['', '', '', ''], correct: 0, explanation: '' },
}

export function youtubeId(url) {
  if (!url) return null
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
  return match ? match[1] : null
}
