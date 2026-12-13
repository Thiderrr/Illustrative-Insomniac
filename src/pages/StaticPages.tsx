import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { dataService } from '../services/dataService';

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Illustrative Insomniac — Digital Art Commissions"
        description="Meet the artist behind Illustrative Insomniac and learn about our commission process, quality promise, and studio workflow."
        canonicalPath="/about"
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold">About Illustrative Insomniac</h1>
        <div className="card-surface p-6 sm:p-8 space-y-4 text-base text-[var(--color-ink-muted)] leading-relaxed">
          <p>
            <strong className="text-[var(--color-ink)]">Illustrative Insomniac</strong> is an independent digital art studio focused on expressive portraits, original character sheets, and atmospheric scene illustrations.
          </p>
          <p>
            To keep turnaround predictable and give every piece dedicated care, the studio limits the active commission queue to <strong>2 slots at a time</strong>. Pricing is fixed by tier in both Philippine Pesos (PHP) and US Dollars (USD)—no back-and-forth custom quote guesswork.
          </p>
          <p>
            Every order follows a transparent milestone structure: a deposit locks your slot, a watermarked preview lets you confirm the direction with included revisions, and final high-resolution downloads unlock once the remaining balance is settled.
          </p>
          <div className="pt-2">
            <Link to="/commissions" className="btn-primary">
              Browse Commission Tiers
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export function FaqPage() {
  const items = [
    {
      q: 'How do payments work in PHP and USD?',
      a: 'Each tier has fixed prices set in PHP and USD. Buyers in PHP can pay via GCash or PayPal; buyers in USD pay via PayPal. This initial release runs in demo mode—no real money is charged.',
    },
    {
      q: 'Why are active commissions capped at 2?',
      a: 'Capping active slots keeps turnaround fast and communication personal. When both slots are occupied, up to 2 buyers can join the waitlist and claim a freed slot within 24 hours.',
    },
    {
      q: 'What happens if I do not pay the deposit immediately?',
      a: 'Unpaid orders hold a slot for 24 hours before expiring automatically so another buyer can claim the opening.',
    },
    {
      q: 'What subjects are not accepted?',
      a: 'NSFW and gore commissions are strictly not accepted. All briefs require confirmation of this rule prior to checkout.',
    },
    {
      q: 'How are final high-resolution files delivered?',
      a: 'Once you approve the watermarked preview and pay the balance, signed download links for the final files unlock directly on your Order Detail page.',
    },
  ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };

  return (
    <>
      <SeoHead
        title="Frequently Asked Questions — Illustrative Insomniac"
        description="Answers on pricing in PHP & USD, deposit and balance milestones, waitlist holds, revisions, and content rules."
        canonicalPath="/faq"
        jsonLd={faqJsonLd}
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold">Frequently Asked Questions</h1>
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.q} className="card-surface p-6">
              <h2 className="text-lg font-bold text-[var(--color-primary-deep)]">{item.q}</h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <SeoHead
        title="Commission Terms of Service — Illustrative Insomniac"
        description="Usage rights, personal vs commercial licensing, revision rules, turnaround expectations, and SFW content guidelines."
        canonicalPath="/terms"
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold">Commission Terms of Service</h1>
        <div className="card-surface p-6 sm:p-8 space-y-5 text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">1. Content Restrictions</h2>
            <p className="mt-1">
              Illustrative Insomniac strictly does not accept NSFW, sexually explicit, or gore commissions. Any order violating these rules will be declined and cancelled.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">2. Personal vs. Commercial Usage</h2>
            <p className="mt-1">
              Personal commissions are for non-commercial display, avatars, and personal prints. Commercial usage (merchandise, monetized branding, book covers, or game assets) must be selected in the commission brief. The artist retains moral rights and portfolio display rights unless agreed otherwise.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">3. Revisions & Turnaround</h2>
            <p className="mt-1">
              Each tier includes a fixed number of revisions applied during sketch and watermarked preview stages. Estimated turnaround begins once the artist accepts your deposit-paid brief.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">4. Payment Milestones</h2>
            <p className="mt-1">
              A deposit (default 50%) is required to begin work. Final high-resolution files are released only after the buyer approves the preview and settles the remaining balance.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

export function RefundPolicyPage() {
  return (
    <>
      <SeoHead
        title="Refund Policy — Illustrative Insomniac"
        description="Cancellation and refund rules across each stage of an Illustrative Insomniac art commission."
        canonicalPath="/refund-policy"
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold">Refund Policy</h1>
        <div className="rounded-lg border border-[var(--color-info-border)] bg-[var(--color-info-bg)] p-4 text-sm text-[var(--color-info-text)]">
          <strong>Launch Placeholder Notice (PRD Section 13):</strong> Final deposit refundability terms once an artist accepts an order are pending final legal review prior to live payment launch.
        </div>
        <div className="card-surface p-6 sm:p-8 space-y-4 text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed">
          <p>
            <strong className="text-[var(--color-ink)]">Before Artist Acceptance (`deposit_paid`):</strong> If the artist declines the order (for example, due to content rules or scheduling conflicts), a 100% refund of the deposit is issued.
          </p>
          <p>
            <strong className="text-[var(--color-ink)]">During Work (`in_progress` / `awaiting_approval`):</strong> Refund eligibility depends on work already completed; partial or non-refundable deposit rules will be finalized before live payment processing begins.
          </p>
          <p>
            <strong className="text-[var(--color-ink)]">After Final Delivery (`completed`):</strong> Once final high-resolution files have been released, orders are non-refundable.
          </p>
        </div>
      </div>
    </>
  );
}

export function PrivacyPolicyPage() {
  return (
    <>
      <SeoHead
        title="Privacy Policy & Cookie Notice — Illustrative Insomniac"
        description="How Illustrative Insomniac handles personal data in alignment with the Philippine Data Privacy Act (RA 10173)."
        canonicalPath="/privacy-policy"
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold">Privacy Policy & Cookie Notice</h1>
        <div className="card-surface p-6 sm:p-8 space-y-4 text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed">
          <p>
            Illustrative Insomniac collects only the personal information necessary to create your account, process commission briefs and reference uploads, and deliver order updates (display name, email address, preferred currency, optional contact handle, and order records).
          </p>
          <p>
            Data handling is aligned with the <strong className="text-[var(--color-ink)]">Philippine Data Privacy Act of 2012 (RA 10173)</strong> and applicable international protections for USD buyers. Reference images and final files are stored in private buckets accessible only to you and the studio admin.
          </p>
          <p>
            <strong className="text-[var(--color-ink)]">Cookies & Local Storage:</strong> We use strictly essential session storage and local storage for authentication and your PHP/USD currency preference. You may request account data export or deletion via the Contact page.
          </p>
        </div>
      </div>
    </>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErr(null);
    try {
      await dataService.submitContactForm({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact — Illustrative Insomniac"
        description="Send a commission inquiry, commercial licensing question, or account data request to Illustrative Insomniac."
        canonicalPath="/contact"
      />
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-3xl sm:text-4xl font-extrabold">Contact the Studio</h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--color-ink-muted)]">
          Questions about licensing, turnaround, or an existing commission? Send a message directly to the artist.
        </p>

        {sent ? (
          <div className="mt-6 card-surface p-6 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-[var(--color-success-text)] mx-auto" />
            <h2 className="text-xl font-bold">Message Sent</h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Thank you for reaching out! The artist will reply to your email address shortly.
            </p>
            <button type="button" onClick={() => setSent(false)} className="btn-secondary">
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 card-surface p-6 space-y-4">
            <div>
              <label htmlFor="contact-name" className="block text-sm font-semibold mb-1">
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-sm font-semibold mb-1">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-subject" className="block text-sm font-semibold mb-1">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Commission inquiry, commercial rights, etc."
                className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-message" className="block text-sm font-semibold mb-1">
                Message
              </label>
              <textarea
                id="contact-message"
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-soft)] bg-white p-3 text-sm"
              />
            </div>
            {err && (
              <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>
            )}
            <button type="submit" disabled={sending} className="btn-primary w-full">
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{sending ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        )}
      </div>
    </>
  );
}
