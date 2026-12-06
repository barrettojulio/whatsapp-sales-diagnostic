import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { zite } from './zite-db.server';

const LIST_ID = '901321666804';
const FIELDS = {
  nombre: 'cc2e79fe-7007-4e3e-abce-a2226d7ecacb',
  whatsapp: '0cc0e236-93d7-4b9a-9676-91ba3ed069df',
  correo: '82312fda-6064-4b48-87e4-9a968d4ce399',
  puntaje: '54ecd9c9-0815-4335-a926-b2960259d826',
  pago: '875f4766-88b1-41e8-8714-a11e10b14e92',
  reunion: 'b018a7b0-ce71-481f-a9ea-5b055c52e6ba',
};
export type BookingDetails = {
  start: string;
  expiresAt?: string;
  paymentMethod?: string;
  paid?: boolean;
  joinUrl?: string;
};

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const key = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['CLICKUP_CONNECTION_KEY'];
  if (!key || !connectionKey) throw new Error('Falta la conexión de ClickUp.');
  const response = await fetch(`https://connector-gateway.lovable.dev/clickup/api/v2/${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'X-Connection-Api-Key': connectionKey, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('ClickUp rechazó la solicitud', response.status, detail);
    throw new Error(`ClickUp no pudo sincronizar el lead (HTTP ${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

// Only called after the diagnostic session or CRM administrator has been validated.
// A persisted lease prevents simultaneous submissions from creating two tasks.
export async function syncLeadToClickUp(leadId: string, booking?: BookingDetails) {
  const leads = supabaseAdmin.from('diagnosticos_whatsapp');
  let claimed = false;
  try {
    if (booking) await zite.diagnosticosWhatsApp.update({ id: leadId, record: { clickupBookingDetails: booking } });
    const now = new Date().toISOString();
    const stale = new Date(Date.now() - 120000).toISOString();
    const { data: lock, error } = await leads.update({ clickup_sync_started_at: now })
      .eq('id', leadId).or(`clickup_sync_started_at.is.null,clickup_sync_started_at.lt.${stale}`)
      .select('id').maybeSingle();
    if (error) throw error;
    if (!lock) return { synced: false };
    claimed = true;
    const lead = await zite.diagnosticosWhatsApp.findOne({ id: leadId });
    if (!lead) throw new Error('Lead no encontrado.');
    const clientId = lead.clientes?.[0];
    const client = clientId ? await zite.clientes.findOne({ id: clientId }) : undefined;
    const details = lead.clickupBookingDetails as BookingDetails | undefined;
    const paid = details?.paid === true;
    const scheduled = !!lead.citaAgendada || paid;
    const marker = `Ecoss lead ID: ${leadId}`;
    const description = [
      marker,
      `Negocio: ${client?.negocio ?? '—'}`,
      `Nombre: ${lead.nombresCompletos ?? '—'}`,
      `WhatsApp: https://wa.me/${String(lead.whatsApp ?? '').replace(/\D/g, '')}`,
      `Correo: ${lead.correo ?? '—'}`,
      `Ciudad: ${lead.ciudad ?? '—'}`,
      `Origen: ${lead.origen ?? 'Diagnóstico comercial'}`,
      `Etapa de compra: ${lead.etapaDeCompra ?? '—'}/5`,
      '', 'Resumen', lead.resumenDelLead ?? '—',
      '', 'Diagnóstico', lead.diagnosticoPersonalizado ?? '—',
      '', 'Respuestas',
      ...['vendePorWhatsApp', 'tipoDeWhatsApp', 'comoMuestraProductos', 'gestionDeConversaciones', 'inversionEnPublicidad', 'disposicionAInvertir'].map(field => `${field}: ${lead[field] ?? '—'}`),
      '', `Reunión confirmada: ${scheduled ? 'Sí' : 'No'}`,
      ...(details ? [
        `${paid ? 'Cita confirmada' : 'Pre-reserva (no es cita confirmada)'}: ${details.start}`,
        ...(details.expiresAt ? [`Vence: ${details.expiresAt}`] : []),
        ...(details.paymentMethod ? [`Método de pago: ${details.paymentMethod}`] : []),
        ...(details.joinUrl ? [`Zoom: ${details.joinUrl}`] : []),
      ] : []),
      `Pago validado: ${paid ? 'Sí' : 'No'}`,
    ].join('\n');
    const fields = [
      { id: FIELDS.nombre, value: lead.nombresCompletos ?? '' },
      { id: FIELDS.whatsapp, value: lead.whatsApp ?? '' },
      ...(lead.correo ? [{ id: FIELDS.correo, value: lead.correo }] : []),
      { id: FIELDS.puntaje, value: Number(lead.etapaDeCompra ?? 0) },
      { id: FIELDS.pago, value: paid ? '2f20331c-432a-439d-b2db-381a6af1e795' : 'c0b5d5c9-c459-43bc-85b9-29dd9fc1f1f5' },
      { id: FIELDS.reunion, value: scheduled ? '577954c8-9bfc-45b1-8e65-9a5c72799293' : '42dceaf8-e3dd-46b4-9e45-d597fcf4bf6c' },
    ];
    let taskId = lead.clickupTaskId as string | undefined;
    if (!taskId) {
      // Recover an accepted creation whose response or database save was lost.
      for (let page = 0; page < 100; page++) {
        const result = await request<{ tasks: { id: string; description?: string }[]; last_page: boolean }>(`list/${LIST_ID}/task?include_closed=true&page=${page}`);
        taskId = result.tasks.find(task => task.description?.includes(marker))?.id;
        if (taskId || result.last_page || result.tasks.length < 100) break;
        if (page === 99) throw new Error('No se pudo comprobar si el lead ya existe en ClickUp.');
      }
    }
    const payload = { name: `${lead.nombresCompletos ?? 'Lead'} — ${client?.negocio ?? 'Diagnóstico comercial'}`, description };
    if (!taskId) {
      const task = await request<{ id: string }>(`list/${LIST_ID}/task`, 'POST', { ...payload, status: 'lead', custom_fields: fields, notify_all: true });
      if (!task.id) throw new Error('ClickUp no devolvió la tarea creada.');
      taskId = task.id;
      // Save identity before subsequent updates, so a failed field never duplicates the task.
      await zite.diagnosticosWhatsApp.update({ id: leadId, record: { clickupTaskId: taskId } });
    } else {
      await request(`task/${taskId}`, 'PUT', payload);
      for (const field of fields) await request(`task/${taskId}/field/${field.id}`, 'POST', { value: field.value });
      await zite.diagnosticosWhatsApp.update({ id: leadId, record: { clickupTaskId: taskId } });
    }
    await zite.diagnosticosWhatsApp.update({ id: leadId, record: { clickupSyncError: null } });
    return { synced: true };
  } catch (error) {
    console.error('Sincronización ClickUp pendiente', error instanceof Error ? error.message : 'Error desconocido');
    await zite.diagnosticosWhatsApp.update({ id: leadId, record: { clickupSyncError: 'Sincronización pendiente. Reintentar desde el CRM.' } }).catch(() => {});
    return { synced: false };
  } finally {
    if (claimed) await leads.update({ clickup_sync_started_at: null }).eq('id', leadId);
  }
}