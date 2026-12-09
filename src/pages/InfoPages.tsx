import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'What is the difference between a Style Bundle and an Outfit Bundle?',
    a: 'A Style Bundle is a collection of individual clothing pieces and accessories (2 to 8 garments plus 1 to 3 accessories) curated around your chosen aesthetic so you can mix and match them into your existing wardrobe. An Outfit Bundle gives you 1, 2, or 3 complete, coordinated head-to-toe looks designed to be worn together, with extra room to blend multiple aesthetics and customize each outfit separately.',
  },
  {
    q: 'Which should I choose if I want individual pieces vs. complete styled looks?',
    a: 'Choose a Style Bundle if you want versatile staple tops, bottoms, layers, and accessories to build out your closet. Choose an Outfit Bundle if you want cohesive, ready-to-wear outfits planned together from top to bottom.',
  },
  {
    q: 'Are Outfit Bundles guaranteed to include shoes? What if I say I am okay with shoes?',
    a: 'No—indicating that you are comfortable with shoes means we may consider shoes as an outfit component or accessory during sourcing, not that shoes are guaranteed in every outfit. Accessories vary from 1 to 3 pieces per outfit depending on what complements the look best.',
  },
  {
    q: 'Can I request dresses, skirts, jeans, or soft pants?',
    a: 'Yes! Your post-purchase questionnaire asks specifically about your comfort with dresses, dress-and-shoes or dress-and-shawl combinations, skirts, jeans, and soft pants, plus open text fields for your favorite silhouettes and absolute no-gos.',
  },
  {
    q: 'Can I mix aesthetics?',
    a: 'Yes. Outfit Bundles let you select a primary aesthetic and blend Y2K, Alternative, and Fairy influences—and you can describe distinct moods for each outfit. Even on single-aesthetic Style Bundles, you can share secondary influences in your questionnaire.',
  },
  {
    q: 'Can I upload inspiration images and link a Pinterest board?',
    a: 'Yes, both are completely optional! Style Bundle orders allow up to 5 inspiration images per order. Outfit Bundle orders allow up to 5 inspiration images per individual outfit so each look stays clearly separated, plus optional Pinterest board URLs.',
  },
  {
    q: 'Will I receive the exact pieces shown in the product photos?',
    a: 'No. Because every bundle is one-of-a-kind and individually curated from primarily thrifted and vintage finds (with occasional new items), listing photography demonstrates the aesthetic, styling, and quality of curation rather than exact guaranteed inventory.',
  },
  {
    q: 'How does the two-stage post-purchase questionnaire work?',
    a: 'Immediately after checkout, your confirmation page opens Part 1—the essential questionnaire covering sizes, fits, favorite/disliked colors, hard no-gos, pierced ears, and optional inspiration photos. Once Part 1 is submitted, you are invited to Part 2 ("Help us customize your bundle more!").',
  },
  {
    q: 'Is the second customization section (Part 2) mandatory?',
    a: 'No—Part 2 is 100% optional. It offers deeper preference rankings, sliders, and extra notes if you want to give us even more nuance, and includes a visible "Save and Come Back Later" button at the top. Skipping Part 2 will never hold up your order.',
  },
  {
    q: 'Can I leave and come back later to finish my questionnaire?',
    a: 'Yes. Your order confirmation includes your order number (for example, SUB-1001). Visit "Find My Questionnaire" anytime, verify your order number and purchaser email, and we will return you straight to your saved stage without losing your answers.',
  },
  {
    q: 'What happens if I forget to submit my questionnaire or submit it late?',
    a: 'If Part 1 is still incomplete, we send gentle reminder emails on Day 5 and Day 7. If we still have not received sizing after Day 7, we may begin sourcing flexible sizing options (such as free-size / L / XL where appropriate) so your order stays on track. You can still submit late—we display a clear disclaimer explaining that new notes may not apply to pieces already sourced.',
  },
  {
    q: 'How long does fulfillment take, and what is your shipping & returns policy?',
    a: 'Our standard custom curation and fulfillment window is 21 calendar days from order placement, and shipping is free. Because every bundle is individually sourced and hand-curated to your questionnaire, all sales are final—no refunds or exchanges.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        Frequently Asked Questions
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">
        Everything About Curated Bundles
      </h1>
      <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
        Straightforward answers on how Style Bundles and Outfit Bundles work, how questionnaires are
        used, and what to expect after checkout.
      </p>

      <div className="mt-8 space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="theme-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div
                  className="border-t px-5 py-4 text-sm leading-relaxed"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4 text-sm">
        <Link to="/shop" className="theme-btn-primary px-5 py-2.5 font-semibold">
          Browse Bundles
        </Link>
        <Link to="/contact" className="underline hover:opacity-80">
          Still have a question? Contact us
        </Link>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        About SUBCULTURES
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">
        One Studio, Three Expressive Fashion Worlds
      </h1>

      <div className="mt-6 space-y-5 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        <p>
          SubculturesStyleStudio was created to bring back the personal, tactile thrill of early-2000s
          subculture style—without mass-produced fast fashion or generic mystery boxes.
        </p>
        <p>
          Every order is individually hand-sourced by the owner from vintage racks, thrift finds, and
          occasional new pieces. Whether you enter through the <strong>Y2K</strong> door for glossy
          pink McBling staples, the <strong>Alternative</strong> door for worn leather, plaid, lace,
          and silver hardware, or the <strong>Fairy</strong> door for earthy fairy-grunge and soft-goth
          layers, your bundle starts with your own questionnaire answers—never a pre-packed warehouse box.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            step: '01. Choose Your Bundle',
            body: 'Pick a Style Bundle (individual mix-and-match pieces), an Outfit Bundle (1–3 complete looks with aesthetic blending), or an Accessory Bundle.',
          },
          {
            step: '02. Share Your Taste',
            body: 'Fill out Part 1 right after checkout with your sizes, fits, colors, and absolute no-gos—plus optional Part 2 rankings, photos, and Pinterest boards.',
          },
          {
            step: '03. Individually Sourced',
            body: 'We source every piece personally over our 21-day curation window and ship your bundle free with tracking emailed directly to you.',
          },
        ].map((card) => (
          <div key={card.step} className="theme-card p-5">
            <h2 className="font-theme-display text-lg font-bold">{card.step}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {card.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [topic, setTopic] = useState('Sizing & Curation Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, orderNumber, topic, message }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; error?: string };
      if (!resp.ok) {
        setResult({ ok: false, text: data.error || 'Could not send message.' });
      } else {
        setResult({ ok: true, text: data.message || 'Message received!' });
        setName('');
        setEmail('');
        setOrderNumber('');
        setMessage('');
      }
    } catch {
      setResult({ ok: false, text: 'Network error sending your message. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        Contact
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">Get in Touch</h1>
      <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        Questions about bundle sizing, aesthetic blending, or an existing order? Send a note below or
        email us at <strong>subculturesarcadia@gmail.com</strong>.
      </p>

      <form onSubmit={handleSubmit} className="theme-card mt-8 space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold">
              Your Name *
            </label>
            <input
              id="contact-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-semibold">
              Email Address *
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-topic" className="block text-xs font-semibold">
              Topic
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            >
              <option>Sizing &amp; Curation Question</option>
              <option>Existing Order / Questionnaire Help</option>
              <option>Outfit Bundle Aesthetic Blend</option>
              <option>Shipping &amp; Tracking</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="contact-order" className="block text-xs font-semibold">
              Order Number (optional)
            </label>
            <input
              id="contact-order"
              placeholder="e.g. SUB-1001"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-msg" className="block text-xs font-semibold">
            Message *
          </label>
          <textarea
            id="contact-msg"
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="mt-1.5 w-full border px-3 py-2.5 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-btn)',
            }}
          />
        </div>

        {result && (
          <p
            role="status"
            className="border px-4 py-3 text-sm"
            style={{
              borderColor: result.ok ? 'var(--accent)' : '#dc2626',
              backgroundColor: 'var(--bg-surface-alt)',
              borderRadius: 'var(--radius-btn)',
            }}
          >
            {result.text}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="theme-btn-primary px-6 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {submitting ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' | 'shipping' }) {
  const content =
    kind === 'privacy'
      ? {
          kicker: 'Privacy Notice',
          title: 'Privacy & Private Inspiration Photo Retention',
          sections: [
            {
              h: 'What We Collect',
              p: 'We collect only the information needed to curate and ship your order: your name, purchaser email, shipping address, questionnaire preferences, optional Pinterest links, and optional inspiration photos. Marketing opt-in is always separate and unchecked by default.',
            },
            {
              h: 'Who Can See Your Questionnaire & Photos',
              p: 'Your questionnaire responses and uploaded inspiration photos are private order records accessible only to the SubculturesStyleStudio owner through an authenticated admin dashboard. Customer uploads are never placed in public galleries, public links, or search indexes.',
            },
            {
              h: '30-Day Post-Fulfillment Image Retention',
              p: 'Customer-uploaded inspiration photos are retained for 30 calendar days after your order is manually marked fulfilled/shipped, after which the image files are automatically deleted while keeping your non-image order history intact.',
            },
          ],
        }
      : kind === 'shipping'
        ? {
            kicker: 'Shipping & Returns',
            title: 'Curation Window, Free Shipping & Final Sale Policy',
            sections: [
              {
                h: '21-Day Custom Curation Window',
                p: 'Every bundle is individually sourced and hand-curated around your questionnaire. Our target fulfillment window is 21 calendar days from successful order placement.',
              },
              {
                h: 'Free Shipping & Tracking',
                p: 'Standard shipping is free on all bundles. Once your order is packed and shipped, we manually mark it fulfilled and send your carrier and tracking number to your order email.',
              },
              {
                h: 'Final Sale (No Refunds or Exchanges)',
                p: 'Because every bundle consists of one-of-a-kind thrifted and vintage items sourced specifically for your sizes and preferences, all bundles are final sale with no refunds or exchanges. If an item arrives damaged or there is a fulfillment error, email subculturesarcadia@gmail.com.',
              },
            ],
          }
        : {
            kicker: 'Terms & Conditions',
            title: 'Curated Bundle Terms of Purchase',
            sections: [
              {
                h: 'Curated Physical Goods',
                p: 'Style Bundles, Outfit Bundles, and Accessory Bundles are individually curated collections of primarily thrifted and vintage garments and accessories (with occasional new items). Listing photos illustrate aesthetic direction and do not guarantee exact photographed garments.',
              },
              {
                h: 'Preferences & Optional Components',
                p: 'Your questionnaire guides sourcing. Indicating comfort with specific categories—such as shoes in an Outfit Bundle—allows us to consider them during curation and does not guarantee their inclusion.',
              },
              {
                h: 'Questionnaire Timing',
                p: 'If Part 1 is not completed after Day 5 and Day 7 reminders, we may source flexible sizing options where appropriate so fulfillment can continue. Late submissions remain accepted with the understanding that already-sourced pieces may not be exchangeable.',
              },
            ],
          };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        {content.kicker}
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">{content.title}</h1>
      <div className="mt-8 space-y-6">
        {content.sections.map((s) => (
          <section key={s.h} className="theme-card p-6">
            <h2 className="text-lg font-bold">{s.h}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {s.p}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
