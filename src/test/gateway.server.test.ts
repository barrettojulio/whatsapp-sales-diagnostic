import { describe, expect, it } from 'vitest';
import { GatewayHttpError } from '@/lib/gateway.server';

describe('GatewayHttpError', () => {
  it('does not expose the provider response body', () => {
    const error = new GatewayHttpError(403);

    expect(error.message).toBe('Provider request failed [403]');
    expect(error.response.status).toBe(403);
  });
});
