import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { buildCustomerForm, toCustomerRequest } from './customer-form';
import { CustomersApi } from './customers.api';

describe('customer form', () => {
  it('needs a name, a phone and a city; trims and empties to null', () => {
    const form = buildCustomerForm(TestBed.inject(NonNullableFormBuilder));
    expect(form.valid).toBe(false);
    form.patchValue({ fullName: ' Karim ', phone: '0661234567', city: 'Rabat', email: '' });
    expect(form.valid).toBe(true);
    expect(toCustomerRequest(form)).toEqual({
      fullName: 'Karim',
      phone: '0661234567',
      city: 'Rabat',
      email: null,
      address: null,
      note: null,
    });
    form.controls.phone.setValue('abc');
    expect(form.controls.phone.valid).toBe(false);
  });
});

describe('CustomersApi', () => {
  it('asks the credit list for late payers only', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(CustomersApi).credit({ overdueOnly: true, q: 'Atlas' }).subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne(
      (r) => r.url === '/api/admin/credit',
    );
    expect(req.request.params.get('overdueOnly')).toBe('true');
    expect(req.request.params.get('q')).toBe('Atlas');
  });
});
