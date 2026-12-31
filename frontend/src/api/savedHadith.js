import client from './client'

/** The learner's saved hadith in their account: [{ id, title }], newest first. */
export const savedHadithApi = {
  list: () => client.get('/progress/saved-hadith/').then(r => r.data),
  add: items => client.post('/progress/saved-hadith/', { items }).then(r => r.data),
  remove: id => client.delete('/progress/saved-hadith/', { params: { id } }).then(r => r.data),
}
