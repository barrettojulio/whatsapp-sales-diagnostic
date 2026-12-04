import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { zite } from '@/lib/zite-db.server';

export const addActivity = createServerFn({ method: 'POST' }).middleware([requireCrmAdmin])
  .inputValidator((d: unknown) => (z.object({ leadId: z.string(), tipo: z.string().max(50), nota: z.string().min(1).max(5000) })).parse(d))
  .handler(async ({ data: input, context }) => {
    await zite.actividadLeads.create({
      record: { lead: [input.leadId], tipo: input.tipo, nota: input.nota },
    });
    return { success: true };
  });
