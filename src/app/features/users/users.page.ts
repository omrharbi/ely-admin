import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ArchiveButton } from '../archive/archive-button';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Role } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage } from '../../core/http/api-error';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { Drawer } from '../../shared/ui/drawer';
import { ToastService } from '../../shared/ui/toast.service';
import { AppUser, USER_ERRORS, UsersApi } from './users.api';

/** ADMIN: who can sign in to this admin, and with which role. */
@Component({
  selector: 'app-users-page',
  imports: [ReactiveFormsModule, Icon, Drawer, RelativeTimePipe, ArchiveButton],
  templateUrl: './users.page.html',
  styleUrl: './users.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage implements OnInit {
  private readonly api = inject(UsersApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly users = signal<AppUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly editing = signal<AppUser | 'new' | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    role: ['SELLER' as Role],
    active: [true],
    password: ['', [Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly showPassword = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  ngOnInit(): void {
    this.reload();
  }

  protected onArchived(id: string): void {
    this.editing.set(null);
    this.users.update((list) => list.filter((x) => x.id !== id));
  }

  protected isMe(u: AppUser): boolean {
    return u.id === this.auth.user()?.id;
  }

  protected open(u: AppUser | 'new'): void {
    this.saveError.set(null);
    this.showPassword.set(false);
    const pwd = this.form.controls.password;
    if (u === 'new') {
      this.form.reset({ fullName: '', email: '', role: 'SELLER', active: true, password: '' });
      this.form.controls.email.enable();
      pwd.addValidators(Validators.required);
    } else {
      this.form.reset({
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        active: u.active,
        password: '',
      });
      this.form.controls.email.disable();
      pwd.removeValidators(Validators.required);
    }
    pwd.updateValueAndValidity();
    // Own account: role and "active" are locked (the backend refuses it anyway).
    if (u !== 'new' && this.isMe(u)) {
      this.form.controls.active.disable();
    } else {
      this.form.controls.active.enable();
    }
    this.editing.set(u);
  }

  protected bad(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const current = this.editing();
    const call =
      current === 'new'
        ? this.api.create({
            email: v.email.trim(),
            fullName: v.fullName.trim(),
            password: v.password,
            role: v.role,
          })
        : this.api.update(current!.id, {
            fullName: v.fullName.trim(),
            role: v.role,
            active: v.active,
            password: v.password || null,
          });
    this.saving.set(true);
    this.saveError.set(null);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (u) => {
        this.saving.set(false);
        this.editing.set(null);
        this.toast.ok(current === 'new' ? `Compte de ${u.fullName} créé` : 'Compte enregistré');
        this.reload();
      },
      error: (err) => {
        this.saving.set(false);
        this.saveError.set(errorMessage(err, USER_ERRORS));
      },
    });
  }

  private reload(): void {
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.users.set(
            [...list].sort(
              (a, b) => Number(b.active) - Number(a.active) || a.fullName.localeCompare(b.fullName),
            ),
          );
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
