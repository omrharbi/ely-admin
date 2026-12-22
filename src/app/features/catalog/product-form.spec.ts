import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { parseMoney, toMoneyInput } from '../../shared/format/money';
import { applyType, buildProductForm, toRequest } from './product-form';
import { toFormData } from './product.api';

const form = () => buildProductForm(TestBed.inject(NonNullableFormBuilder));

describe('money input', () => {
  it('reads what people type', () => {
    expect(parseMoney('1280')).toBe(128000);
    expect(parseMoney('1 280,50')).toBe(128050);
    expect(parseMoney('1280.5')).toBe(128050);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('12,345')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(toMoneyInput(128050)).toBe('1280,50');
  });
});

describe('product form', () => {
  it('needs the dimensions for a tire, a name for anything else', () => {
    const f = form();
    applyType(f, 'TIRE');
    f.patchValue({ brand: 'Michelin', salePrice: '950' });
    expect(f.valid).toBe(false);
    f.controls.tire.patchValue({ widthMm: 205, aspectRatio: 55, rimDiameterInch: 16 });
    expect(f.valid).toBe(true);

    f.controls.type.setValue('OIL');
    applyType(f, 'OIL');
    expect(f.controls.name.hasError('required')).toBe(true);
    f.controls.name.setValue('Castrol Edge 5W30 5L');
    expect(f.valid).toBe(true);
  });

  it('builds the request (cents, upper-case classes, no purchase data for a seller)', () => {
    const f = form();
    applyType(f, 'TIRE');
    f.patchValue({
      brand: ' Michelin ',
      salePrice: '950,00',
      purchasePrice: '620',
      supplierId: 's1',
      tire: {
        widthMm: 205,
        aspectRatio: 55,
        rimDiameterInch: 16,
        speedRating: 'v',
        wetGripClass: 'a',
      },
    });
    const admin = toRequest(f, true);
    expect(admin.brand).toBe('Michelin');
    expect(admin.salePriceCents).toBe(95000);
    expect(admin.purchasePriceCents).toBe(62000);
    expect(admin.tireSpec?.speedRating).toBe('V');
    expect(admin.tireSpec?.wetGripClass).toBe('A');
    expect(admin.name).toBeNull();

    const seller = toRequest(f, false);
    expect(seller.purchasePriceCents).toBeNull();
    expect(seller.supplierId).toBeNull();
  });

  it('sends nested tire fields the way Spring reads a multipart form', () => {
    const f = form();
    applyType(f, 'TIRE');
    f.patchValue({
      brand: 'Michelin',
      salePrice: '950',
      tire: { widthMm: 205, aspectRatio: 55, rimDiameterInch: 16 },
    });
    const data = toFormData(toRequest(f, true));
    expect(data.get('tireSpec.widthMm')).toBe('205');
    expect(data.get('salePriceCents')).toBe('95000');
    expect(data.has('model')).toBe(false);
  });
});
