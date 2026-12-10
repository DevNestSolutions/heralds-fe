import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';
import { SEOContext } from './components/SEO.jsx';

export function render(url, initialData = { products: [], categories: [] }) {
  const seo = {};
  const html = renderToString(
    <SEOContext.Provider value={seo}>
      <StaticRouter location={url}>
        <App
          initialProducts={initialData.products || []}
          initialCategories={initialData.categories || []}
        />
      </StaticRouter>
    </SEOContext.Provider>
  );
  return { html, seo };
}
