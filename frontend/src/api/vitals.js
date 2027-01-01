import client from './client'

const REPORT_URL = `${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/analytics/vitals/`

export const vitalsApi = {
  // Not through `client`: a speed report must carry no token, cookie or page address.
  send: (report) => fetch(REPORT_URL, {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  }).catch(() => {}),
  getAdmin: () => client.get('/analytics/admin/vitals/').then(r => r.data),
}
