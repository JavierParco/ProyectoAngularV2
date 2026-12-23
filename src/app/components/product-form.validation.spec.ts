import { Product } from '../models/product.model';
import { validateProduct, validateProductFields } from './product-form.validation';

describe('validateProduct', () => {
  const validProduct: Product = {
    id: 'P001',
    nombre: 'Producto válido',
    description: 'Descripción válida del producto',
    logo: 'https://example.com/logo.png',
    fechaLib: '2099-12-17',
    fechaRev: '2100-12-17'
  };

  it('accepts a valid product', () => {
    expect(validateProduct(validProduct)).toEqual({});
  });

  it('only requires date values during basic form readiness checks', () => {
    expect(validateProductFields({
      ...validProduct,
      fechaLib: '2000-01-01',
      fechaRev: '2001-02-02'
    })).toEqual({});
    expect(validateProductFields({ ...validProduct, fechaLib: '' }).fechaLib).toContain('obligatoria');
  });

  it('rejects invalid text lengths, missing logo, and duplicate IDs', () => {
    const invalidProduct: Product = {
      ...validProduct,
      id: 'P1',
      nombre: 'Test',
      description: 'Corto',
      logo: ' '
    };

    const errors = validateProduct(invalidProduct, ['P1']);

    expect(errors.id).toContain('entre 3 y 10');
    expect(errors.nombre).toContain('entre 5 y 100');
    expect(errors.description).toContain('entre 10 y 200');
    expect(errors.logo).toContain('obligatoria');
  });

  it('rejects duplicate IDs when the rest of the product is valid', () => {
    expect(validateProduct(validProduct, ['P001']).id).toContain('Ya existe');
  });

  it('accepts maximum lengths and rejects values beyond them', () => {
    const atMaximumLengths: Product = {
      ...validProduct,
      id: 'P'.repeat(10),
      nombre: 'N'.repeat(100),
      description: 'D'.repeat(200)
    };
    expect(validateProduct(atMaximumLengths)).toEqual({});

    const overMaximumLengths = validateProduct({
      ...atMaximumLengths,
      id: 'P'.repeat(11),
      nombre: 'N'.repeat(101),
      description: 'D'.repeat(201)
    });
    expect(overMaximumLengths.id).toContain('entre 3 y 10');
    expect(overMaximumLengths.nombre).toContain('entre 5 y 100');
    expect(overMaximumLengths.description).toContain('entre 10 y 200');
  });

  it('rejects malformed, impossible, and past dates', () => {
    const errors = validateProduct({
      ...validProduct,
      fechaLib: 'not-a-date',
      fechaRev: '2100-13-01'
    });

    expect(errors.fechaLib).toContain('válida');
    expect(errors.fechaRev).toContain('válida');
    expect(validateProduct({ ...validProduct, fechaLib: '2026-02-30' }).fechaLib).toContain('válida');
    expect(validateProduct({ ...validProduct, fechaLib: '2000-01-01' }).fechaLib).toContain('hoy');
  });

  it('requires the review date to be exactly one year after release', () => {
    const errors = validateProduct({ ...validProduct, fechaRev: '2100-12-18' });
    expect(errors.fechaRev).toContain('exactamente un año');
  });

  it('clamps a leap-day release anniversary to the last day of February', () => {
    const leapDayProduct: Product = {
      ...validProduct,
      fechaLib: '2096-02-29',
      fechaRev: '2097-02-28'
    };

    expect(validateProduct(leapDayProduct).fechaRev).toBeUndefined();
    expect(validateProduct({ ...leapDayProduct, fechaRev: '2097-03-01' }).fechaRev)
      .toContain('exactamente un año');
  });
});
