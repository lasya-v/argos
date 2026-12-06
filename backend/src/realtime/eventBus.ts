import type { Response } from 'express';

export interface RealtimeEvent {
  type:
    | 'connected'
    | 'alert:created'
    | 'alert:acknowledged'
    | 'report:created'
    | 'report:updated'
    | 'fund:changed';
  payload: unknown;
  timestamp: string;
}

export class EventBus {
  private clients = new Set<Response>();

  addClient(res: Response): void {
    this.clients.add(res);
    this.sendToClient(res, {
      type: 'connected',
      payload: { status: 'live' },
      timestamp: new Date().toISOString()
    });
  }

  removeClient(res: Response): void {
    this.clients.delete(res);
  }

  broadcast(type: RealtimeEvent['type'], payload: unknown): void {
    const event: RealtimeEvent = {
      type,
      payload,
      timestamp: new Date().toISOString()
    };
    for (const client of this.clients) {
      this.sendToClient(client, event);
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }

  private sendToClient(res: Response, event: RealtimeEvent): void {
    try {
      res.write(`event: ${event.type}\n`);
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch {
      this.clients.delete(res);
    }
  }
}
