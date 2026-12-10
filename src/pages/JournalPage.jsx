import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SEO from '../components/SEO.jsx';
import { JOURNAL_ARTICLES, FABRIC_OCCASION_GUIDE } from '../data/editorialContent.js';

export function JournalIndex() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

  const categories = ['All', ...Array.from(new Set(JOURNAL_ARTICLES.map(a => a.category)))];
  const filtered = JOURNAL_ARTICLES.filter(a => {
    const matchesCat = selectedCategory === 'All' || a.category === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: "Heralds Men's Fashion & Style Journal — Sri Lanka",
    description: 'Editorial guides on printed shirts, tropical fabric selection, menswear sizing, and garment care tailored for Sri Lanka.',
    url: 'https://heralds-fe.vercel.app/journal',
    publisher: {
      '@type': 'Organization',
      name: 'Heralds Sri Lanka'
    }
  };

  return (
    <main className="container fade-in" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title="Men's Fashion Journal & Style Guides | Heralds Sri Lanka"
        description="Read original Sri Lankan men's style guides on choosing printed shirts, breathable tropical fabrics, linen oversized fits, smart casual outfits, and garment care."
        canonical="/journal"
        keywords="Men's Fashion Blog Sri Lanka, Printed Shirts Style Guide, Shirt Fabric Guide Sri Lanka, Smart Casual Men Sri Lanka, Heralds Journal"
        schema={schema}
      />

      <div className="page-header">
        <h1 className="section-title">THE HERALDS JOURNAL</h1>
        <p style={{ textAlign: 'center', color: '#555', maxWidth: '740px', margin: '-1rem auto 2rem', fontSize: '1.08rem', lineHeight: '1.7' }}>
          In-depth Sri Lankan menswear guides, textile research, and practical sizing advice curated by the Heralds Tailoring &amp; Design Desk in Matara.
        </p>
        <div style={{ maxWidth: '520px', margin: '0 auto 2rem' }}>
          <input
            type="text"
            className="control-input"
            style={{ borderRadius: '40px', padding: '13px 26px' }}
            placeholder="Search style guides, linen, sizing, care..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search journal guides"
          />
        </div>
      </div>

      <div className="filters-container" style={{ marginBottom: '3rem' }}>
        <div className="filter-row">
          {categories.map(cat => (
            <button
              key={cat}
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#777', margin: '4rem 0' }}>No guides match &ldquo;{query}&rdquo;. Try another keyword.</p>
      ) : (
        <div className="journal-grid">
          {filtered.map(article => (
            <article
              key={article.slug}
              className="journal-card"
              onClick={() => {
                navigate(`/journal/${article.slug}`);
                window.scrollTo(0, 0);
              }}
            >
              <div className="journal-card-img-wrap">
                <img
                  src={article.image}
                  alt={article.title}
                  className="journal-card-img"
                  loading="lazy"
                  decoding="async"
                />
                <span className="journal-category-tag">{article.category}</span>
              </div>
              <div className="journal-card-body">
                <div className="journal-meta">
                  <span>{article.updatedDate}</span>
                  <span>•</span>
                  <span>{article.readTime}</span>
                </div>
                <h2 className="journal-card-title">{article.title}</h2>
                <p className="journal-card-excerpt">{article.excerpt}</p>
                <a
                  href={`/journal/${article.slug}`}
                  className="journal-read-more"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigate(`/journal/${article.slug}`);
                    window.scrollTo(0, 0);
                  }}
                >
                  Read Full Guide →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Sri Lanka Occasion & Fabric Reference Table */}
      <section style={{ marginTop: '5rem' }}>
        <h2 className="section-title">SRI LANKAN DRESSING MATRIX</h2>
        <p style={{ textAlign: 'center', color: '#666', marginBottom: '2rem' }}>
          Quick reference matching local Sri Lankan occasions with ideal fabrics, collar cuts, and fits.
        </p>
        <div className="size-table-wrap">
          <table className="size-table">
            <thead>
              <tr>
                <th>Occasion</th>
                <th>Shirt Style</th>
                <th>Ideal Fabric</th>
                <th>Recommended Fit</th>
                <th>Pairing Tip</th>
              </tr>
            </thead>
            <tbody>
              {FABRIC_OCCASION_GUIDE.map(row => (
                <tr key={row.occasion}>
                  <td><strong>{row.occasion}</strong></td>
                  <td>{row.recommendedStyle}</td>
                  <td>{row.recommendedFabric}</td>
                  <td>{row.recommendedFit}</td>
                  <td>{row.pairingTip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="seo-brand-intro" style={{ marginTop: '5rem' }}>
        <h2>ABOUT THE HERALDS EDITORIAL &amp; TAILORING DESK</h2>
        <p>
          Every guide in The Heralds Journal is written from hands-on garment cutting, fabric testing, and customer sizing feedback at our Kekanadura, Matara atelier. We publish practical advice tailored specifically to Sri Lanka&apos;s tropical heat, local occasions, and online shopping standards.
        </p>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn-primary" onClick={() => { navigate('/products'); window.scrollTo(0, 0); }}>Browse Collection</button>
          <button className="btn-secondary" onClick={() => { navigate('/size-guide'); window.scrollTo(0, 0); }}>Open Size Calculator</button>
        </div>
      </section>
    </main>
  );
}

export function JournalArticle() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const article = JOURNAL_ARTICLES.find(a => a.slug === slug);

  if (!article) {
    return (
      <main className="container" style={{ paddingTop: '180px', paddingBottom: '5rem', textAlign: 'center' }}>
        <SEO
          title="Article Not Found | Heralds Journal"
          description="The requested fashion guide could not be found."
          canonical={`/journal/${slug}`}
          noindex={true}
        />
        <h1>Article Not Found</h1>
        <p style={{ margin: '1.5rem 0', color: '#666' }}>Explore all men&apos;s fashion and textile guides in our journal.</p>
        <button className="btn-primary" onClick={() => navigate('/journal')}>Back to Journal</button>
      </main>
    );
  }

  const relatedArticles = JOURNAL_ARTICLES.filter(a => a.slug !== article.slug).slice(0, 3);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: article.excerpt,
        image: article.image,
        datePublished: article.publishedDate,
        dateModified: article.updatedDate,
        author: {
          '@type': 'Organization',
          name: article.author
        },
        publisher: {
          '@type': 'Organization',
          name: 'Heralds Sri Lanka',
          logo: {
            '@type': 'ImageObject',
            url: 'https://heralds-fe.vercel.app/favicon.png'
          }
        },
        mainEntityOfPage: `https://heralds-fe.vercel.app/journal/${article.slug}`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://heralds-fe.vercel.app/' },
          { '@type': 'ListItem', position: 2, name: 'Journal', item: 'https://heralds-fe.vercel.app/journal' },
          { '@type': 'ListItem', position: 3, name: article.shortTitle, item: `https://heralds-fe.vercel.app/journal/${article.slug}` }
        ]
      }
    ]
  };

  return (
    <main className="container fade-in" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title={`${article.shortTitle} | Heralds Sri Lanka`}
        description={article.excerpt}
        canonical={`/journal/${article.slug}`}
        ogImage={article.image}
        ogType="article"
        keywords={article.keywords}
        schema={schema}
      />

      <article className="article-container">
        <nav className="breadcrumb-nav" aria-label="Breadcrumb">
          <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
          <span>/</span>
          <a href="/journal" onClick={(e) => { e.preventDefault(); navigate('/journal'); }}>Journal</a>
          <span>/</span>
          <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{article.shortTitle}</span>
        </nav>

        <header className="article-header">
          <span className="article-badge">{article.category}</span>
          <h1 className="article-title">{article.title}</h1>
          <div className="article-meta-bar">
            <span>By <strong>{article.author}</strong></span>
            <span>•</span>
            <span>Updated {article.updatedDate}</span>
            <span>•</span>
            <span>{article.readTime}</span>
          </div>
        </header>

        <div className="article-hero-img-wrap">
          <img src={article.image} alt={article.title} className="article-hero-img" />
        </div>

        <div className="article-takeaways">
          <h2>Key Takeaways</h2>
          <ul>
            {article.keyTakeaways.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>

        <div className="article-body">
          {article.sections.map((sec, idx) => (
            <section key={idx} className="article-section">
              <h2>{sec.heading}</h2>
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="article-cta-box">
          <h3>Ready to Find Your Fit?</h3>
          <p>
            Explore our ready-to-wear Sri Lankan printed &amp; tailored shirts or verify your chest measurement in seconds with the Heralds Size Calculator.
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1.2rem' }}>
            <button className="btn-primary" onClick={() => { navigate('/products'); window.scrollTo(0, 0); }}>Shop Collection</button>
            <button className="btn-secondary" onClick={() => { navigate('/size-guide'); window.scrollTo(0, 0); }}>Size &amp; Fit Calculator</button>
          </div>
        </div>
      </article>

      <section style={{ marginTop: '5rem' }}>
        <h2 className="section-title">MORE STYLE GUIDES</h2>
        <div className="journal-grid">
          {relatedArticles.map(rel => (
            <article
              key={rel.slug}
              className="journal-card"
              onClick={() => {
                navigate(`/journal/${rel.slug}`);
                window.scrollTo(0, 0);
              }}
            >
              <div className="journal-card-img-wrap">
                <img src={rel.image} alt={rel.title} className="journal-card-img" loading="lazy" />
                <span className="journal-category-tag">{rel.category}</span>
              </div>
              <div className="journal-card-body">
                <div className="journal-meta">
                  <span>{rel.readTime}</span>
                </div>
                <h3 className="journal-card-title">{rel.shortTitle}</h3>
                <p className="journal-card-excerpt">{rel.excerpt}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
