import { createFileRoute } from '@tanstack/react-router';
import CrmApp from '@/crm/CrmApp';
import { assertCrmAccess } from '@/lib/crm-auth';

export const Route = createFileRoute('/crm')({
  beforeLoad: async () => {
    await assertCrmAccess();
  },
  component: CrmApp,
});
