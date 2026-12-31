import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorMessage } from '../../core/http/api-error';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { ArchiveApi } from './archive.api';
import { archiveMessage, ArchiveType } from './archive.models';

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
      (confirm)="confirm()"
      (cancel)="asking.set(false)"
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

  protected message(): string {
    return archiveMessage(this.what());
  }

  protected open(e: Event): void {
    e.stopPropagation();
    this.asking.set(true);
  }

  protected confirm(): void {
    this.busy.set(true);
    this.api
      .archive(this.type(), this.itemId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.asking.set(false);
          this.toast.ok(`« ${this.name()} » déplacé dans l’Archive`);
          this.archived.emit();
        },
        error: (err) => {
          this.busy.set(false);
          this.asking.set(false);
          this.toast.error(errorMessage(err));
        },
      });
  }
}
