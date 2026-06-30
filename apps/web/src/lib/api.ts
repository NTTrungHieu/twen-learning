export const API_BASE_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:3001/api';

export const apiFetch = async (url: string, options?: RequestInit) => {
  const token = localStorage.getItem('accessToken');
  const headers: Record<string, string> = {
    'Authorization': `Bearer ${token}`,
  };

  // Thêm các headers từ options nếu có
  if (options?.headers) {
    Object.entries(options.headers).forEach(([key, value]) => {
      headers[key] = value;
    });
  }

  // Tự động thêm Content-Type: application/json nếu không phải FormData
  if (!(options?.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    cache: 'no-store',
    ...options,
    headers,
  });
  if (!response.ok) {
    throw new Error('Yêu cầu kết nối API thất bại');
  }
  return response.json();
};
