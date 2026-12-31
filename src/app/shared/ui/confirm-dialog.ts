import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * Modal confirmation for a destructive action. The confirm button names the action
 * ("Supprimer la catégorie"); Escape or "Annuler" closes it.
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog
      #dialog
      (close)="cancel.emit()"
      (click)="onBackdrop($event)"
      aria-labelledby="confirm-title"
    >
      <h2 id="confirm-title">{{ heading() }}</h2>
      <p>{{ message() }}</p>
      <div class="actions">
        <button type="button" class="btn btn-secondary" (click)="dialog.close()">Annuler</button>
        <button
          type="button"
          class="btn btn-danger-solid"
          [disabled]="busy()"
          (click)="confirm.emit()"
        >
          {{ busy() ? 'Patientez…' : confirmLabel() }}
        </button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(420px, calc(100vw - 32px));
      padding: 22px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--ink);
      box-shadow: var(--shadow-lg);
      /* Can sit inside a table cell: don't inherit its nowrap / right alignment. */
      white-space: normal;
      text-align: start;
    }
    dialog::backdrop {
      background: rgb(17 19 23 / 45%);
    }
    h2 {
      font-size: 18px;
    }
    p {
      margin: 8px 0 20px;
      color: var(--muted);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly heading = input.required<string>();
  readonly message = input('');
  readonly confirmLabel = input('Supprimer');
  readonly busy = input(false);
  readonly confirm = output<void>();
  readonly cancel = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) {
        el.showModal();
      } else if (!this.open() && el.open) {
        el.close();
      }
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.dialog().nativeElement.close();
    }
  }
}
