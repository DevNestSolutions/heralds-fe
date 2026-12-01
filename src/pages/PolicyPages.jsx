import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO.jsx';

export function ShippingReturnsPage() {
  const navigate = useNavigate();

  return (
    <main className="container fade-in policy-page" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title="Islandwide Delivery, Shipping & Returns Policy | Heralds Sri Lanka"
        description="Read Heralds Sri Lanka shipping timelines, Cash on Delivery (COD) policy, courier rates, and 7-day size exchange guidelines across all 25 districts."
        canonical="/shipping-returns"
        keywords="Heralds Shipping Sri Lanka, Cash on Delivery Clothing Sri Lanka, Return Policy Heralds, Islandwide Delivery Sri Lanka"
      />

      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
        <span>/</span>
        <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Shipping &amp; Returns</span>
      </nav>

      <h1 className="section-title">SHIPPING &amp; RETURNS POLICY</h1>

      <div className="policy-content">
        <section>
          <h2>1. Islandwide Delivery Across Sri Lanka</h2>
          <p>
            Heralds dispatches orders directly from our Matara atelier using trusted domestic courier partners to cover all 25 districts across Sri Lanka—including Colombo, Gampaha, Kalutara, Kandy, Galle, Matara, Kurunegala, Ratnapura, Anuradhapura, Batticaloa, and Jaffna.
          </p>
          <ul>
            <li><strong>Colombo &amp; Western Province:</strong> 1–2 business days after order confirmation.</li>
            <li><strong>Southern, Central &amp; Other Provinces:</strong> 2–4 business days depending on local courier schedules.</li>
            <li><strong>Custom Studio Orders:</strong> Tailored to your selected fit, collar, and fabric color in 4–6 business days prior to dispatch.</li>
          </ul>
        </section>

        <section>
          <h2>2. Payment Methods (LKR)</h2>
          <p>
            All product prices are listed in Sri Lankan Rupees (LKR). Customers may pay through either of the following verified methods:
          </p>
          <ul>
            <li><strong>Cash on Delivery (COD):</strong> Pay in cash directly to the courier upon receiving your parcel anywhere in Sri Lanka.</li>
            <li><strong>Direct Bank Transfer:</strong> Pay via local Sri Lankan online bank transfer prior to dispatch; bank details are confirmed directly through our official WhatsApp line (+94 70 570 0616).</li>
          </ul>
        </section>

        <section>
          <h2>3. 7-Day Size Exchange &amp; Return Policy</h2>
          <p>
            We want every Heralds shirt to fit comfortably. If your garment does not fit as expected or arrives with a manufacturing defect, you may request an exchange within <strong>7 days of delivery</strong> under these guidelines:
          </p>
          <ul>
            <li>The garment must be unworn, unwashed, free from stains or fragrance, and returned with original tags intact.</li>
            <li>Size exchanges are fulfilled promptly subject to stock availability. If your desired size is sold out, you may exchange for another design of equal value or store credit.</li>
            <li>Defective or incorrect items shipped in error will be replaced at zero extra courier cost to you.</li>
            <li>Custom-tailored studio orders made to custom specifications can only be altered or replaced if there is a tailoring defect or specification mismatch.</li>
          </ul>
        </section>

        <section>
          <h2>4. How to Request an Exchange</h2>
          <p>
            Message our customer support desk on WhatsApp at <strong>+94 70 570 0616</strong> or email <strong>heraldsclothing@gmail.com</strong> with your order name, delivery phone number, and a brief photo of the item with tags attached. Our team responds daily between 9:00 AM and 8:00 PM SLST.
          </p>
        </section>
      </div>
    </main>
  );
}

export function PrivacyPolicyPage() {
  const navigate = useNavigate();

  return (
    <main className="container fade-in policy-page" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title="Privacy Policy | Heralds Sri Lanka"
        description="Privacy Policy for Heralds Clothing Sri Lanka, covering order inquiries, Google Analytics, Google AdSense advertising cookies, and customer data rights."
        canonical="/privacy-policy"
        keywords="Heralds Privacy Policy, Data Protection Sri Lanka, Cookie Policy Heralds"
      />

      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
        <span>/</span>
        <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy Policy</span>
      </nav>

      <h1 className="section-title">PRIVACY POLICY</h1>

      <div className="policy-content">
        <p className="policy-updated">Last Updated: December 1, 2026</p>

        <section>
          <h2>1. Who We Are</h2>
          <p>
            Heralds Clothing (&ldquo;Heralds&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the website <strong>https://heralds-fe.vercel.app/</strong> from our atelier at No 21, Ritrit Park, Weherahena Road, Kekanadura, Matara, Sri Lanka. We respect your privacy and are committed to safeguarding personal information shared with us when browsing our collections, reading our fashion guides, or placing clothing orders.
          </p>
        </section>

        <section>
          <h2>2. Information We Collect</h2>
          <ul>
            <li><strong>Order &amp; Inquiry Details:</strong> When you submit a Custom Studio specification, contact form message, or place an order via WhatsApp (+94 70 570 0616), we collect your name, email address, phone number, delivery address, and garment preferences strictly to fulfill your request and coordinate islandwide delivery.</li>
            <li><strong>Usage &amp; Analytics Data:</strong> We use Google Analytics 4 (Measurement ID: G-T17CFGBEFC) to understand general site traffic, popular product views, and navigation patterns so we can improve site performance and product curation.</li>
          </ul>
        </section>

        <section>
          <h2>3. Google AdSense &amp; Third-Party Cookies</h2>
          <p>
            This website displays advertising served by <strong>Google AdSense</strong>. Please note how Google and third-party vendors use cookies:
          </p>
          <ul>
            <li>Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to this website or other websites on the internet.</li>
            <li>Google&apos;s use of advertising cookies enables it and its partners to serve ads to visitors based on their visit to Heralds and/or other sites on the internet.</li>
            <li>Users may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or by visiting <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">www.aboutads.info</a>.</li>
            <li>For more information on how Google manages data in its ad products, review <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses information from sites or apps that use our services</a>.</li>
          </ul>
        </section>

        <section>
          <h2>4. How We Use &amp; Protect Your Information</h2>
          <p>
            We do not sell, rent, or trade customer phone numbers, emails, or delivery addresses to third-party marketers. Delivery information is shared only with authorized Sri Lankan courier services strictly for parcel dispatch.
          </p>
        </section>

        <section>
          <h2>5. Contact Regarding Privacy</h2>
          <p>
            If you would like to update, verify, or request deletion of inquiry or order details you previously submitted to Heralds, please email <strong>heraldsclothing@gmail.com</strong> or message <strong>+94 70 570 0616</strong>.
          </p>
        </section>
      </div>
    </main>
  );
}

export function TermsPage() {
  const navigate = useNavigate();

  return (
    <main className="container fade-in policy-page" style={{ paddingTop: '150px', paddingBottom: '5rem' }}>
      <SEO
        title="Terms & Conditions | Heralds Sri Lanka"
        description="Terms and conditions governing website usage, LKR pricing, custom apparel specifications, and orders placed with Heralds Sri Lanka."
        canonical="/terms"
        keywords="Heralds Terms and Conditions, Online Shopping Terms Sri Lanka"
      />

      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
        <span>/</span>
        <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms &amp; Conditions</span>
      </nav>

      <h1 className="section-title">TERMS &amp; CONDITIONS</h1>

      <div className="policy-content">
        <p className="policy-updated">Last Updated: December 1, 2026</p>

        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing and browsing <strong>https://heralds-fe.vercel.app/</strong> or placing an apparel order with Heralds Clothing Sri Lanka, you agree to comply with these Terms &amp; Conditions and our published Shipping &amp; Returns and Privacy Policies.
          </p>
        </section>

        <section>
          <h2>2. Product Descriptions, Colors &amp; Pricing</h2>
          <ul>
            <li>All prices displayed on the website are quoted in Sri Lankan Rupees (LKR).</li>
            <li>We make every effort to photograph garments accurately; however, slight color variations may occur depending on screen calibration and ambient lighting.</li>
            <li>Stock availability and custom fabric availability are confirmed prior to dispatch.</li>
          </ul>
        </section>

        <section>
          <h2>3. Custom Studio Previews &amp; Tailored Orders</h2>
          <p>
            AI-generated shirt previews in our Custom Fashion Studio serve as visual design mockups to help visualize collar, sleeve, fit, pocket, and color selections. Final tailored garments are crafted by our Sri Lankan tailoring team using physical fabrics matching your selected configuration as closely as possible.
          </p>
        </section>

        <section>
          <h2>4. Intellectual Property</h2>
          <p>
            All Heralds branding, editorial style guides, size tools, product photography, and original artwork featured on this website remain the intellectual property of Heralds Clothing Sri Lanka and may not be reproduced commercially without written permission.
          </p>
        </section>

        <section>
          <h2>5. Governing Law &amp; Contact</h2>
          <p>
            These terms are governed by the applicable laws of Sri Lanka. For any questions regarding orders, deliveries, or these terms, contact us at <strong>heraldsclothing@gmail.com</strong> or <strong>+94 70 570 0616</strong>.
          </p>
        </section>
      </div>
    </main>
  );
}
