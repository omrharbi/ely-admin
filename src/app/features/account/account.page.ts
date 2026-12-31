import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { Icon } from '../../shared/icon/icon';
import { ToastService } from '../../shared/ui/toast.service';
import { AccountApi } from './account.api';

const PASSWORD_ERRORS: Record<string, string> = {
  WRONG_PASSWORD: 'Le mot de passe actuel est incorrect.',
  SAME_PASSWORD: 'Le nouveau mot de passe doit être différent de l’actuel.',
};

function sameAsNew(group: AbstractControl): ValidationErrors | null {
  const next = group.get('newPassword')?.value;
  const confirm = group.get('confirm')?.value;
  return confirm && next !== confirm ? { mismatch: true } : null;
}

/** Any user: who am I, and change my password. */
@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule, Icon],
  templateUrl: './account.page.html',
  styleUrl: './account.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(AccountApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirm: ['', Validators.required],
    },
    { validators: sameAsNew },
  );
  protected readonly show = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected bad(name: 'currentPassword' | 'newPassword' | 'confirm'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected mismatch(): boolean {
    return this.form.hasError('mismatch') && this.form.controls.confirm.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.saving.set(true);
    this.serverError.set(null);
    this.api
      .changePassword(currentPassword, newPassword)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset();
          this.toast.ok('Mot de passe changé');
        },
        error: (err) => {
          this.saving.set(false);
          this.serverError.set(errorMessage(err, PASSWORD_ERRORS));
        },
      });
  }
}
