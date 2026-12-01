import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO.jsx';
import { SIZE_CHART_DATA, FAQ_ITEMS } from '../data/editorialContent.js';

export default function SizeGuidePage() {
  const navigate = useNavigate();

  // Interactive Size Calculator State
  const [unit, setUnit] = useState('inches');
  const [chestInput, setChestInput] = useState('39');
  const [fitPref, setFitPref] = useState('Regular Fit');
  const [heightCm, setHeightCm] = useState('173');
  const [openFaq, setOpenFaq] = useState(0);

  const numericChest = parseFloat(chestInput) || 0;
  const chestInches = unit === 'cm' ? numericChest / 2.54 : numericChest;

  // Adjust effective chest by fit preference
  const getRecommendedSize = () => {
    if (chestInches <= 0) return null;
    let adjusted = chestInches;
    if (fitPref === 'Slim Fit') adjusted -= 0.5;
    if (fitPref === 'Oversized Fit') adjusted += 1.5;

    if (adjusted < 37) return { size: 'S', note: 'Best for chests 35"–37". Clean shoulder line with comfortable tropical ease.' };
    if (adjusted < 39) return { size: 'M', note: 'Our most popular Sri Lankan fit for chests 37"–39". Balanced chest and waist room.' };
    if (adjusted < 41) return { size: 'L', note: 'Ideal for chests 39"–41". Offers breathable airflow for warm weather.' };
    if (adjusted < 43) return { size: 'XL', note: 'Tailored for chests 41"–43" with generous upper-body comfort.' };
    return { size: 'XXL', note: 'Designed for chests 43"–45"+. Consider our Custom Studio if you need bespoke proportions.' };
  };

  const recommendation = getRecommendedSize();
  const parsedHeight = parseFloat(heightCm) || 173;
  const lengthTip = parsedHeight >= 180
    ? 'Because you are 180 cm (5\'11") or taller, consider sizing up or requesting extra shirt length in our Custom Studio.'
    : parsedHeight <= 165
      ? 'At 165 cm (5\'5") or under, standard S/M lengths sit cleanly around mid-fly for untucked wear.'
      : 'Standard Heralds shirt lengths (28.5"–30.5") provide balanced untucked proportions for your height.';

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer
      }
    }))
  };

  return (
    <main className="container fade-in" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title="Men's Shirt Size Guide & Fit Calculator | Heralds Sri Lanka"
        description="Find your exact men's shirt size in Sri Lanka with the Heralds interactive fit calculator, S–XXL measurement chart (inches & cm), and frequently asked questions."
        canonical="/size-guide"
        keywords="Men's Shirt Size Chart Sri Lanka, Shirt Size Calculator, Heralds Size Guide, Buy Shirts Online Sri Lanka, Shirt Measurement Guide"
        schema={faqSchema}
      />

      <div className="page-header">
        <h1 className="section-title">SIZE &amp; FIT GUIDE</h1>
        <p style={{ textAlign: 'center', color: '#555', maxWidth: '720px', margin: '-1rem auto 3rem', fontSize: '1.08rem', lineHeight: '1.7' }}>
          Use our interactive Sri Lankan men&apos;s shirt size calculator and garment measurement chart to choose your ideal fit with confidence before placing an order.
        </p>
      </div>

      {/* Interactive Calculator */}
      <section className="size-calc-card">
        <div className="size-calc-inputs">
          <h2>Interactive Fit Calculator</h2>
          <p style={{ color: '#666', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Enter your chest measurement around the fullest part of your chest and choose your preferred silhouette.
          </p>

          <div className="control-group">
            <label>MEASUREMENT UNIT</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className={`filter-pill ${unit === 'inches' ? 'active' : ''}`}
                onClick={() => {
                  if (unit === 'cm') {
                    setUnit('inches');
                    setChestInput(String(Math.round((parseFloat(chestInput) || 99) / 2.54)));
                  }
                }}
              >
                Inches (in)
              </button>
              <button
                type="button"
                className={`filter-pill ${unit === 'cm' ? 'active' : ''}`}
                onClick={() => {
                  if (unit === 'inches') {
                    setUnit('cm');
                    setChestInput(String(Math.round((parseFloat(chestInput) || 39) * 2.54)));
                  }
                }}
              >
                Centimeters (cm)
              </button>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="chest-input">YOUR CHEST MEASUREMENT ({unit.toUpperCase()})</label>
            <input
              id="chest-input"
              type="number"
              className="control-input"
              value={chestInput}
              min={unit === 'inches' ? 30 : 75}
              max={unit === 'inches' ? 54 : 140}
              onChange={(e) => setChestInput(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="height-input">YOUR HEIGHT (CM)</label>
            <input
              id="height-input"
              type="number"
              className="control-input"
              value={heightCm}
              min={145}
              max={210}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>

          <div className="control-group">
            <label htmlFor="fit-select">PREFERRED FIT</label>
            <select
              id="fit-select"
              className="control-select"
              value={fitPref}
              onChange={(e) => setFitPref(e.target.value)}
            >
              <option value="Slim Fit">Slim Fit (Closer to torso)</option>
              <option value="Regular Fit">Regular Fit (Balanced everyday comfort)</option>
              <option value="Oversized Fit">Oversized Fit (Relaxed street silhouette)</option>
            </select>
          </div>
        </div>

        <div className="size-calc-result">
          <span className="size-result-label">RECOMMENDED HERALDS SIZE</span>
          <div className="size-result-badge">
            {recommendation ? recommendation.size : '—'}
          </div>
          <p className="size-result-note">
            {recommendation
              ? recommendation.note
              : 'Enter a valid chest measurement to calculate your recommended size.'}
          </p>
          <p className="size-result-tip">{lengthTip}</p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <button className="btn-primary" onClick={() => { navigate('/products'); window.scrollTo(0, 0); }}>
              Shop Collection
            </button>
            <button className="btn-secondary" onClick={() => { navigate('/customizable'); window.scrollTo(0, 0); }}>
              Custom Studio
            </button>
          </div>
        </div>
      </section>

      {/* Garment Measurement Chart */}
      <section style={{ marginTop: '5rem' }}>
        <h2 className="section-title">GARMENT SIZE CHART</h2>
        <p style={{ textAlign: 'center', color: '#666', marginBottom: '2rem' }}>
          All measurements below indicate finished garment dimensions (with standard ease already included).
        </p>
        <div className="size-table-wrap">
          <table className="size-table">
            <thead>
              <tr>
                <th>Size</th>
                <th>Body Chest (in)</th>
                <th>Garment Chest (in)</th>
                <th>Garment Chest (cm)</th>
                <th>Shoulder</th>
                <th>Shirt Length</th>
                <th>Short Sleeve</th>
                <th>Long Sleeve</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_CHART_DATA.map(row => (
                <tr key={row.size} className={recommendation?.size === row.size ? 'highlighted-row' : ''}>
                  <td><strong>{row.size}</strong></td>
                  <td>{row.suggestedBodyChestIn}</td>
                  <td>{row.chestIn}</td>
                  <td>{row.chestCm}</td>
                  <td>{row.shoulderIn}</td>
                  <td>{row.lengthIn}</td>
                  <td>{row.sleeveShortIn}</td>
                  <td>{row.sleeveLongIn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* How to Measure */}
      <section className="seo-brand-intro" style={{ marginTop: '5rem' }}>
        <h2>HOW TO MEASURE YOURSELF ACCURATELY AT HOME</h2>
        <div className="measure-steps-grid">
          <div className="measure-step">
            <h3>1. Chest</h3>
            <p>Stand relaxed and wrap a soft measuring tape horizontally around the fullest part of your chest, just under your armpits. Keep two fingers behind the tape so you do not pull too tight.</p>
          </div>
          <div className="measure-step">
            <h3>2. Shoulder Width</h3>
            <p>Measure straight across the upper back from the outer edge of one shoulder bone to the other. Alternatively, lay a well-fitting shirt flat and measure seam-to-seam.</p>
          </div>
          <div className="measure-step">
            <h3>3. Shirt Length</h3>
            <p>Measure vertically down your back starting from the base of the neck collar down to where you prefer the shirt hem to rest (typically mid-fly for untucked casual styles).</p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section style={{ marginTop: '5rem' }}>
        <h2 className="section-title">FREQUENTLY ASKED QUESTIONS</h2>
        <div className="faq-list">
          {FAQ_ITEMS.map((item, idx) => (
            <div key={idx} className={`faq-item ${openFaq === idx ? 'open' : ''}`}>
              <button
                type="button"
                className="faq-question"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                aria-expanded={openFaq === idx}
              >
                <span>{item.question}</span>
                <span className="faq-toggle">{openFaq === idx ? '−' : '+'}</span>
              </button>
              {openFaq === idx && (
                <div className="faq-answer">
                  <p>{item.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
