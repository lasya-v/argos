export type SosStatus = 'new' | 'dispatched' | 'resolved';
export type SosSource = 'app' | 'sms';

export interface SosRequest {
  id: string;
  category: string;
  lat: number | null;
  lng: number | null;
  status: SosStatus;
  source: SosSource;
  notes: string | null;
  assigned_team: string | null;
  created_at: string;
}

export type ReportStatus = 'open' | 'in_progress' | 'resolved';

export interface CitizenReport {
  id: string;
  category: string;
  description: string;
  photo_url: string | null;
  lat: number | null;
  lng: number | null;
  status: ReportStatus;
  upvotes: number;
  created_at: string;
}

export type AdvisorySeverity = 'info' | 'warning' | 'critical';

export interface Advisory {
  id: string;
  title: string;
  message: string;
  severity: AdvisorySeverity;
  area: string;
  created_at: string;
}

export type ShelterStatus = 'open' | 'full';

export interface Shelter {
  id: string;
  name: string;
  area: string;
  lat: number | null;
  lng: number | null;
  capacity: number;
  occupied: number;
  status: ShelterStatus;
  updated_at: string;
}

export type FundTransactionType = 'donation' | 'expense';

export interface ReliefFund {
  id: string;
  type: FundTransactionType;
  amount: number;
  category: string;
  area: string | null;
  description: string | null;
  created_at: string;
}
