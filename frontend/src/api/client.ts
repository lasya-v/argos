import type {
  CitizenReport,
  FundAllocation,
  ReportStatus,
  SosAlert
} from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) {
        message = errBody.error;
      }
    } catch {
      // ignore non-JSON error bodies
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  listAlerts() {
    return request<{ alerts: SosAlert[] }>('/api/alerts');
  },

  acknowledgeAlert(id: string) {
    return request<{ alert: SosAlert }>(`/api/alerts/${encodeURIComponent(id)}/acknowledge`, {
      method: 'POST'
    });
  },

  simulateAlert(payload: {
    alert_type: string;
    message: string;
    severity: 'pre' | 'info' | 'warning' | 'critical';
    lat: number;
    lng: number;
    citizen_name?: string;
  }) {
    return request<{ alert: SosAlert }>('/api/alerts/simulate', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  listReports(status?: ReportStatus | 'ALL') {
    const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    return request<{ reports: CitizenReport[] }>(`/api/reports${query}`);
  },

  updateReportStatus(id: string, status: ReportStatus) {
    return request<{ report: CitizenReport }>(`/api/reports/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  listFunds() {
    return request<{ funds: FundAllocation[] }>('/api/funds');
  },

  createFund(payload: {
    category_name: string;
    description: string;
    allocated_amount: number;
    color_hex: string;
  }) {
    return request<{ fund: FundAllocation }>('/api/funds', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateFund(
    id: string,
    payload: {
      category_name?: string;
      description?: string;
      allocated_amount?: number;
      color_hex?: string;
    }
  ) {
    return request<{ fund: FundAllocation }>(`/api/funds/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  deleteFund(id: string) {
    return request<{ ok: boolean }>(`/api/funds/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
};
