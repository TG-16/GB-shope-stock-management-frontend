import { apiGet, apiPost, apiPut } from './client';

export const productsApi = {
  getAll: () => apiGet('/api/products'),
  create: (data) => apiPost('/api/products', data),
  update: (id, data) => apiPut(`/api/products/${id}`, data),

  createRequest: (data) => apiPost('/api/products/requests', data),
  getRequests: (params = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    const qs = query.toString();
    return apiGet(`/api/products/requests${qs ? `?${qs}` : ''}`);
  },
  getPendingRequests: () => apiGet('/api/products/requests/pending'),
  reviewRequest: (id, status) => apiPut(`/api/products/requests/${id}/review`, { status }),
};
