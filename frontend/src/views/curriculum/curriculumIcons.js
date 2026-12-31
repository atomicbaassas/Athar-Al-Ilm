import {
  Book,
  Bookmark,
  Clock,
  Compass,
  FilePenLine,
  Heart,
  Languages,
  MessageCircle,
  Moon,
  Shield,
  Users,
  Wallet,
} from '@lucide/vue'

// Lucide icon key per track or subject, matched on slug/title keywords (EN + AR).
const RULES = [
  { icon: 'clock', words: ['prayer', 'swala', 'salah', 'salat', 'صلاة'] },
  { icon: 'wallet', words: ['zakat', 'zaka', 'zakah', 'زكاة'] },
  { icon: 'heart', words: ['janaza', 'janazah', 'funeral', 'جنازة'] },
  { icon: 'message-circle', words: ['dua', 'supplication', 'دعاء', 'أدعية'] },
  { icon: 'users', words: ['manners', 'adab', 'etiquette', 'آداب', 'أدب'] },
  { icon: 'moon', words: ['fasting', 'saum', 'swaum', 'sawm', 'siyam', 'ramadan', 'صيام', 'رمضان'] },
  { icon: 'compass', words: ['seerah', 'sirah', 'سيرة'] },
  { icon: 'shield', words: ['aqeedah', 'aqidah', 'creed', 'عقيدة'] },
  { icon: 'bookmark', words: ['hadith', 'hadeeth', 'حديث'] },
  { icon: 'book', words: ['quran', 'tafsir', 'قرآن'] },
  { icon: 'file-pen', words: ['fiqh', 'فقه'] },
  { icon: 'languages', words: ['arabic', 'grammar', 'nahw', 'عربية', 'نحو'] },
]

export const CURRICULUM_ICON_MAP = {
  clock: Clock,
  wallet: Wallet,
  heart: Heart,
  'message-circle': MessageCircle,
  users: Users,
  moon: Moon,
  compass: Compass,
  shield: Shield,
  bookmark: Bookmark,
  book: Book,
  'file-pen': FilePenLine,
  languages: Languages,
}

const FALLBACK_ICON = 'book'

export function iconForCurriculum(slug = '', title = '') {
  const haystack = `${slug} ${title}`.toLowerCase()
  const rule = RULES.find(r => r.words.some(w => haystack.includes(w)))
  return rule ? rule.icon : FALLBACK_ICON
}

export function resolveCurriculumIcon(icon = FALLBACK_ICON) {
  if (icon && typeof icon !== 'string') return icon
  const key = String(icon || FALLBACK_ICON).replace(/^pi-/, '')
  return CURRICULUM_ICON_MAP[key] || Book
}
