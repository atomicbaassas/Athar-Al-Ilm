// Homepage hadith shelf, in shelf order.
// shortcut: colours repeat colours.json here; use views/hadith/bookColours.js once it is merged.
import bukhari from '@/assets/calligraphy/1-sahih-al-bukhari.svg'
import muslim from '@/assets/calligraphy/2-sahih-muslim.svg'
import abudawud from '@/assets/calligraphy/3-sunan-abu-dawud.svg'
import tirmidhi from '@/assets/calligraphy/4-jami-at-tirmidhi.svg'
import ibnmajah from '@/assets/calligraphy/5-sunan-ibn-majah.svg'
import nasai from '@/assets/calligraphy/6-sunan-an-nasai.svg'
import malik from '@/assets/calligraphy/7-muwatta-malik.svg'
import nawawi from '@/assets/calligraphy/8-nawawi-40-hadith.svg'
import qudsi from '@/assets/calligraphy/9-40-hadith-qudsi.svg'

const INK = '#020A24'
const NAVY = '#061238'
const GOLD = '#FDB93F'
const CREAM = '#F6E9C4'

// thin: the calligraphy stands upright on the spine, [width, height, offset above the middle]
export const SHELF = [
  { key: 'bukhari', name: 'Sahih al-Bukhari', art: bukhari, bg: NAVY, dark: '#3A54AC', text: '#FFFFFF', cal: GOLD, height: 300, pad: '20px 18px', size: 20 },
  { key: 'muslim', name: 'Sahih Muslim', art: muslim, bg: GOLD, text: INK, cal: NAVY, height: 284, pad: '20px 18px', size: 20 },
  { key: 'abudawud', name: 'Sunan Abu Dawud', art: abudawud, bg: '#C8403A', text: '#FFFFFF', cal: CREAM, height: 300, pad: '20px 16px', size: 20 },
  { key: 'tirmidhi', name: 'Jami at-Tirmidhi', art: tirmidhi, bg: '#8FA3BD', text: INK, cal: INK, height: 264, pad: '20px 14px', size: 18 },
  { key: 'ibnmajah', name: 'Sunan Ibn Majah', art: ibnmajah, bg: '#CBD5E3', text: INK, cal: NAVY, height: 278, pad: '20px 14px', size: 18 },
  { key: 'nasai', name: "Sunan an-Nasa'i", art: nasai, bg: '#4E6680', text: '#FFFFFF', cal: GOLD, height: 293, pad: '20px 16px', size: 20 },
  { key: 'malik', name: 'Muwatta Malik', art: malik, bg: '#64BFAE', text: INK, cal: INK, height: 256, pad: '18px 12px', size: 18, thin: [58, 28, 29], min: 84 },
  { key: 'nawawi', name: "Nawawi's 40 Hadith", art: nawawi, bg: INK, dark: '#24357A', text: '#FFFFFF', cal: GOLD, height: 232, pad: '16px 9px', size: 17, thin: [93, 23, 46], fixed: 76 },
  { key: 'qudsi', name: '40 Hadith Qudsi', art: qudsi, bg: '#C8403A', text: '#FFFFFF', cal: CREAM, height: 232, pad: '16px 9px', size: 17, thin: [92, 23, 46], fixed: 76 },
]
