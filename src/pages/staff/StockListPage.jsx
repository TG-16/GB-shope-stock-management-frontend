import { useState, useEffect } from 'react';
import { Package, Plus, Search, AlertTriangle, Info } from 'lucide-react';
import { productsApi } from '../../api/products';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import Modal from '../../components/ui/Modal';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  category: '',
  purchase_price: '',
  initial_stock: '',
  minimum_stock: '',
  unit: 'pce',
};

export default function StockListPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const { isAdmin } = useAuth();
  const toast = useToast();

  const load = async () => {
    try {
      const data = await productsApi.getAll();
      setProducts(data);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.category.trim() ||
      form.purchase_price === '' ||
      form.initial_stock === '' ||
      form.minimum_stock === ''
    ) {
      toast.error('Please fill in all required fields');
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      purchase_price: Number(form.purchase_price),
      initial_stock: Number(form.initial_stock),
      minimum_stock: Number(form.minimum_stock),
      unit: form.unit,
    };

    if (payload.purchase_price < 0 || payload.initial_stock < 0 || payload.minimum_stock < 0) {
      toast.error('Price and stock values cannot be negative');
      return;
    }

    setSaving(true);
    try {
      if (isAdmin) {
        await productsApi.create(payload);
        toast.success('Product created!');
        resetForm();
        load();
      } else {
        await productsApi.createRequest(payload);
        toast.success('New product request submitted for admin approval!');
        resetForm();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="page-title">Stock List</h1>
            <p className="page-subtitle">{products.length} products in inventory</p>
          </div>
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
            <Plus size={18} /> Add
          </button>
        </div>
      </div>

      <div className="search-bar mb-5">
        <span className="search-bar-icon"><Search size={18} /></span>
        <input
          className="form-input"
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner spinner-lg" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Package size={48} /></div>
          <p className="empty-state-title">No products found</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(product => {
            const isLow = Number(product.current_stock) <= Number(product.minimum_stock);
            return (
              <div key={product.id} className="card">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-semi">{product.name}</div>
                    <div className="text-sm text-muted mt-1">{product.category} · {product.unit}</div>
                  </div>
                  {isLow && (
                    <span className="badge badge-pending">
                      <AlertTriangle size={12} /> Low
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-center mt-3">
                  <div>
                    <div className="text-xs text-muted">In Stock</div>
                    <div className="font-semi" style={{ color: isLow ? 'var(--color-danger)' : 'var(--color-success)' }}>
                      {formatNumber(product.current_stock)} {product.unit}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">Purchase Price</div>
                    <div className="font-medium">{formatCurrency(product.purchase_price)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Request / Add New Product Modal */}
      <Modal
        isOpen={showForm}
        onClose={resetForm}
        title={isAdmin ? 'Add Product' : 'Request New Product'}
      >
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            {!isAdmin && (
              <div className="info-callout">
                <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  New products require admin approval before being added to inventory. You can track your request status under My Purchases.
                </span>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Product Name</label>
              <input
                className="form-input"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Solar Panel 200W"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                className="form-input"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Panels"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="form-group">
                <label className="form-label">Purchase Price</label>
                <input
                  className="form-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.purchase_price}
                  onChange={e => setForm(f => ({ ...f, purchase_price: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <select
                  className="form-select"
                  value={form.unit}
                  onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                >
                  <option value="pce">Piece (pce)</option>
                  <option value="meter">Meter</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Stock</label>
              <input
                className="form-input"
                type="number"
                step="0.01"
                min="0"
                value={form.initial_stock}
                onChange={e => setForm(f => ({ ...f, initial_stock: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Minimum Stock (low stock alert)</label>
              <input
                className="form-input"
                type="number"
                step="0.01"
                min="0"
                value={form.minimum_stock}
                onChange={e => setForm(f => ({ ...f, minimum_stock: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner spinner-sm" /> : isAdmin ? 'Create' : 'Submit Request'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
