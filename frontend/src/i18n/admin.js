// Admin texts, loaded only with the admin pages. One file per area: { en, ar, sw }, used as admin.<file>.<key>.
import { LOCALES, i18n } from './index'

const files = import.meta.glob('./admin/*.json', { eager: true, import: 'default' })
for (const [path, texts] of Object.entries(files)) {
  const area = path.match(/([^/]+)\.json$/)[1]
  for (const locale of LOCALES) i18n.global.mergeLocaleMessage(locale, { admin: { [area]: texts[locale] } })
}
