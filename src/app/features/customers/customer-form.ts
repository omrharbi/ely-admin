import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Customer, CustomerRequest } from './customers.models';

export function buildCustomerForm(fb: NonNullableFormBuilder) {
  return fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: [
      '',
      [Validators.required, Validators.maxLength(25), Validators.pattern(/^[+\d][\d\s.-]{5,}$/)],
    ],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    address: ['', Validators.maxLength(300)],
    note: ['', Validators.maxLength(500)],
  });
}

export type CustomerForm = ReturnType<typeof buildCustomerForm>;

export function fillCustomerForm(form: CustomerForm, c: Customer): void {
  form.reset({
    fullName: c.fullName,
    phone: c.phone,
    city: c.city ?? '',
    email: c.email ?? '',
    address: c.address ?? '',
    note: c.note ?? '',
  });
}

export function toCustomerRequest(form: CustomerForm): CustomerRequest {
  const v = form.getRawValue();
  return {
    fullName: v.fullName.trim(),
    phone: v.phone.trim(),
    city: v.city.trim(),
    email: v.email.trim() || null,
    address: v.address.trim() || null,
    note: v.note.trim() || null,
  };
}
