import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorMessage } from '../../core/http/api-error';
import { formatCents } from '../../shared/format/money';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { ArchiveApi } from './archive.api';
import { archiveMessage, ArchiveType } from './archive.models';

/** "This customer has N sales…" from a CUSTOMER_HAS_ORDERS refusal, or null for any other error. */
function relatedQuestion(err: unknown): string | null {
  if (!(err instanceof HttpErrorResponse) || err.error?.code !== 'CUSTOMER_HAS_ORDERS') return null;
  const d = (err.error.details ?? {}) as Record<string, string>;
  const orders = Number(d['orders'] ?? 0);
  const delivered = Number(d['delivered'] ?? 0);
  const owed = Number(d['owedCents'] ?? 0);
  let text = `Ce client a ${orders} vente${orders > 1 ? 's' : ''}`;
  if (delivered > 0 && delivered !== orders)
    text += ` (dont ${delivered} livrée${delivered > 1 ? 's' : ''})`;
  text += '.';
  if (owed > 0) text += ` Il doit encore ${formatCents(owed)} MAD.`;
  return (
    text +
    ' Supprimer le client avec toutes ses ventes ? Elles partent aussi dans l’Archive et ne comptent plus' +
    ' dans les statistiques ni le crédit. Restaurer le client les fera revenir.'
  );
}

/**
 * "Supprimer" button used on every page: asks for confirmation, sends the item to the archive,
 * then emits (archived). icon = small trash button for table rows.
 */
@Component({
  selector: 'app-archive-button',
  imports: [Icon, ConfirmDialog],
  template: `
    @if (icon()) {
      <button
        type="button"
        class="btn btn-ghost btn-icon trash"
        [attr.aria-label]="'Supprimer ' + name()"
        title="Supprimer"
        (click)="open($event)"
      >
        <app-icon name="trash" [size]="16" />
      </button>
    } @else {
      <button type="button" class="btn btn-danger" (click)="open($event)">
        <app-icon name="trash" [size]="16" /> {{ label() }}
      </button>
    }
    <app-confirm-dialog
      [open]="asking()"
      [heading]="'Supprimer « ' + name() + ' » ?'"
      [message]="message()"
      [confirmLabel]="label()"
      [busy]="busy()"
      (confirm)="confirm(false)"
      (cancel)="asking.set(false)"
    />
    <app-confirm-dialog
      [open]="related() !== null"
      [heading]="'« ' + name() + ' » a des ventes'"
      [message]="related() ?? ''"
      confirmLabel="Supprimer avec ses ventes"
      [busy]="busy()"
      (confirm)="confirm(true)"
      (cancel)="related.set(null)"
    />
  `,
  styles: `
    :host {
      display: contents;
    }
    .trash:hover {
      color: var(--red);
    }
  `,
  // Inside clickable table rows: a click here must not open the row.
  host: { '(click)': '$event.stopPropagation()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArchiveButton {
  readonly type = input.required<ArchiveType>();
  readonly itemId = input.required<string>();
  /** Shown in the question: « Michelin Primacy 4 ». */
  readonly name = input.required<string>();
  /** Button text, also the confirm button: "Supprimer l'article". */
  readonly label = input('Supprimer');
  /** Start of the explanation: "L'article", "Ce client"… */
  readonly what = input('Cet élément');
  readonly icon = input(false);
  readonly archived = output<void>();

  private readonly api = inject(ArchiveApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly asking = signal(false);
  protected readonly busy = signal(false);
  /** Second question when the item has related data (a customer with sales). */
  protected readonly related = signal<string | null>(null);

  protected message(): string {
    return archiveMessage(this.what());
  }

  protected open(e: Event): void {
    e.stopPropagation();
    this.asking.set(true);
  }

  protected confirm(withRelated: boolean): void {
    this.busy.set(true);
    this.api
      .archive(this.type(), this.itemId(), withRelated)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.asking.set(false);
          this.related.set(null);
          this.toast.ok(
            withRelated
              ? `« ${this.name()} » et ses ventes déplacés dans l’Archive`
              : `« ${this.name()} » déplacé dans l’Archive`,
          );
          this.archived.emit();
        },
        error: (err: unknown) => {
          this.busy.set(false);
          this.asking.set(false);
          const question = relatedQuestion(err);
          if (question && !withRelated) {
            this.related.set(question);
          } else {
            this.related.set(null);
            this.toast.error(errorMessage(err));
          }
        },
      });
  }
}
