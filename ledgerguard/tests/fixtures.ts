import { test as base, expect, APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export class Payments {
  constructor(private api: APIRequestContext, readonly tenant: string) {}
  headers(user: string, role: string, key: string = randomUUID()) {
    return { 'x-tenant': this.tenant, 'x-user': user, 'x-role': role, 'idempotency-key': key };
  }
  create(amount = 250000, key?: string) {
    return this.api.post('/payments', { headers: this.headers('asha', 'maker', key), data: { amount } });
  }
  approve(id: string, user = 'ravi') {
    return this.api.post(`/payments/${id}/approve`, { headers: this.headers(user, 'checker') });
  }
  async get(path: string) {
    return (await this.api.get(`/payments/${path}`, { headers: this.headers('ravi', 'checker') })).json();
  }
}
export const test = base.extend<{ payments: Payments }>({
  payments: async ({ request }, use) => use(new Payments(request, randomUUID())),
});
export { expect };
