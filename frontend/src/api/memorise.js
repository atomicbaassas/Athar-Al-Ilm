import client from './client'

/** The learner's own record of memorised ayat. States: new, memorised, review. */
export const memoriseApi = {
  overview: () => client.get('/memorise/').then(r => r.data),
  setGoal: goal => client.patch('/memorise/', { daily_goal: goal }).then(r => r.data),
  surah: n => client.get(`/memorise/${n}/`).then(r => r.data),
  addSurah: n => client.put(`/memorise/${n}/`).then(r => r.data),
  removeSurah: n => client.delete(`/memorise/${n}/`).then(r => r.data),
  /** marks: [{ ayah, state, changed_at }] with changed_at = when the learner tapped. */
  mark: (n, marks) => client.post(`/memorise/${n}/`, { marks }).then(r => r.data),
}
