// The nine books in shelf order, each with its fixed colour. `text` sits on `bg`; `cal` is the calligraphy on it.
// `darkBg` replaces `bg` in dark mode. Shared with the homepage shelf.
export const BOOK_COLOURS = {
  bukhari: { bg: '#061238', darkBg: '#3A54AC', text: '#FFFFFF', cal: '#FDB93F' },
  muslim: { bg: '#FDB93F', text: '#020A24', cal: '#061238' },
  abudawud: { bg: '#C8403A', text: '#FFFFFF', cal: '#F6E9C4' },
  tirmidhi: { bg: '#8FA3BD', text: '#020A24', cal: '#020A24' },
  ibnmajah: { bg: '#CBD5E3', text: '#020A24', cal: '#061238' },
  nasai: { bg: '#4E6680', text: '#FFFFFF', cal: '#FDB93F' },
  malik: { bg: '#64BFAE', text: '#020A24', cal: '#020A24' },
  nawawi: { bg: '#020A24', darkBg: '#24357A', text: '#FFFFFF', cal: '#FDB93F' },
  qudsi: { bg: '#C8403A', text: '#FFFFFF', cal: '#F6E9C4' },
}
