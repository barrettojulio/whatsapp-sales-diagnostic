import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { zite } from '@/lib/zite-db.server';

export const listActivity = createServerFn({ method: 'GET' }).middleware([requireCrmAdmin])
  .inputValidator((d: unknown) => (z.object({ leadId: z.string() })).parse(d))
  .handler(async ({ data: input }) => {
    const { rows } = await zite.sql({
      query: `SELECT a."id", a."nota", a."tipo", a."fecha", COALESCE(u."name", u."email", '') AS autor
        FROM "ActividadLeads" a
        JOIN "ActividadLeadsDiagnosticosWhatsApp" l ON l."actividadLeadsId" = a.id
        LEFT JOIN "ziteUsers" u ON u.id = a.created_by
        WHERE l."diagnosticosWhatsAppId" = $1 ORDER BY a."fecha" DESC LIMIT 200`,
      params: [input.leadId],
    });
    return { items: rows.map((r) => ({ id: String(r.id), nota: String(r.nota ?? ''), tipo: String(r.tipo ?? 'Nota'), fecha: String(r.fecha ?? ''), autor: String(r.autor ?? '') })) };
  });

export type ListActivityOutputType = Awaited<ReturnType<typeof listActivity>>;
