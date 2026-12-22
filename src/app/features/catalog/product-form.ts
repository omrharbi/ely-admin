import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';
import { parseMoney, toMoneyInput } from '../../shared/format/money';
import { Product, ProductRequest, ProductType, Season, TireSpec } from './catalog.models';

const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const MONEY = /^\s*\d[\d\s]*([.,]\d{1,2})?\s*$/;
const CLASS_AE = /^[A-Ea-e]$/;

/** Validators mirror the backend's (ProductRequest / TireSpecDto) so errors show before saving. */
export function buildProductForm(fb: NonNullableFormBuilder) {
  return fb.group({
    type: fb.control<ProductType>('TIRE'),
    brand: fb.control('', [Validators.required, Validators.maxLength(80)]),
    model: fb.control('', Validators.maxLength(120)),
    name: fb.control('', Validators.maxLength(200)),
    reference: fb.control('', [Validators.maxLength(60), Validators.pattern(REFERENCE)]),
    categoryId: fb.control(''),
    description: fb.control(''),
    active: fb.control(true),
    salePrice: fb.control('', [Validators.required, Validators.pattern(MONEY)]),
    saleVatRate: fb.control(20, [Validators.required, Validators.min(0), Validators.max(100)]),
    purchasePrice: fb.control('', Validators.pattern(MONEY)),
    purchaseVatRate: fb.control(20, [Validators.min(0), Validators.max(100)]),
    supplierId: fb.control(''),
    tire: fb.group({
      widthMm: fb.control<number | null>(null, [
        Validators.required,
        Validators.min(125),
        Validators.max(355),
      ]),
      aspectRatio: fb.control<number | null>(null, [
        Validators.required,
        Validators.min(25),
        Validators.max(85),
      ]),
      rimDiameterInch: fb.control<number | null>(null, [
        Validators.required,
        Validators.min(12),
        Validators.max(24),
      ]),
      loadIndex: fb.control<number | null>(null, [Validators.min(50), Validators.max(130)]),
      speedRating: fb.control('', Validators.pattern(/^[A-Za-z]{1,2}$/)),
      season: fb.control<Season | ''>(''),
      reinforced: fb.control(false),
      runflat: fb.control(false),
      fuelEfficiencyClass: fb.control('', Validators.pattern(CLASS_AE)),
      wetGripClass: fb.control('', Validators.pattern(CLASS_AE)),
      noiseDb: fb.control<number | null>(null, [Validators.min(50), Validators.max(90)]),
    }),
  });
}

export type ProductForm = ReturnType<typeof buildProductForm>;

/** The tire block only counts (and validates) for a tire; a non-tire needs a name. */
export function applyType(form: ProductForm, type: ProductType): void {
  const tire = form.controls.tire;
  const name = form.controls.name;
  if (type === 'TIRE') {
    tire.enable({ emitEvent: false });
    name.removeValidators(Validators.required);
  } else {
    tire.disable({ emitEvent: false });
    name.addValidators(Validators.required);
  }
  name.updateValueAndValidity({ emitEvent: false });
}

export function fillForm(form: ProductForm, p: Product): void {
  const t = p.tireSpec;
  form.reset({
    type: p.type,
    brand: p.brand,
    model: p.model ?? '',
    name: p.name,
    reference: p.reference ?? '',
    categoryId: p.category?.id ?? '',
    description: p.description ?? '',
    active: p.active,
    salePrice: toMoneyInput(p.salePriceCents),
    saleVatRate: p.saleVatRate,
    purchasePrice: toMoneyInput(p.purchasePriceCents),
    purchaseVatRate: p.purchaseVatRate ?? 20,
    supplierId: p.supplier?.id ?? '',
    tire: {
      widthMm: t?.widthMm ?? null,
      aspectRatio: t?.aspectRatio ?? null,
      rimDiameterInch: t?.rimDiameterInch ?? null,
      loadIndex: t?.loadIndex ?? null,
      speedRating: t?.speedRating ?? '',
      season: t?.season ?? '',
      reinforced: t?.reinforced ?? false,
      runflat: t?.runflat ?? false,
      fuelEfficiencyClass: t?.fuelEfficiencyClass ?? '',
      wetGripClass: t?.wetGripClass ?? '',
      noiseDb: t?.noiseDb ?? null,
    },
  });
  applyType(form, p.type);
}

/** Form → request body. isAdmin: purchase fields are sent only by an ADMIN (ignored otherwise). */
export function toRequest(form: ProductForm, isAdmin: boolean): ProductRequest {
  const v = form.getRawValue();
  const t = v.tire;
  const tireSpec: TireSpec | null =
    v.type === 'TIRE'
      ? {
          widthMm: Number(t.widthMm),
          aspectRatio: Number(t.aspectRatio),
          rimDiameterInch: Number(t.rimDiameterInch),
          loadIndex: t.loadIndex ?? null,
          speedRating: t.speedRating.trim().toUpperCase() || null,
          season: t.season || null,
          reinforced: t.reinforced,
          runflat: t.runflat,
          fuelEfficiencyClass: t.fuelEfficiencyClass.trim().toUpperCase() || null,
          wetGripClass: t.wetGripClass.trim().toUpperCase() || null,
          noiseDb: t.noiseDb ?? null,
        }
      : null;
  return {
    type: v.type,
    brand: v.brand.trim(),
    model: v.model.trim() || null,
    name: v.name.trim() || null,
    description: v.description.trim() || null,
    salePriceCents: parseMoney(v.salePrice) ?? 0,
    saleVatRate: Number(v.saleVatRate),
    purchasePriceCents: isAdmin ? parseMoney(v.purchasePrice) : null,
    purchaseVatRate: isAdmin ? Number(v.purchaseVatRate) : null,
    supplierId: isAdmin ? v.supplierId || null : null,
    active: v.active,
    tireSpec,
    reference: v.reference.trim() || null,
    categoryId: v.categoryId || null,
  };
}

/** true when the control should show its error: after the user left it, or after Save. */
export function showError(control: FormControl | FormGroup): boolean {
  return control.invalid && control.touched;
}
