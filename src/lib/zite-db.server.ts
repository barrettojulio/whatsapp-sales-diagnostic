// Server-only data layer that keeps the original Zite SDK shape (findOne/findAll/create/update/delete)
// on top of Lovable Cloud, so the ported business logic stays unchanged.
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { TABLES } from './zite-db.config';

type AnyRecord = Record<string, any>;
type TableKey = keyof typeof TABLES;

// Inverse links the original schema computed automatically.
const INVERSE: Partial<Record<TableKey, { field: string; from: TableKey; column: string; multiple: boolean; array: boolean }[]>> = {
  diagnosticosWhatsApp: [
    { field: 'clientes', from: 'clientes', column: 'leads_ids', multiple: true, array: true },
    { field: 'actividadLeads', from: 'actividadLeads', column: 'lead_ids', multiple: true, array: true },
    { field: 'sesionesDeDiagnostico', from: 'sesionesDeDiagnostico', column: 'lead_asociado_id', multiple: false, array: false },
  ],
};

function db(): any {
  return supabaseAdmin as any;
}

function toRow(key: TableKey, record: AnyRecord) {
  const cols = TABLES[key].cols as Record<string, string>;
  const row: AnyRecord = {};
  for (const [field, value] of Object.entries(record)) {
    const col = cols[field];
    if (!col || value === undefined) continue;
    if (col.endsWith('_ids')) row[col] = value == null ? [] : Array.isArray(value) ? value : [value];
    else if (col.endsWith('_id')) row[col] = Array.isArray(value) ? (value[0] ?? null) : value;
    else row[col] = value;
  }
  return row;
}

function fromRow(key: TableKey, row: AnyRecord): AnyRecord {
  const cols = TABLES[key].cols as Record<string, string>;
  const rec: AnyRecord = { id: row['id'] };
  for (const [field, col] of Object.entries(cols)) {
    const v = row[col];
    rec[field] = v === null ? undefined : v;
  }
  return rec;
}

async function attachInverse(key: TableKey, recs: AnyRecord[]) {
  const inv = INVERSE[key];
  if (!inv || recs.length === 0) return recs;
  const ids = recs.map((r) => r['id']);
  for (const link of inv) {
    const q = db().from(TABLES[link.from].table).select(`id, ${link.column}`);
    const { data, error } = link.array ? await q.overlaps(link.column, ids) : await q.in(link.column, ids);
    if (error) throw new Error(error.message);
    for (const r of recs) {
      const matches = (data ?? []).filter((row: AnyRecord) =>
        link.array ? (row[link.column] ?? []).includes(r['id']) : row[link.column] === r['id']).map((row: AnyRecord) => row['id']);
      r[link.field] = link.multiple ? matches : matches[0];
    }
  }
  return recs;
}

function table(key: TableKey) {
  const name = TABLES[key].table;
  return {
    async findOne({ id }: { id: string }): Promise<AnyRecord | undefined> {
      if (!id) return undefined;
      const { data, error } = await db().from(name).select('*').eq('id', id).maybeSingle();
      if (error) {
        if (error.code === '22P02') return undefined; // not a valid id
        throw new Error(error.message);
      }
      if (!data) return undefined;
      return (await attachInverse(key, [fromRow(key, data)]))[0];
    },
    async findAll(opts: { sort?: { field: string; direction: 'asc' | 'desc' }[]; limit?: number; offset?: number } = {}) {
      const limit = opts.limit ?? 100;
      const offset = opts.offset ?? 0;
      let q = db().from(name).select('*');
      const cols = TABLES[key].cols as Record<string, string>;
      for (const s of opts.sort ?? []) q = q.order(cols[s.field] ?? s.field, { ascending: s.direction === 'asc' });
      const records: AnyRecord[] = [];
      // The Data API caps one request at 1000 rows, so page through.
      for (let from = offset; from < offset + limit + 1; from += 1000) {
        const to = Math.min(from + 999, offset + limit);
        const { data, error } = await q.range(from, to);
        if (error) throw new Error(error.message);
        records.push(...(data ?? []));
        if ((data ?? []).length < to - from + 1) break;
      }
      const hasMore = records.length > limit;
      const page = records.slice(0, limit).map((r) => fromRow(key, r));
      return { records: await attachInverse(key, page), hasMore };
    },
    async create({ record }: { record: AnyRecord }) {
      const { data, error } = await db().from(name).insert(toRow(key, record)).select('*').single();
      if (error) throw new Error(error.message);
      return fromRow(key, data);
    },
    async update({ id, record }: { id: string; record: AnyRecord }) {
      const { data, error } = await db().from(name).update(toRow(key, record)).eq('id', id).select('*').single();
      if (error) throw new Error(error.message);
      return fromRow(key, data);
    },
    async delete({ id }: { id: string }) {
      const { error } = await db().from(name).delete().eq('id', id);
      if (error) throw new Error(error.message);
      return { success: true };
    },
  };
}

export const zite = {
  diagnosticosWhatsApp: table('diagnosticosWhatsApp'),
  sesionesDeDiagnostico: table('sesionesDeDiagnostico'),
  clientes: table('clientes'),
  actividadLeads: table('actividadLeads'),
};

export async function listLeadActivity(leadId: string) {
  const { data, error } = await db().from('actividad_leads').select('id, nota, tipo, fecha, autor')
    .contains('lead_ids', [leadId]).order('fecha', { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as AnyRecord[];
}


export async function hasLeadActivity(leadId: string, tipo: string, nota: string) {
  const { data, error } = await db().from('actividad_leads').select('id')
    .contains('lead_ids', [leadId]).eq('tipo', tipo).eq('nota', nota).limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  return !!data;
}
