import { useState, useRef } from 'react';
import SEO from '../components/SEO.jsx';
import {
  GARMENT_TYPES,
  SHIRT_STYLES,
  TSHIRT_STYLES,
  SLEEVE_TYPES,
  SHIRT_COLLARS,
  TSHIRT_COLLARS,
  FIT_TYPES,
  POCKET_TYPES,
  BUTTON_STYLES,
  HEM_STYLES,
  FABRIC_TYPES,
  PATTERN_TYPES,
  PRINT_PLACEMENTS,
  PRINT_POSITIONS,
  PRINT_SIZES,
  LUXURY_SWATCHES,
  DEFAULT_CUSTOM_CONFIG,
  DEFAULT_PRINT_CONFIG,
  POSITION_PRESETS,
  SIZE_SCALE_PRESETS,
  validateLogoFile,
  composePreviewPng
} from '../utils/customStudioOptions.js';
import { trackCustomOrderSubmit, trackContactClick } from '../utils/analytics.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://heralds-be.vercel.app';

function ColorField({ title, colorValue, onChange, onMatchMain, showMatchButton = true }) {
  return (
    <div className="studio-color-card">
      <div className="studio-color-header">
        <span className="studio-color-title">{title}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {showMatchButton && (
            <button type="button" className="studio-mini-btn" onClick={onMatchMain}>
              Match Main
            </button>
          )}
          <span className="studio-hex-badge">
            {colorValue.label} ({colorValue.hex})
          </span>
        </div>
      </div>

      <div className="studio-swatches-row">
        {LUXURY_SWATCHES.map(sw => {
          const isSelected = colorValue.hex.toUpperCase() === sw.hex.toUpperCase();
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.label}
              aria-label={`${title}: ${sw.label}`}
              className={`studio-swatch-btn ${isSelected ? 'selected' : ''}`}
              style={{ backgroundColor: sw.hex }}
              onClick={() => onChange({ label: sw.label, hex: sw.hex })}
            />
          );
        })}

        <label className="studio-custom-color-picker" title="Choose any custom colour">
          <input
            type="color"
            value={colorValue.hex}
            aria-label={`${title} custom colour picker`}
            onChange={(e) => {
              const hex = e.target.value.toUpperCase();
              onChange({ label: `Custom ${hex}`, hex });
            }}
          />
          <span>+ Custom</span>
        </label>
      </div>
    </div>
  );
}

export default function CustomStudioPage() {
  const controlsRef = useRef(null);
  const fileInputRef = useRef(null);
  const previewContainerRef = useRef(null);

  const [config, setConfig] = useState(DEFAULT_CUSTOM_CONFIG);
  const [printConfig, setPrintConfig] = useState(DEFAULT_PRINT_CONFIG);
  const [includeBackView, setIncludeBackView] = useState(false);

  // Logo Upload State (never mutated; kept untouched for accurate placement overlay)
  const [logoFileInfo, setLogoFileInfo] = useState(null); // { name, sizeKb, dataUrl }
  const [logoError, setLogoError] = useState('');

  // Overlay Positioning State
  const [showLogoOverlay, setShowLogoOverlay] = useState(true);
  const [overlayPos, setOverlayPos] = useState(POSITION_PRESETS['Left Chest']);
  const [overlayScale, setOverlayScale] = useState(SIZE_SCALE_PRESETS['Small']);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [genError, setGenError] = useState('');
  const [generatedResult, setGeneratedResult] = useState(null); // { frontImage, backImage, backGenerationError, viewMode, promptFront }
  const [activeView, setActiveView] = useState('front'); // 'front' | 'back'

  // Order Modal State
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderDetails, setOrderDetails] = useState({ name: '', email: '', phone: '', address: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const isShirt = config.garmentType === 'Shirt';
  const styleOptions = isShirt ? SHIRT_STYLES : TSHIRT_STYLES;
  const collarOptions = isShirt ? SHIRT_COLLARS : TSHIRT_COLLARS;

  const handleGarmentChange = (nextType) => {
    const nextIsShirt = nextType === 'Shirt';
    setConfig(prev => ({
      ...prev,
      garmentType: nextType,
      shirtStyle: nextIsShirt ? 'Casual' : 'Classic Crew',
      collarType: nextIsShirt ? 'Classic' : 'Crew Neck',
      pocket: nextIsShirt ? 'Single Pocket' : 'No Pocket'
    }));
  };

  const updateColor = (zone, colorObj) => {
    setConfig(prev => ({
      ...prev,
      colors: {
        ...prev.colors,
        [zone]: colorObj
      }
    }));
  };

  const handleLogoFileChange = (file) => {
    setLogoError('');
    if (!file) return;
    const check = validateLogoFile(file);
    if (!check.valid) {
      setLogoError(check.error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLogoFileInfo({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result
      });
      setShowLogoOverlay(true);
    };
    reader.onerror = () => setLogoError('Could not read the uploaded image file.');
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoFileInfo(null);
    setLogoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const togglePlacement = (placement) => {
    setPrintConfig(prev => {
      let next;
      if (placement === 'Both Front and Back') {
        next = prev.placements.includes('Both Front and Back')
          ? ['Front']
          : ['Both Front and Back'];
      } else {
        const filtered = prev.placements.filter(p => p !== 'Both Front and Back');
        if (filtered.includes(placement)) {
          next = filtered.filter(p => p !== placement);
        } else {
          next = [...filtered, placement];
        }
        if (next.includes('Front') && next.includes('Back')) {
          next = ['Both Front and Back'];
        }
      }
      if (next.length === 0) next = ['Front'];

      const wantsBack = next.includes('Back') || next.includes('Both Front and Back');
      if (wantsBack) setIncludeBackView(true);

      return { ...prev, placements: next };
    });
  };

  const handlePositionChange = (pos) => {
    setPrintConfig(prev => ({ ...prev, position: pos }));
    if (POSITION_PRESETS[pos]) {
      setOverlayPos(POSITION_PRESETS[pos]);
    }
    if (pos.toLowerCase().includes('back')) {
      setActiveView('back');
    } else if (pos.toLowerCase().includes('front') || pos.toLowerCase().includes('chest')) {
      setActiveView('front');
    }
  };

  const handleSizeChange = (size) => {
    setPrintConfig(prev => ({ ...prev, size }));
    if (SIZE_SCALE_PRESETS[size]) {
      setOverlayScale(SIZE_SCALE_PRESETS[size]);
    }
  };

  const validateBeforeGenerate = () => {
    if (config.fabric === 'Other' && !config.customFabricNote.trim()) {
      return 'Please specify your custom fabric type when "Other" is selected.';
    }
    if (logoFileInfo && printConfig.size === 'Custom Dimensions') {
      const w = Number(printConfig.widthCm);
      const h = Number(printConfig.heightCm);
      if (!Number.isFinite(w) || w < 1 || w > 80 || !Number.isFinite(h) || h < 1 || h > 80) {
        return 'Custom print dimensions must be between 1 and 80 cm for both width and height.';
      }
    }
    return null;
  };

  const handleGeneratePreview = async () => {
    if (isGenerating) return;
    setGenError('');

    const validationErr = validateBeforeGenerate();
    if (validationErr) {
      setGenError(validationErr);
      return;
    }

    setIsGenerating(true);
    setGenerationStep('Validating specifications & preparing studio prompt...');

    try {
      const payload = {
        options: config,
        printConfig: {
          hasLogo: Boolean(logoFileInfo),
          placements: printConfig.placements,
          position: printConfig.position,
          size: printConfig.size,
          widthCm: printConfig.size === 'Custom Dimensions' ? Number(printConfig.widthCm) : null,
          heightCm: printConfig.size === 'Custom Dimensions' ? Number(printConfig.heightCm) : null,
          instructions: printConfig.instructions
        },
        includeBackView
      };

      setGenerationStep('Generating studio garment photograph with Cloudflare FLUX AI...');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      const res = await fetch(`${API_BASE_URL}/api/generate-shirt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `Backend at ${API_BASE_URL} returned "${contentType || 'non-JSON'}" instead of JSON. Please ensure your local or deployed backend is updated.`
        );
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success || !data.frontImage) {
        throw new Error(data?.message || `Generation failed (HTTP ${res.status}).`);
      }

      setGeneratedResult(data);
      const wantsBackOnly =
        logoFileInfo &&
        printConfig.placements.length === 1 &&
        printConfig.placements[0] === 'Back' &&
        data.backImage;
      setActiveView(wantsBackOnly ? 'back' : 'front');
    } catch (err) {
      const msg = err.name === 'AbortError'
        ? 'The AI generation request timed out. Please retry.'
        : (err.message || 'Unable to generate AI preview right now.');
      setGenError(msg);
    } finally {
      setIsGenerating(false);
      setGenerationStep('');
    }
  };

  const handleDownloadPreview = async (includeLogoInExport) => {
    if (!generatedResult) return;
    const baseImg = activeView === 'back' && generatedResult.backImage
      ? generatedResult.backImage
      : generatedResult.frontImage;

    try {
      const dataUrl = await composePreviewPng({
        baseImageUrl: baseImg,
        logoDataUrl: logoFileInfo?.dataUrl,
        showLogo: includeLogoInExport && Boolean(logoFileInfo),
        overlayPos,
        overlayScalePct: overlayScale
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `heralds-custom-${config.garmentType.toLowerCase()}-${activeView}${includeLogoInExport && logoFileInfo ? '-with-logo' : ''}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setGenError(err.message || 'Failed to export preview image.');
    }
  };

  const handleCanvasPointerMove = (e) => {
    if (!isDraggingLogo || !previewContainerRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = Math.min(88, Math.max(12, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(88, Math.max(12, ((clientY - rect.top) / rect.height) * 100));
    setOverlayPos({ x: Math.round(x), y: Math.round(y) });
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        orderDetails,
        configuration: {
          ...config,
          printConfig: logoFileInfo
            ? { ...printConfig, logoFileName: logoFileInfo.name, overlayPos, overlayScale }
            : null
        },
        prompt: generatedResult?.promptFront || `${config.colors.main.label} ${config.garmentType}`,
        imageUrl: null
      };

      const res = await fetch(`${API_BASE_URL}/api/custom-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (result.success) {
        trackCustomOrderSubmit(orderDetails, config);
        setSubmitSuccess(true);
      } else {
        alert(result.message || 'Order processing failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to the server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeGeneratedImage = generatedResult
    ? (activeView === 'back' && generatedResult.backImage ? generatedResult.backImage : generatedResult.frontImage)
    : null;

  const shouldShowLogoOnActiveView = Boolean(
    logoFileInfo &&
    showLogoOverlay &&
    (
      printConfig.placements.includes('Both Front and Back') ||
      (activeView === 'front' && printConfig.placements.includes('Front')) ||
      (activeView === 'back' && printConfig.placements.includes('Back'))
    )
  );

  return (
    <main className="container fade-in" style={{ paddingTop: '140px', paddingBottom: '5rem' }}>
      <SEO
        title="AI Custom Shirt Studio | Bespoke Men's Shirts Sri Lanka | Heralds"
        description="Design custom men's shirts in Sri Lanka with Heralds AI Fashion Studio. Customize style, collar, fit, fabric, pattern, bespoke colours, and upload your logo with instant AI preview."
        canonical="/customizable"
        keywords="Custom Shirts Sri Lanka, Tailored Shirts Sri Lanka, Bespoke Men's Fashion Sri Lanka, AI Shirt Designer Sri Lanka, Printed Shirts Sri Lanka"
      />

      <div className="page-header" style={{ marginBottom: '3rem' }}>
        <h1 className="section-title">HERALDS AI CUSTOM STUDIO</h1>
        <p style={{ textAlign: 'center', color: '#555', maxWidth: '760px', margin: '-1rem auto 0', fontSize: '1.06rem', lineHeight: '1.7' }}>
          Design a bespoke <strong>men&apos;s shirt</strong> tailored to your exact silhouette, collar, fabric weave, colour palette, and logo placement—powered by Cloudflare FLUX AI and handcrafted in Sri Lanka.
        </p>
      </div>

      <div className="studio-workspace">
        {/* LEFT COLUMN: STICKY PREVIEW & GENERATED RESULTS */}
        <aside className="studio-preview-column">
          <div className="studio-preview-card">
            <div className="studio-preview-toolbar">
              <span className="studio-preview-eyebrow">
                {generatedResult ? 'AI GENERATED DESIGN' : 'STUDIO CANVAS PREVIEW'}
              </span>
              {generatedResult && (
                <div className="studio-view-tabs">
                  <button
                    type="button"
                    className={`studio-tab-btn ${activeView === 'front' ? 'active' : ''}`}
                    onClick={() => setActiveView('front')}
                  >
                    Front View
                  </button>
                  {generatedResult.backImage ? (
                    <button
                      type="button"
                      className={`studio-tab-btn ${activeView === 'back' ? 'active' : ''}`}
                      onClick={() => setActiveView('back')}
                    >
                      Back View
                    </button>
                  ) : (
                    <span className="studio-single-view-badge" title="Enable Back placement or 'Include Back View' to generate a separate rear view">
                      Front View Only
                    </span>
                  )}
                </div>
              )}
            </div>

            <div
              ref={previewContainerRef}
              className="studio-canvas-box"
              onMouseMove={handleCanvasPointerMove}
              onMouseUp={() => setIsDraggingLogo(false)}
              onMouseLeave={() => setIsDraggingLogo(false)}
              onTouchMove={handleCanvasPointerMove}
              onTouchEnd={() => setIsDraggingLogo(false)}
            >
              {isGenerating ? (
                <div className="loading-state" style={{ padding: '2rem', textAlign: 'center' }}>
                  <div className="spinner"></div>
                  <p style={{ fontWeight: '700', marginTop: '18px', letterSpacing: '1.5px' }}>CRAFTING YOUR DESIGN</p>
                  <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '6px' }}>{generationStep}</p>
                </div>
              ) : activeGeneratedImage ? (
                <>
                  <img
                    src={activeGeneratedImage}
                    alt={`Heralds AI Custom ${config.garmentType} - ${activeView} view`}
                    className="studio-generated-img"
                  />
                  {shouldShowLogoOnActiveView && (
                    <img
                      src={logoFileInfo.dataUrl}
                      alt="Uploaded Logo Placement Preview"
                      className="studio-logo-overlay"
                      style={{
                        left: `${overlayPos.x}%`,
                        top: `${overlayPos.y}%`,
                        width: `${overlayScale}%`,
                        cursor: isDraggingLogo ? 'grabbing' : 'grab'
                      }}
                      onMouseDown={(e) => { e.preventDefault(); setIsDraggingLogo(true); }}
                      onTouchStart={() => setIsDraggingLogo(true)}
                      draggable={false}
                    />
                  )}
                </>
              ) : (
                <div className="studio-empty-preview">
                  <div className="studio-empty-swatch" style={{ backgroundColor: config.colors.main.hex }} />
                  <h3>{config.shirtStyle} {config.garmentType}</h3>
                  <p>
                    {config.fabric} • {config.fitType} • {config.collarType} • {config.sleeveType}
                  </p>
                  <p style={{ fontSize: '0.88rem', color: '#777', marginTop: '0.8rem' }}>
                    Configure your tailoring specs on the right and click <strong>Generate AI Preview</strong> to render your custom product photograph.
                  </p>
                  {logoFileInfo && (
                    <div className="studio-logo-ready-chip">
                      Logo Ready: {logoFileInfo.name} ({printConfig.position})
                    </div>
                  )}
                </div>
              )}
            </div>

            {generatedResult?.backGenerationError && (
              <div className="studio-warning-note">
                Note: Front view generated successfully, but back view failed: {generatedResult.backGenerationError}
              </div>
            )}

            {/* Logo Overlay Interactive Controls (Shown when generated image + uploaded logo exist) */}
            {generatedResult && logoFileInfo && (
              <div className="studio-overlay-controls">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <strong>Logo Placement Preview</strong>
                  <button
                    type="button"
                    className="studio-mini-btn"
                    onClick={() => setShowLogoOverlay(v => !v)}
                  >
                    {showLogoOverlay ? 'Hide Logo Overlay (View Clean Shirt)' : 'Show Logo Overlay'}
                  </button>
                </div>
                {shouldShowLogoOnActiveView && (
                  <div className="studio-slider-grid">
                    <label>
                      <span>Horizontal ({overlayPos.x}%)</span>
                      <input type="range" min="15" max="85" value={overlayPos.x} onChange={(e) => setOverlayPos(p => ({ ...p, x: Number(e.target.value) }))} />
                    </label>
                    <label>
                      <span>Vertical ({overlayPos.y}%)</span>
                      <input type="range" min="15" max="85" value={overlayPos.y} onChange={(e) => setOverlayPos(p => ({ ...p, y: Number(e.target.value) }))} />
                    </label>
                    <label>
                      <span>Scale ({overlayScale}%)</span>
                      <input type="range" min="6" max="55" value={overlayScale} onChange={(e) => setOverlayScale(Number(e.target.value))} />
                    </label>
                  </div>
                )}
                <p className="studio-disclaimer">
                  Interactive overlay preview for alignment reference only (drag logo on the garment or adjust sliders). Your original uploaded file is preserved unchanged for final production proofing.
                </p>
              </div>
            )}

            {/* Error Banner with Retry */}
            {genError && (
              <div className="studio-error-box" role="alert">
                <div>
                  <strong>Generation Error</strong>
                  <p>{genError}</p>
                </div>
                <button type="button" className="btn-secondary" onClick={handleGeneratePreview} disabled={isGenerating}>
                  Retry
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="studio-preview-actions">
              {!generatedResult ? (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleGeneratePreview}
                  disabled={isGenerating}
                >
                  {isGenerating ? 'GENERATING AI PREVIEW...' : 'GENERATE AI PREVIEW'}
                </button>
              ) : (
                <>
                  <div className="studio-action-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleGeneratePreview}
                      disabled={isGenerating}
                    >
                      {isGenerating ? 'REGENERATING...' : 'Regenerate Design'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => controlsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      Edit Customization
                    </button>
                  </div>
                  <div className="studio-action-row">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleDownloadPreview(true)}
                    >
                      Download Preview
                    </button>
                    {logoFileInfo && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleDownloadPreview(false)}
                      >
                        Download Clean Shirt
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-whatsapp"
                      style={{ padding: '14px 20px', textAlign: 'center', border: 'none', cursor: 'pointer' }}
                      onClick={() => {
                        setSubmitSuccess(false);
                        setShowOrderForm(true);
                      }}
                    >
                      Place Custom Order
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Selected Customization Summary */}
            <div className="studio-summary-box">
              <h3>Selected Customization Summary</h3>
              <dl className="studio-summary-grid">
                <div><dt>Garment</dt><dd>{config.garmentType} ({config.shirtStyle})</dd></div>
                <div><dt>Sleeve &amp; Fit</dt><dd>{config.sleeveType} • {config.fitType}</dd></div>
                <div><dt>{isShirt ? 'Collar' : 'Neckline'}</dt><dd>{config.collarType}</dd></div>
                <div><dt>Fabric &amp; Pattern</dt><dd>{config.fabric === 'Other' && config.customFabricNote ? config.customFabricNote : config.fabric} • {config.pattern}</dd></div>
                <div><dt>Pocket</dt><dd>{config.pocket}</dd></div>
                {isShirt && <div><dt>Buttons &amp; Hem</dt><dd>{config.buttons} • {config.hemStyle} Hem</dd></div>}
                <div><dt>Main Colour</dt><dd>{config.colors.main.label}</dd></div>
                {logoFileInfo && (
                  <div>
                    <dt>Custom Print</dt>
                    <dd>
                      {printConfig.placements.join(', ')} • {printConfig.position} ({printConfig.size}
                      {printConfig.size === 'Custom Dimensions' ? `: ${printConfig.widthCm}×${printConfig.heightCm} cm` : ''})
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: MULTI-SECTION CUSTOMIZER CONTROLS */}
        <div ref={controlsRef} className="studio-controls-column">
          {/* 1. GARMENT TYPE SELECTOR */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <span className="studio-step-num">01</span>
              <div>
                <h2>Garment Type</h2>
                <p>Select your base silhouette. Tailored shirts are our signature craft.</p>
              </div>
            </div>
            <div className="studio-garment-grid">
              {GARMENT_TYPES.map(g => (
                <button
                  key={g.id}
                  type="button"
                  className={`studio-choice-card ${config.garmentType === g.id ? 'active' : ''}`}
                  onClick={() => handleGarmentChange(g.id)}
                >
                  <strong>{g.label}</strong>
                  <span>{g.subtitle}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. SHIRT / GARMENT CUSTOMIZATION OPTIONS */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <span className="studio-step-num">02</span>
              <div>
                <h2>{isShirt ? 'Shirt Tailoring & Fabric Details' : 'T-Shirt Cut & Fabric Details'}</h2>
                <p>Customize structure, collar, weave, and pattern.</p>
              </div>
            </div>

            <div className="studio-fields-grid">
              <div className="control-group">
                <label htmlFor="style-select">{isShirt ? 'SHIRT STYLE' : 'T-SHIRT STYLE'}</label>
                <select id="style-select" className="control-select" value={config.shirtStyle} onChange={(e) => setConfig({ ...config, shirtStyle: e.target.value })}>
                  {styleOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="sleeve-select">SLEEVE</label>
                <select id="sleeve-select" className="control-select" value={config.sleeveType} onChange={(e) => setConfig({ ...config, sleeveType: e.target.value })}>
                  {SLEEVE_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="collar-select">{isShirt ? 'COLLAR' : 'NECKLINE'}</label>
                <select id="collar-select" className="control-select" value={config.collarType} onChange={(e) => setConfig({ ...config, collarType: e.target.value })}>
                  {collarOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="fit-select">FIT</label>
                <select id="fit-select" className="control-select" value={config.fitType} onChange={(e) => setConfig({ ...config, fitType: e.target.value })}>
                  {FIT_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="pocket-select">POCKET</label>
                <select id="pocket-select" className="control-select" value={config.pocket} onChange={(e) => setConfig({ ...config, pocket: e.target.value })}>
                  {POCKET_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              {isShirt && (
                <>
                  <div className="control-group">
                    <label htmlFor="buttons-select">BUTTONS</label>
                    <select id="buttons-select" className="control-select" value={config.buttons} onChange={(e) => setConfig({ ...config, buttons: e.target.value })}>
                      {BUTTON_STYLES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>

                  <div className="control-group">
                    <label htmlFor="hem-select">HEM STYLE</label>
                    <select id="hem-select" className="control-select" value={config.hemStyle} onChange={(e) => setConfig({ ...config, hemStyle: e.target.value })}>
                      {HEM_STYLES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                </>
              )}

              <div className="control-group">
                <label htmlFor="fabric-select">FABRIC</label>
                <select id="fabric-select" className="control-select" value={config.fabric} onChange={(e) => setConfig({ ...config, fabric: e.target.value })}>
                  {FABRIC_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="pattern-select">PATTERN</label>
                <select id="pattern-select" className="control-select" value={config.pattern} onChange={(e) => setConfig({ ...config, pattern: e.target.value })}>
                  {PATTERN_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>

            {config.fabric === 'Other' && (
              <div className="control-group" style={{ marginTop: '0.5rem' }}>
                <label htmlFor="custom-fabric-input">SPECIFY FABRIC</label>
                <input
                  id="custom-fabric-input"
                  type="text"
                  className="control-input"
                  placeholder="e.g., Viscose Rayon, Chambray, Textured Slub Cotton"
                  value={config.customFabricNote}
                  onChange={(e) => setConfig({ ...config, customFabricNote: e.target.value })}
                />
              </div>
            )}
          </section>

          {/* 3. COLOUR PALETTE CUSTOMIZATION */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <span className="studio-step-num">03</span>
              <div>
                <h2>Colour Customization</h2>
                <p>Select luxury swatches or pick any custom colour per garment zone.</p>
              </div>
            </div>

            <div className="studio-colors-stack">
              <ColorField
                title="Main Shirt Colour"
                colorValue={config.colors.main}
                onChange={(c) => updateColor('main', c)}
                showMatchButton={false}
              />
              <ColorField
                title="Secondary / Accent Colour"
                colorValue={config.colors.secondary}
                onChange={(c) => updateColor('secondary', c)}
                onMatchMain={() => updateColor('secondary', config.colors.main)}
              />
              <ColorField
                title={isShirt ? 'Collar Colour' : 'Neckline Colour'}
                colorValue={config.colors.collar}
                onChange={(c) => updateColor('collar', c)}
                onMatchMain={() => updateColor('collar', config.colors.main)}
              />
              <ColorField
                title="Sleeve Colour"
                colorValue={config.colors.sleeve}
                onChange={(c) => updateColor('sleeve', c)}
                onMatchMain={() => updateColor('sleeve', config.colors.main)}
              />
              {config.pocket !== 'No Pocket' && (
                <ColorField
                  title="Pocket Colour"
                  colorValue={config.colors.pocket}
                  onChange={(c) => updateColor('pocket', c)}
                  onMatchMain={() => updateColor('pocket', config.colors.main)}
                />
              )}
              {isShirt && config.buttons !== 'Hidden' && (
                <ColorField
                  title="Button Colour"
                  colorValue={config.colors.button}
                  onChange={(c) => updateColor('button', c)}
                  onMatchMain={() => updateColor('button', config.colors.main)}
                />
              )}
            </div>
          </section>

          {/* 4. DESCRIBE YOUR CUSTOM DESIGN */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <span className="studio-step-num">04</span>
              <div>
                <h2>Custom Design Direction</h2>
                <p>Optional instructions passed directly to the AI design engine.</p>
              </div>
            </div>
            <div className="control-group" style={{ marginBottom: 0 }}>
              <label htmlFor="custom-design-textarea">Describe Your Custom Design</label>
              <textarea
                id="custom-design-textarea"
                className="control-textarea"
                style={{ minHeight: '130px' }}
                maxLength={600}
                placeholder="Describe exactly how you want your shirt to look. For example: I want a premium black shirt with golden buttons, a minimal geometric pattern, and a clean luxury appearance."
                value={config.customDescription}
                onChange={(e) => setConfig({ ...config, customDescription: e.target.value })}
              />
              <div style={{ textAlign: 'right', fontSize: '0.78rem', color: '#888', marginTop: '4px' }}>
                {config.customDescription.length} / 600
              </div>
            </div>
          </section>

          {/* 5. ADD YOUR LOGO OR CUSTOM PRINT */}
          <section className="studio-section-card">
            <div className="studio-section-head">
              <span className="studio-step-num">05</span>
              <div>
                <h2>Add Your Logo or Custom Print</h2>
                <p>Upload PNG (transparent supported), JPG, JPEG, or WEBP up to 5 MB. Your original logo stays untouched.</p>
              </div>
            </div>

            {!logoFileInfo ? (
              <div
                className="studio-upload-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleLogoFileChange(f);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => handleLogoFileChange(e.target.files?.[0])}
                />
                <div style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>⬆</div>
                <strong>Click to upload or drag &amp; drop logo / artwork</strong>
                <span style={{ fontSize: '0.85rem', color: '#777', marginTop: '4px' }}>
                  PNG, JPG, JPEG, WEBP • Max 5 MB • Transparent backgrounds supported
                </span>
              </div>
            ) : (
              <div className="studio-uploaded-logo-bar">
                <div className="studio-logo-thumb-wrap">
                  <img src={logoFileInfo.dataUrl} alt="Uploaded logo preview" />
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ display: 'block' }}>{logoFileInfo.name}</strong>
                  <span style={{ fontSize: '0.85rem', color: '#666' }}>{logoFileInfo.sizeKb} KB • Original file preserved</span>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    style={{ display: 'none' }}
                    onChange={(e) => handleLogoFileChange(e.target.files?.[0])}
                  />
                  <button type="button" className="studio-mini-btn" onClick={() => fileInputRef.current?.click()}>Replace</button>
                  <button type="button" className="studio-mini-btn danger" onClick={handleRemoveLogo}>Remove</button>
                </div>
              </div>
            )}

            {logoError && (
              <div className="studio-error-box" style={{ marginTop: '1rem' }} role="alert">
                <p style={{ margin: 0 }}>{logoError}</p>
              </div>
            )}

            <div style={{ marginTop: '1.8rem' }}>
              <label className="studio-sub-label">PRINT PLACEMENT (SELECT ONE OR MORE)</label>
              <div className="studio-placement-grid">
                {PRINT_PLACEMENTS.map(pl => {
                  const active = printConfig.placements.includes(pl);
                  return (
                    <label key={pl} className={`studio-check-card ${active ? 'active' : ''}`}>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => togglePlacement(pl)}
                      />
                      <span>{pl}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="studio-fields-grid" style={{ marginTop: '1.5rem' }}>
              <div className="control-group">
                <label htmlFor="print-pos-select">PRINT POSITION</label>
                <select
                  id="print-pos-select"
                  className="control-select"
                  value={printConfig.position}
                  onChange={(e) => handlePositionChange(e.target.value)}
                >
                  {PRINT_POSITIONS.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                </select>
              </div>

              <div className="control-group">
                <label htmlFor="print-size-select">PRINT SIZE</label>
                <select
                  id="print-size-select"
                  className="control-select"
                  value={printConfig.size}
                  onChange={(e) => handleSizeChange(e.target.value)}
                >
                  {PRINT_SIZES.map(sz => <option key={sz} value={sz}>{sz}</option>)}
                </select>
              </div>
            </div>

            {printConfig.size === 'Custom Dimensions' && (
              <div className="studio-fields-grid">
                <div className="control-group">
                  <label htmlFor="print-width-cm">WIDTH (CM)</label>
                  <input
                    id="print-width-cm"
                    type="number"
                    min="1"
                    max="80"
                    className="control-input"
                    value={printConfig.widthCm}
                    onChange={(e) => setPrintConfig({ ...printConfig, widthCm: e.target.value })}
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="print-height-cm">HEIGHT (CM)</label>
                  <input
                    id="print-height-cm"
                    type="number"
                    min="1"
                    max="80"
                    className="control-input"
                    value={printConfig.heightCm}
                    onChange={(e) => setPrintConfig({ ...printConfig, heightCm: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="control-group" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
              <label htmlFor="print-instructions-textarea">Print Placement Instructions</label>
              <textarea
                id="print-instructions-textarea"
                className="control-textarea"
                style={{ minHeight: '95px' }}
                maxLength={400}
                placeholder="Describe exactly where you want the logo or print and how large it should appear."
                value={printConfig.instructions}
                onChange={(e) => setPrintConfig({ ...printConfig, instructions: e.target.value })}
              />
            </div>
          </section>

          {/* GENERATE CTA BAR */}
          <div className="studio-generate-footer">
            <label className="studio-back-toggle">
              <input
                type="checkbox"
                checked={includeBackView}
                onChange={(e) => setIncludeBackView(e.target.checked)}
              />
              <span>Generate separate Back View photograph (takes slightly longer)</span>
            </label>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={handleGeneratePreview}
              disabled={isGenerating}
            >
              {isGenerating ? 'GENERATING AI PREVIEW...' : generatedResult ? 'REGENERATE AI PREVIEW' : 'GENERATE AI PREVIEW'}
            </button>
          </div>
        </div>
      </div>

      {/* How Our Bespoke Studio Works */}
      <section style={{ marginTop: '5rem' }}>
        <h2 className="section-title">HOW OUR BESPOKE STUDIO WORKS</h2>
        <div className="studio-guide-grid">
          <div className="studio-guide-card">
            <h3>01. Configure Garment &amp; Colours</h3>
            <p>Choose shirt style, collar, sleeve, pocket, buttons, hem, fabric weave, pattern, and exact colours for every panel.</p>
          </div>
          <div className="studio-guide-card">
            <h3>02. AI Preview &amp; Logo Alignment</h3>
            <p>Generate a photorealistic garment preview via Cloudflare FLUX AI and position your untouched logo file interactively on front or back.</p>
          </div>
          <div className="studio-guide-card">
            <h3>03. Tailored in Sri Lanka</h3>
            <p>Submit your custom order (starting at Rs. 5,000) and our Matara tailoring desk confirms measurements and print proofs via WhatsApp.</p>
          </div>
        </div>
      </section>

      {/* Fulfillment Modal */}
      {showOrderForm && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <button className="btn-close-modal" onClick={() => setShowOrderForm(false)} aria-label="Close modal">&times;</button>
            {submitSuccess ? (
              <div style={{ textAlign: 'center' }}>
                <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>CONFIRMED</h2>
                <p style={{ lineHeight: '1.7', color: '#444' }}>
                  Your bespoke {config.garmentType.toLowerCase()} specification has been received. Our tailoring team in Sri Lanka will contact you via WhatsApp for final measurement and print proof confirmation.
                </p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
                  <button
                    type="button"
                    className="btn-whatsapp"
                    style={{ padding: '14px 24px', border: 'none', cursor: 'pointer' }}
                    onClick={() => {
                      trackContactClick('Custom Order WhatsApp', '+94705700616');
                      const summaryText = encodeURIComponent(
                        `Hi Heralds Sri Lanka! I just submitted a custom ${config.garmentType} order.\nName: ${orderDetails.name}\nStyle: ${config.shirtStyle}, ${config.collarType}, ${config.fitType}\nFabric: ${config.fabric}\nMain Colour: ${config.colors.main.label} (${config.colors.main.hex})`
                      );
                      window.open(`https://wa.me/94705700616?text=${summaryText}`, '_blank');
                    }}
                  >
                    Confirm via WhatsApp
                  </button>
                  <button className="btn-primary" onClick={() => setShowOrderForm(false)}>Back to Studio</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFinalSubmit}>
                <h2 style={{ marginBottom: '1.5rem' }}>Custom Garment Fulfillment Details</h2>
                <div className="control-group"><label>Full Name</label><input required className="control-input" value={orderDetails.name} onChange={(e) => setOrderDetails({ ...orderDetails, name: e.target.value })} /></div>
                <div className="control-group" style={{ marginTop: '1.2rem' }}><label>Email Address</label><input required className="control-input" type="email" value={orderDetails.email} onChange={(e) => setOrderDetails({ ...orderDetails, email: e.target.value })} /></div>
                <div className="control-group" style={{ marginTop: '1.2rem' }}><label>Phone Number (WhatsApp Preferred)</label><input required className="control-input" type="tel" placeholder="+94..." value={orderDetails.phone} onChange={(e) => setOrderDetails({ ...orderDetails, phone: e.target.value })} /></div>
                <div className="control-group" style={{ marginTop: '1.2rem' }}><label>Islandwide Delivery Address (Sri Lanka)</label><textarea required className="control-textarea" value={orderDetails.address} onChange={(e) => setOrderDetails({ ...orderDetails, address: e.target.value })} /></div>
                <button className="btn-primary" style={{ width: '100%', marginTop: '2rem' }} disabled={isSubmitting}>
                  {isSubmitting ? 'PROCESSING...' : 'SUBMIT CUSTOM SPECIFICATION'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
