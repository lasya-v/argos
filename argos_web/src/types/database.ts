export interface SosRequest {
  id: string;
  category: string;
  lat: number;
  lng: number;
  status: 'new' | 'dispatched' | 'resolved';
  source: 'app' | 'sms';
  notes?: string | null;
  assigned_team?: string | null;
  created_at: string;
}

export interface CitizenReport {
  id: string;
  category: string;
  description: string;
  photo_url?: string | null;
  lat?: number | null;
  lng?: number | null;
  status: 'open' | 'in_progress' | 'resolved';
  upvotes: number;
  created_at: string;
}

export interface Advisory {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  area: string;
  created_at: string;
}

export interface Shelter {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  capacity: number;
  occupied: number;
  status: 'open' | 'full';
  updated_at?: string;
}

export interface ReliefFund {
  id: string;
  type: 'donation' | 'expense';
  amount: number;
  category: string;
  area: string;
  description?: string | null;
  created_at: string;
}
