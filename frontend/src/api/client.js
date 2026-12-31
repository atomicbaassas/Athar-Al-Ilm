import axios from 'axios'

// During SSG prerender (Node), relative URLs have no host, so point axios at an
// absolute origin (__SSG_API_BASE__, injected at build). In the browser, keep
// the relative base so requests stay same-origin behind nginx.
const baseURL = import.meta.env.SSR
  ? __SSG_API_BASE__
  : import.meta.env.VITE_API_BASE_URL || '/api/v1'

const client = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// SSG prerender runs these interceptors in Node (no localStorage/window), so
// guard browser access. Prerender only fetches public data — no token needed.
const isClient = typeof window !== 'undefined'

// Attach JWT to every request
client.interceptors.request.use((config) => {
  const token = isClient ? localStorage.getItem('access_token') : null
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
    // Days in a row and review dates follow the learner's own calendar.
    config.headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone
  }
  return config
})

// One refresh in flight at a time: parallel 401s all wait on the same request
// instead of each rotating the refresh token and invalidating the others.
let refreshInFlight = null

function refreshAccessToken() {
  if (!refreshInFlight) {
    const refresh = localStorage.getItem('refresh_token')
    refreshInFlight = axios
      .post(`${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/auth/token/refresh/`, { refresh })
      .then(({ data }) => {
        localStorage.setItem('access_token', data.access)
        return data.access
      })
      .finally(() => { refreshInFlight = null })
  }
  return refreshInFlight
}

// Only a refresh the server rejects ends the session. Network errors and 5xx
// leave the tokens alone so a flaky connection doesn't log the user out.
function isRejectedRefresh(err) {
  const status = err?.response?.status
  return status === 400 || status === 401
}

// Auto-refresh on 401
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (!isClient || error.response?.status !== 401 || original._retry || original.skipAuthRefresh) {
      return Promise.reject(error)
    }
    original._retry = true
    if (!localStorage.getItem('refresh_token')) return Promise.reject(error)

    try {
      const access = await refreshAccessToken()
      original.headers.Authorization = `Bearer ${access}`
      return client.request(original)
    } catch (refreshError) {
      if (isRejectedRefresh(refreshError)) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
      return Promise.reject(error)
    }
  }
)

export default client
