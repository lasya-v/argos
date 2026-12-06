export const REPORT_STATUSES = [
  'NOT SOLVED',
  'SOLVED',
  'IN PROGRESS',
  'ESCALATION REQUIRED'
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type AlertSeverity = 'pre' | 'info' | 'warning' | 'critical';

export interface SosAlert {
  id: string;
  alert_type: string;
  message: string;
  severity: AlertSeverity;
  lat: number;
  lng: number;
  citizen_name: string | null;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export interface CitizenReport {
  id: string;
  citizen_name: string;
  citizen_handle: string | null;
  location_label: string | null;
  image_url: string;
  statement: string;
  status: ReportStatus;
  lat: number | null;
  lng: number | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FundAllocation {
  id: string;
  category_name: string;
  description: string;
  allocated_amount: number;
  color_hex: string;
  display_order: number;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
