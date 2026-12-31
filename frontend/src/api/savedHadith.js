import client from './client'

const URL = '/progress/saved-hadith/'

/** The signed-in learner's saved hadith: [{ id, title }], newest first. */
export const savedHadithApi = {
  list: () => client.get(URL).then(r => r.data),
  add: items => client.post(URL, { items }).then(r => r.data),
  remove: id => client.delete(URL, { params: { id } }).then(r => r.data),
}
