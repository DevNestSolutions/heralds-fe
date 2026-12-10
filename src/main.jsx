import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Admin from './Admin.jsx'

const initialData = typeof window !== 'undefined' && window.__HERALDS_INITIAL_DATA__
  ? window.__HERALDS_INITIAL_DATA__
  : { products: [], categories: [] };

const root = createRoot(document.getElementById('root'));

root.render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route
          path="/*"
          element={
            <App
              initialProducts={initialData.products || []}
              initialCategories={initialData.categories || []}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
