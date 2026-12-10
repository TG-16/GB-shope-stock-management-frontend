import { useState, useEffect } from 'react';
import { ClipboardList, Package } from 'lucide-react';
import { purchasesApi } from '../../api/purchases';
import { productsApi } from '../../api/products';
import { useToast } from '../../components/ui/Toast';
import { formatCurrency, formatDateTime, formatNumber, formatStatus, getStatusBadgeClass } from '../../utils/formatters';

export default function MyPurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [productRequests, setProductRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('purchases');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const load = async () => {
      try {
        const [purchaseData, productReqData] = await Promise.all([
          purchasesApi.getAll(),
          productsApi.getRequests(),
        ]);
        setPurchases(purchaseData);
        setProductRequests(productReqData);
        if (purchaseData.length === 0 && productReqData.length > 0) {
          setActiveTab('products');
        }
      } catch {
        toast.error('Failed to load purchases');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pendingProductCount = productRequests.filter(r => r.status === 'PENDING').length;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Purchases</h1>
        <p className="page-subtitle">Track your purchase and new product requests</p>
      </div>

      <div className="subnav-tabs mb-4">
        <button
          type="button"
          className={`subnav-tab ${activeTab === 'purchases' ? 'active' : ''}`}
          onClick={() => setActiveTab('purchases')}
        >
          <ClipboardList size={16} />
          <span>Stock Purchases</span>
          {purchases.length > 0 && (
            <span className="text-xs text-muted">({purchases.length})</span>
          )}
        </button>
        <button
          type="button"
          className={`subnav-tab ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          <Package size={16} />
          <span>New Products</span>
          {pendingProductCount > 0 ? (
            <span className="badge-count">{pendingProductCount}</span>
          ) : productRequests.length > 0 ? (
            <span className="text-xs text-muted">({productRequests.length})</span>
          ) : null}
        </button>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner spinner-lg" /></div>
      ) : activeTab === 'purchases' ? (
        purchases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><ClipboardList size={48} /></div>
            <p className="empty-state-title">No purchase requests</p>
            <p className="empty-state-text">Submit a new purchase request to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {purchases.map(p => (
              <div key={p.id} className="card">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="font-semi">{p.product_name}</div>
                    <div className="text-sm text-muted">{formatDateTime(p.created_at)}</div>
                  </div>
                  <span className={`badge ${getStatusBadgeClass(p.status)}`}>
                    {formatStatus(p.status)}
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-3">
                  <span className="text-muted">Quantity: <strong className="text-base">{p.quantity} {p.unit}</strong></span>
                  <span className="text-muted">Price: <strong className="text-base">{formatCurrency(p.purchase_price)}</strong></span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : productRequests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Package size={48} /></div>
          <p className="empty-state-title">No new product requests</p>
          <p className="empty-state-text">Request a new product from the Stock List page.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {productRequests.map(req => (
            <div key={req.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-semi">{req.name}</div>
                  <div className="text-sm text-muted">{req.category} · {req.unit}</div>
                  <div className="text-xs text-muted">{formatDateTime(req.created_at)}</div>
                </div>
                <span className={`badge ${getStatusBadgeClass(req.status)}`}>
                  {formatStatus(req.status)}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-sm mt-3">
                <span className="text-muted">Initial Stock: <strong className="text-base">{formatNumber(req.initial_stock)} {req.unit}</strong></span>
                <span className="text-muted">Price: <strong className="text-base">{formatCurrency(req.purchase_price)}</strong></span>
                <span className="text-muted">Min Stock: <strong className="text-base">{formatNumber(req.minimum_stock)} {req.unit}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
