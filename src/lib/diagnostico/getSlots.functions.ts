import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { freeSlots } from '@/lib/calendar.server';

export const getSlots = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => (z.object({})).parse(d))
  .handler(async () => {
    const { slots, allSlots } = await freeSlots();
    return { slots, allSlots };
  });
