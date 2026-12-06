import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const row: Record<string, any> = {};
  const query: any = { update: vi.fn(), eq: vi.fn(), or: vi.fn(), select: vi.fn(), maybeSingle: vi.fn() };
  return { row, query, findOne: vi.fn(), update: vi.fn() };
});
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: () => mocks.query } }));
vi.mock('@/lib/zite-db.server', () => ({ zite: {
  diagnosticosWhatsApp: { findOne: mocks.findOne, update: mocks.update },
  clientes: { findOne: vi.fn() },
} }));
import { syncLeadToClickUp } from '@/lib/clickup.server';

describe('ClickUp lead synchronization', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mocks.row).forEach(key => delete mocks.row[key]);
    Object.assign(mocks.row, { id: 'lead-1', nombresCompletos: 'Cliente Prueba', whatsApp: '+593999000001', etapaDeCompra: 4 });
    mocks.findOne.mockImplementation(async () => mocks.row);
    mocks.update.mockImplementation(async ({ record }) => Object.assign(mocks.row, record));
    for (const method of ['update', 'eq', 'or', 'select']) mocks.query[method].mockReturnValue(mocks.query);
    mocks.query.maybeSingle.mockResolvedValue({ data: { id: 'lead-1' }, error: null });
    vi.stubEnv('LOVABLE_API_KEY', 'test'); vi.stubEnv('CLICKUP_CONNECTION_KEY', 'test');
    fetchMock = vi.fn(async (_url, init) => new Response(JSON.stringify(init?.method === 'POST' ? { id: 'task-1' } : { tasks: [], last_page: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
  });
  it('creates the lead in Ventas, even without email, with the WhatsApp and stage', async () => {
    expect(await syncLeadToClickUp('lead-1')).toEqual({ synced: true });
    const call = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith('/list/901321666804/task') && init?.method === 'POST');
    const body = JSON.parse(call?.[1]?.body ?? '{}');
    expect(body.status).toBe('lead');
    expect(body.custom_fields).toContainEqual({ id: '0cc0e236-93d7-4b9a-9676-91ba3ed069df', value: '+593999000001' });
    expect(body.custom_fields).toContainEqual({ id: '54ecd9c9-0815-4335-a926-b2960259d826', value: 4 });
    expect(mocks.row.clickupTaskId).toBe('task-1');
  });
  it('updates the same task on retry instead of creating another', async () => {
    await syncLeadToClickUp('lead-1');
    await syncLeadToClickUp('lead-1');
    expect(fetchMock.mock.calls.filter(([url, init]) => String(url).endsWith('/list/901321666804/task') && init?.method === 'POST')).toHaveLength(1);
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/task/task-1') && init?.method === 'PUT')).toBe(true);
  });
  it('a pre-reservation is not marked as a confirmed meeting or payment', async () => {
    await syncLeadToClickUp('lead-1', { start: '2026-12-08T15:00:00Z', expiresAt: '2026-12-08T14:00:00Z' });
    const body = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body ?? '{}');
    expect(body.custom_fields).toContainEqual({ id: 'b018a7b0-ce71-481f-a9ea-5b055c52e6ba', value: '42dceaf8-e3dd-46b4-9e45-d597fcf4bf6c' });
    expect(body.custom_fields).toContainEqual({ id: '875f4766-88b1-41e8-8714-a11e10b14e92', value: 'c0b5d5c9-c459-43bc-85b9-29dd9fc1f1f5' });
  });
  it('confirmed payment marks the meeting and payment as Yes and includes Zoom', async () => {
    await syncLeadToClickUp('lead-1', { start: '2026-12-08T15:00:00Z', paid: true, joinUrl: 'https://zoom.us/j/123456' });
    const body = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body ?? '{}');
    expect(body.custom_fields).toContainEqual({ id: 'b018a7b0-ce71-481f-a9ea-5b055c52e6ba', value: '577954c8-9bfc-45b1-8e65-9a5c72799293' });
    expect(body.custom_fields).toContainEqual({ id: '875f4766-88b1-41e8-8714-a11e10b14e92', value: '2f20331c-432a-439d-b2db-381a6af1e795' });
    expect(body.description).toContain('https://zoom.us/j/123456');
  });
  it('preserves the lead and records a recoverable provider failure', async () => {
    fetchMock.mockResolvedValue(new Response('Unavailable', { status: 503 }));
    expect(await syncLeadToClickUp('lead-1')).toEqual({ synced: false });
    expect(mocks.row.id).toBe('lead-1');
    expect(mocks.row.clickupSyncError).toContain('pendiente');
  });
  it('does not create a duplicate when another synchronization holds the lease', async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await syncLeadToClickUp('lead-1')).toEqual({ synced: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('recovers a previously created task if saving its identity failed', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ tasks: [{ id: 'recovered', description: 'Ecoss lead ID: lead-1' }], last_page: true })));
    await syncLeadToClickUp('lead-1');
    expect(mocks.row.clickupTaskId).toBe('recovered');
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/list/901321666804/task') && init?.method === 'POST')).toBe(false);
  });
});