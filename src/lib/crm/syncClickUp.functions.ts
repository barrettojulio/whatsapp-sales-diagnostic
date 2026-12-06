import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { requireCrmAdmin } from '@/lib/crm-auth';
import { syncLeadToClickUp } from '@/lib/clickup.server';

export const syncClickUp = createServerFn({ method: 'POST' })
  .middleware([requireCrmAdmin])
  .inputValidator((input: unknown) => z.object({ leadId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => syncLeadToClickUp(data.leadId));