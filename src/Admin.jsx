import { useState, useEffect, useCallback } from 'react';
import './index.css';
import './admin.css';
import logoUrl from './assets/logo.png';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://heralds-be.vercel.app';
const ADMIN_TOKEN_KEY = 'heralds_admin_token';
const ALLOWED_PRINT_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ALLOWED_PRINT_EXT_RE = /\.(png|jpe?g|webp)$/i;
const MAX_PRINT_BYTES = 5 * 1024 * 1024;
const ORDER_STATUSES = ['Pending', 'Confirmed', 'In Production', 'Shipped', 'Delivered', 'Cancelled'];

function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_PRINT_TYPES.includes(file.type) && !ALLOWED_PRINT_EXT_RE.test(file.name || '')) {
    return `${file.name}: Only PNG, JPG, JPEG, and WEBP images are allowed.`;
  }
  if (file.size > MAX_PRINT_BYTES) {
    return `${file.name}: File size exceeds 5 MB limit.`;
  }
  return null;
}

function Admin() {
  const [adminToken, setAdminToken] = useState(() =>
    typeof window !== 'undefined' ? window.sessionStorage.getItem(ADMIN_TOKEN_KEY) || '' : ''
  );
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() =>
    Boolean(typeof window !== 'undefined' && window.sessionStorage.getItem(ADMIN_TOKEN_KEY))
  );
  const [adminTab, setAdminTab] = useState('products');
  const [adminLoginData, setAdminLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [prints, setPrints] = useState([]);
  const [orders, setOrders] = useState([]);

  // Product Form States
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    price: '',
    category: '',
    description: '',
    images: [''],
    customizable: false,
    isNew: false,
    isTrending: false,
    styles: [],
    colors: []
  });
  const [isUploading, setIsUploading] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // Print Designs States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [editingPrint, setEditingPrint] = useState(null);
  const [printBatch, setPrintBatch] = useState([]); // [{ name, description, imageUrl, isActive }]
  const [printUploadError, setPrintUploadError] = useState('');
  const [isUploadingPrints, setIsUploadingPrints] = useState(false);
  const [isSavingPrints, setIsSavingPrints] = useState(false);

  // Order Inspection Modal
  const [inspectingOrder, setInspectingOrder] = useState(null);

  const handleLogout = useCallback(() => {
    setAdminToken('');
    setIsAdminLoggedIn(false);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  }, []);

  const authHeaders = useCallback(
    (extra = {}) => ({
      ...extra,
      Authorization: `Bearer ${adminToken}`
    }),
    [adminToken]
  );

  const handleAuthResponse = useCallback(
    async (res) => {
      if (res.status === 401) {
        handleLogout();
        throw new Error('Session expired. Please log in again.');
      }
      return res.json();
    },
    [handleLogout]
  );

  const fetchData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/products`),
        fetch(`${API_BASE_URL}/api/categories`)
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      if (Array.isArray(prodData)) setProducts(prodData);
      if (Array.isArray(catData)) setCategories(catData);

      if (adminToken) {
        const [printsRes, ordersRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/admin/prints`, { headers: authHeaders() }),
          fetch(`${API_BASE_URL}/api/admin/orders`, { headers: authHeaders() })
        ]);
        const printsData = await handleAuthResponse(printsRes);
        const ordersData = await handleAuthResponse(ordersRes);
        if (printsData.success) setPrints(printsData.prints || []);
        if (ordersData.success) setOrders(ordersData.orders || []);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  }, [adminToken, authHeaders, handleAuthResponse]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminLoginData)
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.token) {
        setLoginError(data.message || 'Invalid Credentials');
        return;
      }
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setAdminToken(data.token);
      setIsAdminLoggedIn(true);
    } catch (err) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // --- CATEGORY ACTIONS ---
  const addCategory = async () => {
    if (!newCategory) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/categories`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ category: newCategory, action: 'add' })
      });
      const data = await handleAuthResponse(res);
      if (data.success) {
        setCategories(data.categories);
        setNewCategory('');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat}"?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/categories`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ category: cat, action: 'delete' })
      });
      const data = await handleAuthResponse(res);
      if (data.success) setCategories(data.categories);
    } catch (err) {
      alert(err.message);
    }
  };

  // --- PRODUCT ACTIONS ---
  const openAddModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      price: '',
      category: categories[0] || '',
      description: '',
      images: [''],
      customizable: false,
      isNew: true,
      isTrending: false,
      styles: [],
      colors: []
    });
    setShowProductModal(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    setProductForm({ ...p, colors: p.colors || [] });
    setShowProductModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const errMsg = validateImageFile(file);
    if (errMsg) return alert(errMsg);

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      });
      const data = await handleAuthResponse(res);
      if (data.success) {
        setProductForm({ ...productForm, images: [data.url] });
      } else {
        alert('Upload failed: ' + (data.message || data.error));
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleColorImageUpload = async (e, colorIndex) => {
    const file = e.target.files[0];
    if (!file) return;
    const errMsg = validateImageFile(file);
    if (errMsg) return alert(errMsg);

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      });
      const data = await handleAuthResponse(res);
      if (data.success) {
        const newColors = [...productForm.colors];
        newColors[colorIndex].image = data.url;
        setProductForm({ ...productForm, colors: newColors });
      } else {
        alert('Upload failed: ' + (data.message || data.error));
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const addColorVariant = () => {
    setProductForm({ ...productForm, colors: [...(productForm.colors || []), { name: '', image: '' }] });
  };

  const removeColorVariant = (index) => {
    const newColors = [...productForm.colors];
    newColors.splice(index, 1);
    setProductForm({ ...productForm, colors: newColors });
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    if (isUploading) return alert('Please wait for image to finish uploading');

    try {
      const action = editingProduct ? 'edit' : 'add';
      const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action, product: productForm })
      });
      const data = await handleAuthResponse(res);
      if (data.success) {
        setProducts(data.products);
        setShowProductModal(false);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'delete', product: { id } })
      });
      const data = await handleAuthResponse(res);
      if (data.success) setProducts(data.products);
    } catch (err) {
      alert(err.message);
    }
  };

  // --- PRINT DESIGNS ACTIONS ---
  const openAddPrintsModal = () => {
    setEditingPrint(null);
    setPrintBatch([]);
    setPrintUploadError('');
    setShowPrintModal(true);
  };

  const openEditPrintModal = (print) => {
    setEditingPrint(print);
    setPrintBatch([
      {
        name: print.name,
        description: print.description || '',
        imageUrl: print.imageUrl,
        isActive: print.isActive
      }
    ]);
    setPrintUploadError('');
    setShowPrintModal(true);
  };

  const handlePrintFilesUpload = async (filesList, replaceIndex = null) => {
    const files = Array.from(filesList || []);
    if (files.length === 0) return;

    setPrintUploadError('');
    for (const file of files) {
      const errMsg = validateImageFile(file);
      if (errMsg) {
        setPrintUploadError(errMsg);
        return;
      }
    }

    setIsUploadingPrints(true);
    const formData = new FormData();
    files.forEach(f => formData.append('images', f));

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/prints/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      });
      const data = await handleAuthResponse(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Print upload failed.');
      }

      if (replaceIndex !== null && data.files[0]) {
        setPrintBatch(prev =>
          prev.map((item, idx) => (idx === replaceIndex ? { ...item, imageUrl: data.files[0].url } : item))
        );
      } else {
        const newItems = data.files.map(f => {
          const cleanName = (f.originalName || 'Custom Print')
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .trim();
          return {
            name: cleanName || 'Heralds Print',
            description: '',
            imageUrl: f.url,
            isActive: true
          };
        });
        setPrintBatch(prev => [...prev, ...newItems]);
      }
    } catch (err) {
      setPrintUploadError(err.message || 'Upload failed');
    } finally {
      setIsUploadingPrints(false);
    }
  };

  const savePrintDesigns = async (e) => {
    e.preventDefault();
    if (isUploadingPrints) return;
    if (printBatch.length === 0) {
      setPrintUploadError('Please upload at least one print image first.');
      return;
    }

    setIsSavingPrints(true);
    setPrintUploadError('');

    try {
      if (editingPrint) {
        const item = printBatch[0];
        const res = await fetch(`${API_BASE_URL}/api/admin/prints/${editingPrint.id}`, {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(item)
        });
        const data = await handleAuthResponse(res);
        if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update print.');
        setPrints(data.prints);
      } else {
        const res = await fetch(`${API_BASE_URL}/api/admin/prints`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ prints: printBatch })
        });
        const data = await handleAuthResponse(res);
        if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save print designs.');
        setPrints(data.prints);
      }
      setShowPrintModal(false);
    } catch (err) {
      setPrintUploadError(err.message);
    } finally {
      setIsSavingPrints(false);
    }
  };

  const togglePrintStatus = async (print) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/prints/${print.id}/status`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ isActive: !print.isActive })
      });
      const data = await handleAuthResponse(res);
      if (data.success) setPrints(data.prints);
    } catch (err) {
      alert(err.message);
    }
  };

  const deletePrint = async (id) => {
    if (!window.confirm('Delete this print design permanently?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/prints/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await handleAuthResponse(res);
      if (data.success) setPrints(data.prints);
    } catch (err) {
      alert(err.message);
    }
  };

  // --- ORDERS ACTIONS ---
  const updateOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await handleAuthResponse(res);
      if (data.success) setOrders(data.orders);
    } catch (err) {
      alert(err.message);
    }
  };

  if (!isAdminLoggedIn) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <img src={logoUrl} alt="Heralds Logo" className="logo-img" style={{ height: '70px', marginBottom: '1.5rem', alignSelf: 'center' }} />
          <h1>Heralds Staff</h1>
          <p>Inventory &amp; Print Studio Access</p>
          <form onSubmit={handleAdminLogin}>
            <div className="control-group" style={{ textAlign: 'left', marginBottom: '1rem' }}>
              <label>Manager ID</label>
              <input required type="text" className="control-input" value={adminLoginData.username} onChange={(e) => setAdminLoginData({ ...adminLoginData, username: e.target.value })} />
            </div>
            <div className="control-group" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
              <label>Passcode</label>
              <input required type="password" className="control-input" value={adminLoginData.password} onChange={(e) => setAdminLoginData({ ...adminLoginData, password: e.target.value })} />
            </div>
            {loginError && (
              <div style={{ color: '#FCA5A5', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>
                {loginError}
              </div>
            )}
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isLoggingIn}>
              {isLoggingIn ? 'Signing In...' : 'Login to Inventory'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="admin-layout">
      <nav className="glass-nav admin-nav-top">
        <a href="/" className="nav-logo">
          <img src={logoUrl} alt="Heralds Logo" className="logo-img" />
          <span style={{ fontSize: '0.8rem', marginLeft: '10px', color: '#888' }}>ADMIN</span>
        </a>
        <div className="nav-links">
          <button className={adminTab === 'products' ? 'active' : ''} onClick={() => setAdminTab('products')}>Products</button>
          <button className={adminTab === 'prints' ? 'active' : ''} onClick={() => setAdminTab('prints')}>
            Print Designs ({prints.length})
          </button>
          <button className={adminTab === 'orders' ? 'active' : ''} onClick={() => setAdminTab('orders')}>
            Custom Orders ({orders.length})
          </button>
          <button className={adminTab === 'categories' ? 'active' : ''} onClick={() => setAdminTab('categories')}>Categories</button>
          <button onClick={handleLogout} className="btn-secondary small">Logout</button>
        </div>
      </nav>

      <main className="admin-main" style={{ paddingTop: '100px' }}>
        {adminTab === 'products' && (
          <div className="admin-content-card">
            <div className="admin-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1>Product Catalog</h1>
                <p>Manage your storefront items</p>
              </div>
              <button className="btn-primary" onClick={openAddModal}>+ New Product</button>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td><img src={p.images[0]} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }} alt="" /></td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.category}</td>
                      <td>Rs. {p.price}</td>
                      <td>
                        {p.isNew && <span className="badge badge-new" style={{ position: 'static', marginRight: '5px' }}>New</span>}
                        {p.isTrending && <span className="badge badge-trending" style={{ position: 'static' }}>Trending</span>}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button className="btn-icon" onClick={() => openEditModal(p)}>✏️</button>
                          <button className="btn-icon delete" onClick={() => deleteProduct(p.id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {adminTab === 'prints' && (
          <div className="admin-content-card">
            <div className="admin-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1>Print Designs</h1>
                <p>Upload, organize, enable/disable, and manage shirt print artwork visible in the AI Custom Studio</p>
              </div>
              <button className="btn-primary" onClick={openAddPrintsModal}>+ Upload Print Designs</button>
            </div>

            {prints.length === 0 ? (
              <div className="admin-empty-box">
                <p>No print designs uploaded yet. Click <strong>+ Upload Print Designs</strong> to add PNG, JPG, JPEG, or WEBP artwork.</p>
              </div>
            ) : (
              <div className="admin-prints-gallery">
                {prints.map(pr => (
                  <div key={pr.id} className={`admin-print-card ${pr.isActive ? '' : 'disabled'}`}>
                    <div className="admin-print-thumb">
                      <img src={pr.imageUrl} alt={pr.name} />
                      <span className={`admin-print-status ${pr.isActive ? 'active' : 'inactive'}`}>
                        {pr.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div className="admin-print-body">
                      <h3>{pr.name}</h3>
                      <p>{pr.description || 'No description provided.'}</p>
                      <div className="admin-print-actions">
                        <button
                          type="button"
                          className={`admin-toggle-btn ${pr.isActive ? 'on' : 'off'}`}
                          onClick={() => togglePrintStatus(pr)}
                        >
                          {pr.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" className="btn-icon" title="Edit / Replace Image" onClick={() => openEditPrintModal(pr)}>✏️</button>
                        <button type="button" className="btn-icon delete" title="Delete Print" onClick={() => deletePrint(pr.id)}>🗑️</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {adminTab === 'orders' && (
          <div className="admin-content-card">
            <div className="admin-header">
              <div>
                <h1>Custom Shirt Orders</h1>
                <p>View customer specifications, selected prints, and generated design images</p>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="admin-empty-box">
                <p>No custom orders recorded yet.</p>
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Generated Design</th>
                      <th>Selected Print</th>
                      <th>Customer &amp; Source</th>
                      <th>Garment Summary</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(ord => {
                      const cfg = ord.config || {};
                      return (
                        <tr key={ord.id}>
                          <td><strong>#HER-{ord.id}</strong></td>
                          <td>
                            {ord.imageUrl ? (
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <img
                                  src={ord.imageUrl}
                                  alt={`Order ${ord.id} Front`}
                                  className="admin-order-thumb"
                                  onClick={() => setInspectingOrder(ord)}
                                  title="Click to inspect full order"
                                />
                                {ord.backImageUrl && (
                                  <img
                                    src={ord.backImageUrl}
                                    alt={`Order ${ord.id} Back`}
                                    className="admin-order-thumb"
                                    onClick={() => setInspectingOrder(ord)}
                                    title="Back view"
                                  />
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#9CA3AF', fontSize: '0.8rem' }}>No image</span>
                            )}
                          </td>
                          <td>
                            {ord.printName ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {ord.printImageUrl && (
                                  <img src={ord.printImageUrl} alt={ord.printName} style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '4px', border: '1px solid #eee', background: '#fafafa' }} />
                                )}
                                <span>{ord.printName}</span>
                              </div>
                            ) : (
                              <span style={{ color: '#9CA3AF', fontSize: '0.82rem' }}>None / Custom</span>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem' }}>
                              <strong>{ord.customer?.name || 'WhatsApp Guest'}</strong>
                              <div>{ord.customer?.phone || 'Via WhatsApp'}</div>
                              <span className="badge badge-new" style={{ position: 'static', marginTop: '4px' }}>{ord.orderSource}</span>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.82rem', maxWidth: '220px' }}>
                              {cfg.garmentType || 'Shirt'} • {cfg.shirtStyle || ''} • {cfg.sleeveType || ''} • {cfg.collarType || ''} • {cfg.fabric || ''}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.82rem' }}>
                            {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td>
                            <select
                              className="control-select"
                              style={{ padding: '6px 10px', fontSize: '0.82rem', minWidth: '130px' }}
                              value={ord.status || 'Pending'}
                              onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                            >
                              {ORDER_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {adminTab === 'categories' && (
          <div className="admin-content-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
            <h1>Category Management</h1>
            <div className="add-category-box" style={{ display: 'flex', gap: '10px', margin: '2rem 0' }}>
              <input
                type="text"
                className="control-input"
                placeholder="New Category Name..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
              <button className="btn-primary" onClick={addCategory}>Add</button>
            </div>
            <div className="category-list">
              {categories.map(cat => (
                <div key={cat} className="category-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', borderBottom: '1px solid #eee' }}>
                  <span style={{ fontWeight: 600 }}>{cat}</span>
                  <button className="btn-icon delete" onClick={() => deleteCategory(cat)}>🗑️</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* PRODUCT MODAL */}
      {showProductModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '700px' }}>
            <button className="btn-close-modal" onClick={() => setShowProductModal(false)}>&times;</button>
            <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
            <form onSubmit={saveProduct} style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div className="control-group">
                  <label>Product Name</label>
                  <input required className="control-input" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
                </div>
                <div className="control-group">
                  <label>Price (Rs.)</label>
                  <input required type="number" className="control-input" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                </div>
                <div className="control-group">
                  <label>Category</label>
                  <select className="control-select" value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="control-group">
                  <label>Product Image</label>
                  <div className="upload-container">
                    {productForm.images[0] && (
                      <img src={productForm.images[0]} alt="Preview" className="upload-preview-img" />
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <input type="file" className="upload-input-file" onChange={handleImageUpload} />
                      {isUploading && <small style={{ color: '#D4AF37' }}>Uploading to Cloudinary...</small>}
                    </div>
                  </div>
                </div>
              </div>

              <div className="control-group" style={{ marginTop: '1.5rem' }}>
                <label>Description</label>
                <textarea className="control-textarea" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
              </div>

              <div className="control-group" style={{ marginTop: '1.5rem' }}>
                <label>Product Styles (comma separated)</label>
                <input
                  className="control-input"
                  placeholder="e.g. Smart Casual, Minimal Style, Street Style"
                  value={productForm.styles.join(', ')}
                  onChange={(e) => setProductForm({ ...productForm, styles: e.target.value.split(',').map(s => s.trim()) })}
                />
              </div>

              <div className="control-group" style={{ marginTop: '1.5rem' }}>
                <label>Product Colors (Variants)</label>
                {productForm.colors && productForm.colors.map((c, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Color Name (e.g. Black)"
                      className="control-input"
                      value={c.name}
                      onChange={(e) => {
                        const newColors = [...productForm.colors];
                        newColors[idx].name = e.target.value;
                        setProductForm({ ...productForm, colors: newColors });
                      }}
                      style={{ flex: 1 }}
                    />
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {c.image && <img src={c.image} alt="preview" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />}
                      <input type="file" className="upload-input-file" onChange={(e) => handleColorImageUpload(e, idx)} />
                    </div>
                    <button type="button" className="btn-icon delete" onClick={() => removeColorVariant(idx)}>🗑️</button>
                  </div>
                ))}
                <button type="button" className="btn-secondary small" onClick={addColorVariant} style={{ marginTop: '10px' }}>+ Add Color Variant</button>
              </div>

              <div className="checkbox-row">
                <label className="custom-checkbox">
                  <input type="checkbox" checked={productForm.isNew} onChange={(e) => setProductForm({ ...productForm, isNew: e.target.checked })} />
                  New Arrival
                </label>
                <label className="custom-checkbox">
                  <input type="checkbox" checked={productForm.isTrending} onChange={(e) => setProductForm({ ...productForm, isTrending: e.target.checked })} />
                  Trending
                </label>
                <label className="custom-checkbox">
                  <input type="checkbox" checked={productForm.customizable} onChange={(e) => setProductForm({ ...productForm, customizable: e.target.checked })} />
                  AI Customizable
                </label>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '2rem', padding: '15px' }}>
                {editingProduct ? 'Update Product' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PRINT DESIGNS MODAL (UPLOAD SINGLE/MULTIPLE OR EDIT) */}
      {showPrintModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '750px' }}>
            <button className="btn-close-modal" onClick={() => setShowPrintModal(false)}>&times;</button>
            <h2>{editingPrint ? 'Edit Print Design' : 'Upload Print Designs'}</h2>
            <form onSubmit={savePrintDesigns}>
              {!editingPrint && (
                <div className="control-group">
                  <label>Select One or Multiple Print Images (PNG, JPG, JPEG, WEBP • Max 5 MB each)</label>
                  <div className="upload-container">
                    <input
                      type="file"
                      multiple
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      className="upload-input-file"
                      onChange={(e) => handlePrintFilesUpload(e.target.files)}
                    />
                    {isUploadingPrints && <small style={{ color: '#D4AF37', fontWeight: 600 }}>Uploading prints to Cloudinary...</small>}
                  </div>
                </div>
              )}

              {printUploadError && (
                <div style={{ padding: '12px', background: '#FEE2E2', color: '#991B1B', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.88rem' }}>
                  {printUploadError}
                </div>
              )}

              {printBatch.map((item, idx) => (
                <div key={idx} className="admin-print-form-row">
                  <div className="admin-print-form-img">
                    <img src={item.imageUrl} alt={item.name} />
                    <label className="admin-replace-img-label">
                      Replace Image
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => handlePrintFilesUpload(e.target.files, idx)}
                      />
                    </label>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="control-group" style={{ marginBottom: '0.8rem' }}>
                      <label>Print Name</label>
                      <input
                        required
                        className="control-input"
                        value={item.name}
                        onChange={(e) => {
                          const next = [...printBatch];
                          next[idx].name = e.target.value;
                          setPrintBatch(next);
                        }}
                      />
                    </div>
                    <div className="control-group" style={{ marginBottom: '0.8rem' }}>
                      <label>Description (Optional)</label>
                      <textarea
                        className="control-textarea"
                        style={{ minHeight: '70px' }}
                        value={item.description}
                        onChange={(e) => {
                          const next = [...printBatch];
                          next[idx].description = e.target.value;
                          setPrintBatch(next);
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="custom-checkbox">
                        <input
                          type="checkbox"
                          checked={item.isActive}
                          onChange={(e) => {
                            const next = [...printBatch];
                            next[idx].isActive = e.target.checked;
                            setPrintBatch(next);
                          }}
                        />
                        Active (Visible to customers)
                      </label>
                      {!editingPrint && printBatch.length > 1 && (
                        <button
                          type="button"
                          className="btn-icon delete"
                          onClick={() => setPrintBatch(prev => prev.filter((_, i) => i !== idx))}
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="submit"
                className="btn-primary"
                disabled={isUploadingPrints || isSavingPrints || printBatch.length === 0}
              >
                {isSavingPrints
                  ? 'Saving Print Designs...'
                  : editingPrint
                    ? 'Save Print Changes'
                    : `Save ${printBatch.length || ''} Print Design${printBatch.length === 1 ? '' : 's'}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDER INSPECTION MODAL */}
      {inspectingOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '820px' }}>
            <button className="btn-close-modal" onClick={() => setInspectingOrder(null)}>&times;</button>
            <h2>Custom Order #HER-{inspectingOrder.id}</h2>
            <div className="admin-order-inspect-grid">
              <div>
                {inspectingOrder.imageUrl && (
                  <div style={{ marginBottom: '1rem' }}>
                    <strong style={{ display: 'block', marginBottom: '6px' }}>Generated Front Design</strong>
                    <a href={inspectingOrder.imageUrl} target="_blank" rel="noopener noreferrer">
                      <img src={inspectingOrder.imageUrl} alt="Front Design" style={{ width: '100%', borderRadius: '10px', border: '1px solid #eee' }} />
                    </a>
                  </div>
                )}
                {inspectingOrder.backImageUrl && (
                  <div>
                    <strong style={{ display: 'block', marginBottom: '6px' }}>Generated Back Design</strong>
                    <a href={inspectingOrder.backImageUrl} target="_blank" rel="noopener noreferrer">
                      <img src={inspectingOrder.backImageUrl} alt="Back Design" style={{ width: '100%', borderRadius: '10px', border: '1px solid #eee' }} />
                    </a>
                  </div>
                )}
              </div>
              <div>
                <h3>Customer &amp; Print Details</h3>
                <p><strong>Source:</strong> {inspectingOrder.orderSource}</p>
                <p><strong>Status:</strong> {inspectingOrder.status}</p>
                {inspectingOrder.customer?.name && <p><strong>Name:</strong> {inspectingOrder.customer.name}</p>}
                {inspectingOrder.customer?.phone && <p><strong>Phone:</strong> {inspectingOrder.customer.phone}</p>}
                {inspectingOrder.customer?.email && <p><strong>Email:</strong> {inspectingOrder.customer.email}</p>}
                {inspectingOrder.customer?.address && <p><strong>Address:</strong> {inspectingOrder.customer.address}</p>}
                {inspectingOrder.printName && (
                  <div style={{ marginTop: '1rem', padding: '10px', background: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                    <strong>Selected Print (#{inspectingOrder.printId}): {inspectingOrder.printName}</strong>
                    {inspectingOrder.printImageUrl && (
                      <img src={inspectingOrder.printImageUrl} alt={inspectingOrder.printName} style={{ display: 'block', marginTop: '8px', maxWidth: '120px', borderRadius: '6px' }} />
                    )}
                  </div>
                )}
                <h3 style={{ marginTop: '1.2rem' }}>Customization JSON</h3>
                <pre style={{ background: '#F9FAFB', padding: '12px', borderRadius: '8px', fontSize: '0.78rem', overflowX: 'auto', maxHeight: '260px' }}>
                  {JSON.stringify(inspectingOrder.config, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
