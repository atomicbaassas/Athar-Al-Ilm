<template>
  <!-- Pattern: Marketing — legal -->
  <div dir="ltr">
    <PageHeader title="Privacy Policy" description="Last updated: 25 June 2026" />
    <PageShell width="reading">
    <div class="legal">

      <p>
        Athar Al 'Ilm ("we", "us", "our") is a free, open-source Islamic learning platform. This Privacy
        Policy explains what information we collect, how we use it, and the choices you have. By using
        <a href="https://atharulilm.or.tz">atharulilm.or.tz</a> you agree to this policy.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account information</strong> — your email address, username, and (optionally) your full name when you register.</li>
        <li><strong>Learning data</strong> — your progress, completed lessons, quiz answers, enrolled tracks, and streaks, so we can show your dashboard and track your journey.</li>
        <li><strong>Usage data</strong> — anonymous analytics about how pages are used, collected via Google Analytics (e.g. pages visited, device and browser type).</li>
        <li><strong>Technical data</strong> — standard server logs such as IP address and request times, used for security and reliability.</li>
      </ul>

      <h2>How we use your information</h2>
      <ul>
        <li>To create and secure your account and keep you signed in.</li>
        <li>To save and display your learning progress.</li>
        <li>To understand how the platform is used and improve it.</li>
        <li>To protect the service against abuse, fraud, and technical issues.</li>
      </ul>

      <h2>Cookies &amp; local storage</h2>
      <p>
        We store your authentication tokens and preferences (such as language and theme) in your
        browser's local storage so you stay signed in and the site remembers your settings. Google
        Analytics may set cookies to measure usage. You can clear these at any time through your browser.
      </p>

      <h2>How your data is stored</h2>
      <p>
        Account and learning data is stored in our database, and uploaded files (such as book PDFs and
        images) are stored on our file storage. Passwords are never stored in plain text — they are
        hashed. Access to the platform is authenticated with secure tokens (JWT).
      </p>

      <h2>Sharing your information</h2>
      <p>
        We do not sell your personal information. We share data only with the services needed to run the
        platform — for example Google Analytics (usage measurement) and YouTube (when videos are embedded).
        These third parties have their own privacy policies.
      </p>

      <h2>Your rights</h2>
      <ul>
        <li>Access and update your basic profile from your account settings.</li>
        <li>Request deletion of your account and associated data by contacting us.</li>
        <li>Opt out of analytics by using browser controls or extensions that block Google Analytics.</li>
      </ul>

      <h2>Children's privacy</h2>
      <p>
        Athar Al 'Ilm is intended for general audiences. We do not knowingly collect personal information from
        children under 13. If you believe a child has provided us information, please contact us and we
        will remove it.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this Privacy Policy from time to time. The "last updated" date above will reflect any
        changes. Continued use of the platform after changes means you accept the updated policy.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy? Email us at
        <a href="mailto:admin@atharulilm.or.tz">admin@atharulilm.or.tz</a>.
      </p>
    </div>
    </PageShell>
  </div>
</template>

<script setup>
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

useSeo({
  title: 'Privacy Policy',
  description: 'How Athar Al \'Ilm collects, uses, and protects your information.',
  url: `${SEO_ORIGIN}/privacy`,
})
</script>

<style scoped>
.legal { color: rgb(var(--body)); }
.legal :deep(p) { line-height: 1.75; margin-bottom: 1rem; color: rgb(var(--body)); }
.legal :deep(h2) {
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1.3;
  color: rgb(var(--heading));
  margin-top: 2.25rem;
  margin-bottom: 0.75rem;
}
.legal :deep(ul) { list-style: disc; padding-inline-start: 1.5rem; margin-bottom: 1rem; }
.legal :deep(li) { line-height: 1.7; margin-bottom: 0.5rem; color: rgb(var(--body)); }
.legal :deep(a) { color: rgb(var(--heading)); text-decoration: underline; text-underline-offset: 2px; }
.legal :deep(a:hover) { color: rgb(var(--link-hover)); }
</style>
