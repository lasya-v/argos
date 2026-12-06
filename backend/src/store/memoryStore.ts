import crypto from 'node:crypto';
import type { EventBus } from '../realtime/eventBus.js';
import type { DataStore } from './dataStore.js';
import type {
  AuditLogInput,
  CitizenReport,
  CreateAlertInput,
  CreateFundInput,
  FundAllocation,
  ReportStatus,
  SosAlert,
  UpdateFundInput
} from './types.js';

export class MemoryStore implements DataStore {
  readonly mode = 'memory' as const;
  private alerts: SosAlert[] = [];
  private reports: CitizenReport[] = [];
  private funds: FundAllocation[] = [];
  private auditLogs: Array<AuditLogInput & { id: string; created_at: string }> = [];
  private eventBus?: EventBus;

  constructor() {
    const now = new Date().toISOString();

    this.funds = [
      {
        id: crypto.randomUUID(),
        category_name: 'INFRASTRUCTURE',
        description:
          'Public infrastructure (parks, grounds, civic halls) and private infrastructure (offices, homes, structural repair).',
        allocated_amount: 4500000,
        color_hex: '#14243e',
        display_order: 1,
        updated_by: 'system_seed',
        created_at: now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        category_name: 'ROADS',
        description: 'Highways, normal roads, bridges, and arterial corridor repairs.',
        allocated_amount: 3200000,
        color_hex: '#398BCB',
        display_order: 2,
        updated_by: 'system_seed',
        created_at: now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        category_name: 'FOOD AND SHELTER',
        description:
          'Clean water, emergency food rations, and temporary shelter for homeless and crisis-affected citizens.',
        allocated_amount: 2800000,
        color_hex: '#287C78',
        display_order: 3,
        updated_by: 'system_seed',
        created_at: now,
        updated_at: now
      }
    ];

    this.alerts = [
      {
        id: crypto.randomUUID(),
        alert_type: 'URGENT ALERT',
        message:
          'HELP NEEDED: Flash flood water rising rapidly near Sector 4 underpass; 6 residents stranded on rooftop.',
        severity: 'critical',
        lat: 19.07609,
        lng: 72.877426,
        citizen_name: 'Aarav Mehta',
        acknowledged: false,
        acknowledged_by: null,
        acknowledged_at: null,
        created_at: now
      },
      {
        id: crypto.randomUUID(),
        alert_type: 'HELP NEEDED',
        message:
          'Power line down across main school lane, sparks visible near pedestrian crossing.',
        severity: 'warning',
        lat: 19.082198,
        lng: 72.84162,
        citizen_name: 'Priya Nair',
        acknowledged: false,
        acknowledged_by: null,
        acknowledged_at: null,
        created_at: now
      },
      {
        id: crypto.randomUUID(),
        alert_type: 'CRISIS ADVISORY',
        message:
          'Medical supply truck requesting clear corridor from North Depot to Relief Camp B.',
        severity: 'info',
        lat: 19.060692,
        lng: 72.836249,
        citizen_name: 'Relief Volunteer Unit 2',
        acknowledged: true,
        acknowledged_by: 'Dispatch Center',
        acknowledged_at: now,
        created_at: now
      }
    ];

    this.reports = [
      {
        id: crypto.randomUUID(),
        citizen_name: 'Rohan Kulkarni',
        citizen_handle: '@rohan_k',
        location_label: 'Ward 12 — Station Road',
        image_url:
          'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=80',
        statement:
          'Stormwater drain overflowed after heavy rain. Knee-deep water blocking ambulance access to the clinic.',
        status: 'NOT SOLVED',
        lat: 19.075984,
        lng: 72.877656,
        updated_by: null,
        created_at: now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        citizen_name: 'Meera Deshmukh',
        citizen_handle: '@meera_d',
        location_label: 'East Park Community Ground',
        image_url:
          'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=80',
        statement:
          'Temporary shelter tents and drinking water tankers have arrived, families are being registered now.',
        status: 'IN PROGRESS',
        lat: 19.089559,
        lng: 72.865614,
        updated_by: 'Zone Officer',
        created_at: now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        citizen_name: 'Vikram Joshi',
        citizen_handle: '@vikram_j',
        location_label: 'Highway Connector 9',
        image_url:
          'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=900&q=80',
        statement:
          'Major pothole and guardrail collapse near bridge entry. Needs state highway engineering clearance.',
        status: 'ESCALATION REQUIRED',
        lat: 19.10124,
        lng: 72.88512,
        updated_by: 'Field Unit 4',
        created_at: now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        citizen_name: 'Ananya Rao',
        citizen_handle: '@ananya_r',
        location_label: 'Central Civic Park',
        image_url:
          'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
        statement:
          'Fallen tree blocking the north gate has been cleared and street lights restored.',
        status: 'SOLVED',
        lat: 19.068112,
        lng: 72.85199,
        updated_by: 'Civic Works',
        created_at: now,
        updated_at: now
      }
    ];
  }

  startRealtime(eventBus: EventBus): void {
    this.eventBus = eventBus;
  }

  async listAlerts(): Promise<SosAlert[]> {
    return [...this.alerts].sort((a, b) => {
      if (a.acknowledged !== b.acknowledged) {
        return a.acknowledged ? 1 : -1;
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }

  async createAlert(input: CreateAlertInput): Promise<SosAlert> {
    const alert: SosAlert = {
      id: crypto.randomUUID(),
      alert_type: input.alert_type,
      message: input.message,
      severity: input.severity,
      lat: input.lat,
      lng: input.lng,
      citizen_name: input.citizen_name ?? null,
      acknowledged: false,
      acknowledged_by: null,
      acknowledged_at: null,
      created_at: new Date().toISOString()
    };
    this.alerts.unshift(alert);
    this.eventBus?.broadcast('alert:created', alert);
    return alert;
  }

  async acknowledgeAlert(id: string, authorityName: string): Promise<SosAlert | null> {
    const target = this.alerts.find((a) => a.id === id);
    if (!target) {
      return null;
    }
    target.acknowledged = true;
    target.acknowledged_by = authorityName;
    target.acknowledged_at = new Date().toISOString();
    this.eventBus?.broadcast('alert:acknowledged', target);
    return target;
  }

  async listReports(statusFilter?: ReportStatus): Promise<CitizenReport[]> {
    const list = statusFilter
      ? this.reports.filter((r) => r.status === statusFilter)
      : this.reports;
    return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async updateReportStatus(
    id: string,
    status: ReportStatus,
    authorityName: string
  ): Promise<CitizenReport | null> {
    const report = this.reports.find((r) => r.id === id);
    if (!report) {
      return null;
    }
    report.status = status;
    report.updated_by = authorityName;
    report.updated_at = new Date().toISOString();
    this.eventBus?.broadcast('report:updated', report);
    return report;
  }

  async listFunds(): Promise<FundAllocation[]> {
    return [...this.funds].sort((a, b) => a.display_order - b.display_order);
  }

  async createFund(input: CreateFundInput, authorityName: string): Promise<FundAllocation> {
    const normalized = input.category_name.trim().toUpperCase();
    if (this.funds.some((f) => f.category_name.toUpperCase() === normalized)) {
      throw new Error('Fund category already exists');
    }
    const now = new Date().toISOString();
    const maxOrder = this.funds.reduce((max, f) => Math.max(max, f.display_order), 0);
    const created: FundAllocation = {
      id: crypto.randomUUID(),
      category_name: normalized,
      description: input.description.trim(),
      allocated_amount: input.allocated_amount,
      color_hex: input.color_hex,
      display_order: maxOrder + 1,
      updated_by: authorityName,
      created_at: now,
      updated_at: now
    };
    this.funds.push(created);
    this.eventBus?.broadcast('fund:changed', { action: 'created', fund: created });
    return created;
  }

  async updateFund(
    id: string,
    input: UpdateFundInput,
    authorityName: string
  ): Promise<FundAllocation | null> {
    const fund = this.funds.find((f) => f.id === id);
    if (!fund) {
      return null;
    }
    if (input.category_name !== undefined) {
      const normalized = input.category_name.trim().toUpperCase();
      if (
        this.funds.some((f) => f.id !== id && f.category_name.toUpperCase() === normalized)
      ) {
        throw new Error('Fund category already exists');
      }
      fund.category_name = normalized;
    }
    if (input.description !== undefined) {
      fund.description = input.description.trim();
    }
    if (input.allocated_amount !== undefined) {
      fund.allocated_amount = input.allocated_amount;
    }
    if (input.color_hex !== undefined) {
      fund.color_hex = input.color_hex;
    }
    fund.updated_by = authorityName;
    fund.updated_at = new Date().toISOString();
    this.eventBus?.broadcast('fund:changed', { action: 'updated', fund });
    return fund;
  }

  async deleteFund(id: string, authorityName: string): Promise<boolean> {
    const index = this.funds.findIndex((f) => f.id === id);
    if (index === -1) {
      return false;
    }
    const [removed] = this.funds.splice(index, 1);
    this.eventBus?.broadcast('fund:changed', {
      action: 'deleted',
      id: removed.id,
      updated_by: authorityName
    });
    return true;
  }

  async writeAuditLog(entry: AuditLogInput): Promise<void> {
    this.auditLogs.push({
      ...entry,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    });
  }
}
