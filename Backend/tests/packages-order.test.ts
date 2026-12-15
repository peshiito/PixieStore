import { describe, expect, it } from 'vitest';
import { orderSchema } from '../src/modules/admin/packages-admin.routes.js';

describe('reordenar paquetes', () => {
  it('acepta la lista completa sin repetir', () => {
    expect(orderSchema.parse({ ids: ['572', '110', '341'] }).ids).toEqual(['572', '110', '341']);
  });

  it('rechaza repetidos, vacía o basura', () => {
    expect(() => orderSchema.parse({ ids: ['110', '110'] })).toThrow();
    expect(() => orderSchema.parse({ ids: [] })).toThrow();
    expect(() => orderSchema.parse({ ids: [110] })).toThrow();
    expect(() => orderSchema.parse({})).toThrow();
  });
});
