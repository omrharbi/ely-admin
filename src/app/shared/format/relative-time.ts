import { Pipe, PipeTransform } from '@angular/core';

const DATE = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** "à l'instant", "il y a 5 min", "il y a 3 h", "hier à 14:20", then "12/12/2026". */
export function relativeTime(iso: string, now = Date.now()): string {
  const date = new Date(iso);
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) {
    return "à l'instant";
  }
  if (minutes < 60) {
    return `il y a ${minutes} min`;
  }
  if (minutes < 24 * 60) {
    return `il y a ${Math.floor(minutes / 60)} h`;
  }
  if (minutes < 48 * 60) {
    return `hier à ${TIME.format(date)}`;
  }
  return DATE.format(date);
}

@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    return iso ? relativeTime(iso) : '';
  }
}
