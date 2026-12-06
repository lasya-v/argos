import type { AppConfig } from '../config.js';
import type { EventBus } from '../realtime/eventBus.js';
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

export interface DataStore {
  readonly mode: 'supabase' | 'memory';

  listAlerts(): Promise<SosAlert[]>;
  createAlert(input: CreateAlertInput): Promise<SosAlert>;
  acknowledgeAlert(id: string, authorityName: string): Promise<SosAlert | null>;

  listReports(statusFilter?: ReportStatus): Promise<CitizenReport[]>;
  updateReportStatus(
    id: string,
    status: ReportStatus,
    authorityName: string
  ): Promise<CitizenReport | null>;

  listFunds(): Promise<FundAllocation[]>;
  createFund(input: CreateFundInput, authorityName: string): Promise<FundAllocation>;
  updateFund(
    id: string,
    input: UpdateFundInput,
    authorityName: string
  ): Promise<FundAllocation | null>;
  deleteFund(id: string, authorityName: string): Promise<boolean>;

  writeAuditLog(entry: AuditLogInput): Promise<void>;
  startRealtime?(eventBus: EventBus): void;
  stopRealtime?(): Promise<void>;
}

export async function createDataStore(config: AppConfig): Promise<DataStore> {
  if (config.storageMode === 'memory') {
    const { MemoryStore } = await import('./memoryStore.js');
    return new MemoryStore();
  }

  const { SupabaseStore } = await import('./supabaseStore.js');
  return new SupabaseStore(config.supabaseUrl!, config.supabaseServiceRoleKey!);
}
