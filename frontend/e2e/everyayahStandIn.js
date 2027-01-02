// Test only, put before sw.js by vite.downloads.config.js: everyayah.com is never asked.
// The local server answers for it, and stops answering when the test goes offline.
{
  const real = self.fetch.bind(self)
  self.fetch = (input, init) => {
    const url = new URL(input.url || input, self.location.href)
    return url.hostname === 'everyayah.com'
      ? real(`/__everyayah${url.pathname}`, { method: init?.method || input.method })
      : real(input, init)
  }
  // The worker leaves HEAD requests to the browser, which would go to the real host.
  self.addEventListener('fetch', (event) => {
    const { request } = event
    if (request.method === 'HEAD' && new URL(request.url).hostname === 'everyayah.com') event.respondWith(self.fetch(request))
  })
}
