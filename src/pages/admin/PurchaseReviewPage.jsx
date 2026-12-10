import { useState, useEffect } from 'react';
import { Check, X, ClipboardList, Package } from 'lucide-react';
import { purchasesApi } from '../../api/purchases';
import { productsApi } from '../../api/products';
import { useToast } from '../../components/ui/Toast';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export default function PurchaseReviewPage() {
  const [purchases, setPurchases] = useState([]);
  const [productRequests, setProductRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [pendingPurchases, pendingProducts] = await Promise.all([
        purchasesApi.getPending(),
        productsApi.getPendingRequests(),
      ]);
      setPurchases(pendingPurchases);
      setProductRequests(pendingProducts);
    } catch {
      toast.error('Failed to load purchase requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleReviewPurchase = async (id, status) => {
    const key = `purchase-${id}`;
    setActionLoading(key);
    try {
      await purchasesApi.review(id, status);
      toast.success(`Purchase ${status.toLowerCase()} successfully!`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReviewProduct = async (id, status) => {
    const key = `product-${id}`;
    setActionLoading(key);
    try {
      await productsApi.reviewRequest(id, status);
      toast.success(
        status === 'APPROVED'
          ? 'New product approved and added to products!'
          : 'New product request rejected.'
      );
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const totalPending = purchases.length + productRequests.length;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Purchase Requests</h1>
        <p className="page-subtitle">{totalPending} pending for review</p>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner spinner-lg" /></div>
      ) : totalPending === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><ClipboardList size={48} /></div>
          <p className="empty-state-title">No pending requests</p>
          <p className="empty-state-text">All purchase and new product requests have been reviewed.</p>
        </div>
      ) : (
        <>
          {productRequests.length > 0 && (
            <div className="section">
              <h3 className="section-title">New Product Requests ({productRequests.length})</h3>
              <div className="flex flex-col gap-3">
                {productRequests.map(req => {
                  const key = `product-${req.id}`;
                  const isBusy = actionLoading === key;
                  return (
                    <div key={key} className="card">
                      <div className="flex justify-between items-start gap-2 mb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Package size={16} className="text-accent" />
                            <span className="font-semi">{req.name}</span>
                            <span className="badge badge-credit-paid">New Product</span>
                          </div>
                          <div className="text-sm text-muted mt-1">
                            {req.category} · {req.unit} · by {req.staff_name}
                          </div>
                          <div className="text-xs text-muted">{formatDateTime(req.created_at)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 text-sm mb-4">
                        <span>Initial Stock: <strong>{formatNumber(req.initial_stock)} {req.unit}</strong></span>
                        <span>Price: <strong>{formatCurrency(req.purchase_price)}</strong></span>
                        <span>Min Stock: <strong>{formatNumber(req.minimum_stock)} {req.unit}</strong></span>
                      </div>
                      <div className="flex gap-3">
                        <button
                          className="btn btn-danger btn-sm flex-1"
                          onClick={() => handleReviewProduct(req.id, 'REJECTED')}
                          disabled={isBusy}
                        >
                          <X size={16} /> Reject
                        </button>
                        <button
                          className="btn btn-success btn-sm flex-1"
                          onClick={() => handleReviewProduct(req.id, 'APPROVED')}
                          disabled={isBusy}
                        >
                          {isBusy ? <span className="spinner spinner-sm" /> : <><Check size={16} /> Approve</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {purchases.length > 0 && (
            <div className="section">
              <h3 className="section-title">Stock Purchase Requests ({purchases.length})</h3>
              <div className="flex flex-col gap-3">
                {purchases.map(p => {
                  const key = `purchase-${p.id}`;
                  const isBusy = actionLoading === key;
                  return (
                    <div key={key} className="card">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-semi">{p.product_name}</div>
                          <div className="text-sm text-muted">by {p.staff_name}</div>
                          <div className="text-xs text-muted">{formatDateTime(p.created_at)}</div>
                        </div>
                      </div>
                      <div className="flex justify-between text-sm mb-4">
                        <span>Qty: <strong>{p.quantity} {p.unit}</strong></span>
                        <span>Price: <strong>{formatCurrency(p.purchase_price)}</strong></span>
                        <span>Total: <strong>{formatCurrency(p.quantity * p.purchase_price)}</strong></span>
                      </div>
                      <div className="flex gap-3">
                        <button
                          className="btn btn-danger btn-sm flex-1"
                          onClick={() => handleReviewPurchase(p.id, 'REJECTED')}
                          disabled={isBusy}
                        >
                          <X size={16} /> Reject
                        </button>
                        <button
                          className="btn btn-success btn-sm flex-1"
                          onClick={() => handleReviewPurchase(p.id, 'APPROVED')}
                          disabled={isBusy}
                        >
                          {isBusy ? <span className="spinner spinner-sm" /> : <><Check size={16} /> Approve</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
