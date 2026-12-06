import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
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

function mapFundRow(row: Record<string, unknown>): FundAllocation {
  return {
    id: String(row.id),
    category_name: String(row.category_name),
    description: String(row.description ?? ''),
    allocated_amount: Number(row.allocated_amount ?? 0),
    color_hex: String(row.color_hex),
    display_order: Number(row.display_order ?? 0),
    updated_by: row.updated_by ? String(row.updated_by) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at)
  };
}

export class SupabaseStore implements DataStore {
  readonly mode = 'supabase' as const;
  private client: SupabaseClient;
  private realtimeChannel?: RealtimeChannel;

  constructor(supabaseUrl: string, serviceRoleKey: string) {
    this.client = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }

  startRealtime(eventBus: EventBus): void {
    this.realtimeChannel = this.client
      .channel('argos-authority-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          eventBus.broadcast('alert:created', payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          eventBus.broadcast('alert:acknowledged', payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'citizen_reports' },
        (payload) => {
          eventBus.broadcast('report:created', payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'citizen_reports' },
        (payload) => {
          eventBus.broadcast('report:updated', payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fund_allocations' },
        (payload) => {
          eventBus.broadcast('fund:changed', {
            action: payload.eventType.toLowerCase(),
            fund: payload.new ?? payload.old
          });
        }
      )
      .subscribe();
  }

  async stopRealtime(): Promise<void> {
    if (this.realtimeChannel) {
      await this.client.removeChannel(this.realtimeChannel);
      this.realtimeChannel = undefined;
    }
  }

  async listAlerts(): Promise<SosAlert[]> {
    const { data, error } = await this.client
      .from('sos_alerts')
      .select('*')
      .order('acknowledged', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    return (data ?? []) as SosAlert[];
  }

  async createAlert(input: CreateAlertInput): Promise<SosAlert> {
    const { data, error } = await this.client
      .from('sos_alerts')
      .insert({
        alert_type: input.alert_type,
        message: input.message,
        severity: input.severity,
        lat: input.lat,
        lng: input.lng,
        citizen_name: input.citizen_name ?? null,
        acknowledged: false
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return data as SosAlert;
  }

  async acknowledgeAlert(id: string, authorityName: string): Promise<SosAlert | null> {
    const { data, error } = await this.client
      .from('sos_alerts')
      .update({
        acknowledged: true,
        acknowledged_by: authorityName,
        acknowledged_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    return (data as SosAlert | null) ?? null;
  }

  async listReports(statusFilter?: ReportStatus): Promise<CitizenReport[]> {
    let query = this.client
      .from('citizen_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    return (data ?? []) as CitizenReport[];
  }

  async updateReportStatus(
    id: string,
    status: ReportStatus,
    authorityName: string
  ): Promise<CitizenReport | null> {
    const { data, error } = await this.client
      .from('citizen_reports')
      .update({
        status,
        updated_by: authorityName,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    return (data as CitizenReport | null) ?? null;
  }

  async listFunds(): Promise<FundAllocation[]> {
    const { data, error } = await this.client
      .from('fund_allocations')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    return (data ?? []).map((row) => mapFundRow(row as Record<string, unknown>));
  }

  async createFund(input: CreateFundInput, authorityName: string): Promise<FundAllocation> {
    const existing = await this.listFunds();
    const maxOrder = existing.reduce((max, item) => Math.max(max, item.display_order), 0);

    const { data, error } = await this.client
      .from('fund_allocations')
      .insert({
        category_name: input.category_name.trim().toUpperCase(),
        description: input.description.trim(),
        allocated_amount: input.allocated_amount,
        color_hex: input.color_hex,
        display_order: maxOrder + 1,
        updated_by: authorityName,
        updated_at: new Date().toISOString()
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Fund category already exists');
      }
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return mapFundRow(data as Record<string, unknown>);
  }

  async updateFund(
    id: string,
    input: UpdateFundInput,
    authorityName: string
  ): Promise<FundAllocation | null> {
    const patch: Record<string, unknown> = {
      updated_by: authorityName,
      updated_at: new Date().toISOString()
    };
    if (input.category_name !== undefined) {
      patch.category_name = input.category_name.trim().toUpperCase();
    }
    if (input.description !== undefined) {
      patch.description = input.description.trim();
    }
    if (input.allocated_amount !== undefined) {
      patch.allocated_amount = input.allocated_amount;
    }
    if (input.color_hex !== undefined) {
      patch.color_hex = input.color_hex;
    }

    const { data, error } = await this.client
      .from('fund_allocations')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Fund category already exists');
      }
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    return data ? mapFundRow(data as Record<string, unknown>) : null;
  }

  async deleteFund(id: string, _authorityName: string): Promise<boolean> {
    const { data, error } = await this.client
      .from('fund_allocations')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
    return (data?.length ?? 0) > 0;
  }

  async writeAuditLog(entry: AuditLogInput): Promise<void> {
    const { error } = await this.client.from('audit_logs').insert({
      authority_name: entry.authority_name,
      action: entry.action,
      target_type: entry.target_type,
      target_id: entry.target_id ?? null,
      details: entry.details ?? {}
    });

    if (error) {
      console.error('[Argos Audit Error]', error.message);
    }
  }
}
