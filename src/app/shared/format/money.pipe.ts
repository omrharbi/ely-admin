import { Pipe, PipeTransform } from '@angular/core';
import { formatCents, formatCount } from './money';

/** {{ order.totalCents | money }} → "1 280,00" */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(cents: number | null | undefined): string {
    return cents == null ? '—' : formatCents(cents);
  }
}

/** {{ 1248 | count }} → "1 248" */
@Pipe({ name: 'count' })
export class CountPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value == null ? '—' : formatCount(value);
  }
}
