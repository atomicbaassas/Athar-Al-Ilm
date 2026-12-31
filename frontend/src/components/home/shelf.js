// Homepage hadith shelf, in shelf order. Colours come from the Hadith page.
import { BOOK_COLOURS } from '@/views/hadith/bookColours'
import bukhari from '@/assets/calligraphy/1-sahih-al-bukhari.svg'
import muslim from '@/assets/calligraphy/2-sahih-muslim.svg'
import abudawud from '@/assets/calligraphy/3-sunan-abu-dawud.svg'
import tirmidhi from '@/assets/calligraphy/4-jami-at-tirmidhi.svg'
import ibnmajah from '@/assets/calligraphy/5-sunan-ibn-majah.svg'
import nasai from '@/assets/calligraphy/6-sunan-an-nasai.svg'
import malik from '@/assets/calligraphy/7-muwatta-malik.svg'
import nawawi from '@/assets/calligraphy/8-nawawi-40-hadith.svg'
import qudsi from '@/assets/calligraphy/9-40-hadith-qudsi.svg'

// thin: the calligraphy stands upright on the spine, [width, height, offset above the middle, right edge]
export const SHELF = [
  { key: 'bukhari', name: 'Sahih al-Bukhari', art: bukhari, ...BOOK_COLOURS.bukhari, height: 300, pad: '20px 18px', size: 20 },
  { key: 'muslim', name: 'Sahih Muslim', art: muslim, ...BOOK_COLOURS.muslim, height: 284, pad: '20px 18px', size: 20 },
  { key: 'abudawud', name: 'Sunan Abu Dawud', art: abudawud, ...BOOK_COLOURS.abudawud, height: 300, pad: '20px 16px', size: 20 },
  { key: 'tirmidhi', name: 'Jami at-Tirmidhi', art: tirmidhi, ...BOOK_COLOURS.tirmidhi, height: 264, pad: '20px 14px', size: 18 },
  { key: 'ibnmajah', name: 'Sunan Ibn Majah', art: ibnmajah, ...BOOK_COLOURS.ibnmajah, height: 278, pad: '20px 14px', size: 18 },
  { key: 'nasai', name: "Sunan an-Nasa'i", art: nasai, ...BOOK_COLOURS.nasai, height: 293, pad: '20px 16px', size: 20 },
  { key: 'malik', name: 'Muwatta Malik', art: malik, ...BOOK_COLOURS.malik, height: 256, pad: '18px 12px', size: 18, thin: [58, 28, 29, 39], min: 84 },
  { key: 'nawawi', name: "Nawawi's 40 Hadith", art: nawawi, ...BOOK_COLOURS.nawawi, height: 232, pad: '16px 9px', size: 17, thin: [93, 23, 46, 33], fixed: 76 },
  { key: 'qudsi', name: '40 Hadith Qudsi', art: qudsi, ...BOOK_COLOURS.qudsi, height: 232, pad: '16px 9px', size: 17, thin: [92, 23, 46, 33], fixed: 76 },
]
