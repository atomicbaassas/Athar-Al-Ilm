<template>
  <!-- Pattern: Marketing — legal -->
  <div dir="ltr">
    <PageHeader title="Terms &amp; Conditions" description="Last updated: 25 June 2026" />
    <PageShell width="reading">
    <div class="legal">

      <p>
        Welcome to Athar Al 'Ilm. These Terms &amp; Conditions ("Terms") govern your use of
        <a href="https://atharulilm.or.tz">atharulilm.or.tz</a> (the "Service"). By accessing or using the
        Service, you agree to these Terms. If you do not agree, please do not use the Service.
      </p>

      <h2>About the Service</h2>
      <p>
        Athar Al 'Ilm is a free, open-source platform offering structured, scholar-verified Islamic learning
        content. The Service is provided for educational purposes and is free to use.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You are responsible for providing accurate information when registering.</li>
        <li>You are responsible for keeping your password secure and for activity under your account.</li>
        <li>You must notify us of any unauthorised use of your account.</li>
        <li>We may suspend or remove accounts that violate these Terms.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use the Service for any unlawful purpose or to harm others.</li>
        <li>Attempt to disrupt, attack, or gain unauthorised access to the platform or its data.</li>
        <li>Misrepresent religious content or use the Service to spread misinformation.</li>
        <li>Scrape, resell, or redistribute content in violation of its licence.</li>
      </ul>

      <h2>Content &amp; intellectual property</h2>
      <p>
        Learning content is reviewed by qualified scholars and provided for personal, educational use.
        The platform's source code is open source under the MIT Licence and available on
        <a href="https://github.com/atomicbaassas/Athar-Al-Ilm" target="_blank" rel="noopener noreferrer">GitHub</a>.
        Third-party materials (such as books and videos) remain the property of their respective owners.
      </p>

      <h2>Religious content disclaimer</h2>
      <p>
        Content on Athar Al 'Ilm is provided for learning and reflection. While we strive for accuracy and
        scholarly review, it is not a substitute for guidance from a qualified scholar. For personal
        rulings or sensitive matters, please consult a trusted scholar directly.
      </p>

      <h2>Disclaimer of warranties</h2>
      <p>
        The Service is provided "as is" and "as available", without warranties of any kind, whether
        express or implied. We do not guarantee that the Service will be uninterrupted, error-free, or
        free of inaccuracies.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, Athar Al 'Ilm and its contributors shall not be liable for any
        indirect, incidental, or consequential damages arising from your use of the Service.
      </p>

      <h2>Third-party links</h2>
      <p>
        The Service may link to or embed third-party sites and services (such as YouTube and GitHub). We
        are not responsible for the content or practices of those third parties.
      </p>

      <h2>Changes to these Terms</h2>
      <p>
        We may update these Terms from time to time. The "last updated" date above reflects the latest
        version. Continued use of the Service after changes means you accept the updated Terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these Terms? Email us at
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
  title: 'Terms & Conditions',
  description: 'The terms that govern your use of the Athar Al \'Ilm Islamic learning platform.',
  url: `${SEO_ORIGIN}/terms`,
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
