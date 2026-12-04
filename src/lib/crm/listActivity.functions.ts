import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { listLeadActivity } from '@/lib/zite-db.server';

export const listActivity = createServerFn({ method: 'GET' }).middleware([requireCrmAdmin])
  .inputValidator((d: unknown) => (z.object({ leadId: z.string().min(1) })).parse(d))
  .handler(async ({ data: input }) => {
    const rows = await listLeadActivity(input.leadId);
    return { items: rows.map((r) => ({
      id: String(r.id),
      nota: String(r.nota ?? ''),
      tipo: String(r.tipo ?? 'Nota'),
      fecha: String(r.fecha ?? ''),
      autor: String(r.autor ?? ''),
    })) };
  });

export type ListActivityOutputType = Awaited<ReturnType<typeof listActivity>>;
