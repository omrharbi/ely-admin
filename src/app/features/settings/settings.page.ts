import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/http/api-error';
import { parseMoney, toMoneyInput } from '../../shared/format/money';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { downloadBlob } from '../../shared/format/download-blob';
import { ToastService } from '../../shared/ui/toast.service';
import {
  backupFileName,
  SETTINGS_ERRORS,
  SettingsApi,
  SettingsRequest,
  ShopSettings,
} from './settings.api';

const MONEY = /^\s*\d[\d\s]*([.,]\d{1,2})?\s*$/;
const HTTPS = /^https:\/\/.+/;

/** ADMIN: shop identity (invoices, site), legal numbers, bank, site payments and delivery. */
@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, Icon, ConfirmDialog],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly settings = signal<ShopSettings | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly logoBusy = signal(false);
  protected readonly confirmLogo = signal(false);

  protected readonly backingUp = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    companyName: ['', [Validators.required, Validators.maxLength(160)]],
    phone: ['', Validators.maxLength(25)],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    address: ['', Validators.maxLength(300)],
    city: ['', Validators.maxLength(80)],
    openingHours: ['', Validators.maxLength(200)],
    whatsappNumber: ['', Validators.maxLength(25)],
    iceNumber: ['', Validators.pattern(/^\d{15}$/)],
    rcNumber: ['', Validators.maxLength(30)],
    taxIdNumber: ['', Validators.maxLength(30)],
    patenteNumber: ['', Validators.maxLength(30)],
    vatEnabled: [true],
    bankName: ['', Validators.maxLength(80)],
    bankRib: ['', Validators.pattern(/^[\d\s]{24,30}$/)],
    codEnabled: [true],
    transferEnabled: [false],
    whatsappEnabled: [false],
    deliveryFee: ['0', [Validators.required, Validators.pattern(MONEY)]],
    freeDeliveryFrom: ['', Validators.pattern(MONEY)],
    orderAlertEmail: ['', [Validators.email, Validators.maxLength(160)]],
    instagramUrl: ['', [Validators.pattern(HTTPS), Validators.maxLength(300)]],
    facebookUrl: ['', [Validators.pattern(HTTPS), Validators.maxLength(300)]],
  });

  ngOnInit(): void {
    this.api
      .get()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => this.fill(s),
        error: (err) => this.loadError.set(errorMessage(err)),
      });
  }

  protected bad(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set('Vérifiez les champs en rouge.');
      return;
    }
    const v = this.form.getRawValue();
    const text = (value: string) => value.trim() || null;
    const body: SettingsRequest = {
      companyName: v.companyName.trim(),
      phone: text(v.phone),
      email: text(v.email),
      address: text(v.address),
      city: text(v.city),
      openingHours: text(v.openingHours),
      whatsappNumber: text(v.whatsappNumber),
      iceNumber: text(v.iceNumber),
      rcNumber: text(v.rcNumber),
      taxIdNumber: text(v.taxIdNumber),
      patenteNumber: text(v.patenteNumber),
      vatEnabled: v.vatEnabled,
      bankName: text(v.bankName),
      bankRib: v.bankRib.replace(/\s/g, '') || null,
      codEnabled: v.codEnabled,
      transferEnabled: v.transferEnabled,
      whatsappEnabled: v.whatsappEnabled,
      deliveryFeeCents: parseMoney(v.deliveryFee) ?? 0,
      freeDeliveryFromCents: parseMoney(v.freeDeliveryFrom),
      orderAlertEmail: text(v.orderAlertEmail),
      instagramUrl: text(v.instagramUrl),
      facebookUrl: text(v.facebookUrl),
    };
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .update(body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.saving.set(false);
          this.fill(s);
          this.toast.ok('Paramètres enregistrés');
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(errorMessage(err, SETTINGS_ERRORS));
        },
      });
  }

  protected onLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.toast.error(SETTINGS_ERRORS['UNSUPPORTED_IMAGE_TYPE']);
      return;
    }
    this.logoBusy.set(true);
    this.api
      .uploadLogo(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.logoBusy.set(false);
          this.settings.set(s);
          this.toast.ok('Logo mis à jour');
        },
        error: (err) => {
          this.logoBusy.set(false);
          this.toast.error(errorMessage(err, SETTINGS_ERRORS));
        },
      });
  }

  protected deleteLogo(): void {
    this.logoBusy.set(true);
    this.api
      .deleteLogo()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.logoBusy.set(false);
          this.confirmLogo.set(false);
          this.settings.set(s);
          this.toast.ok('Logo supprimé');
        },
        error: (err) => {
          this.logoBusy.set(false);
          this.confirmLogo.set(false);
          this.toast.error(errorMessage(err, SETTINGS_ERRORS));
        },
      });
  }

  private fill(s: ShopSettings): void {
    this.settings.set(s);
    this.form.reset({
      companyName: s.companyName ?? '',
      phone: s.phone ?? '',
      email: s.email ?? '',
      address: s.address ?? '',
      city: s.city ?? '',
      openingHours: s.openingHours ?? '',
      whatsappNumber: s.whatsappNumber ?? '',
      iceNumber: s.iceNumber ?? '',
      rcNumber: s.rcNumber ?? '',
      taxIdNumber: s.taxIdNumber ?? '',
      patenteNumber: s.patenteNumber ?? '',
      vatEnabled: s.vatEnabled,
      bankName: s.bankName ?? '',
      bankRib: s.bankRib ?? '',
      codEnabled: s.codEnabled,
      transferEnabled: s.transferEnabled,
      whatsappEnabled: s.whatsappEnabled,
      deliveryFee: toMoneyInput(s.deliveryFeeCents),
      freeDeliveryFrom: toMoneyInput(s.freeDeliveryFromCents),
      orderAlertEmail: s.orderAlertEmail ?? '',
      instagramUrl: s.instagramUrl ?? '',
      facebookUrl: s.facebookUrl ?? '',
    });
  }

  protected backup(): void {
    this.backingUp.set(true);
    downloadBlob(
      this.api.backup(),
      backupFileName(),
      (err) => {
        this.backingUp.set(false);
        this.toast.error(
          err instanceof HttpErrorResponse && err.status === 503
            ? 'La sauvegarde n’a pas pu être faite sur le serveur. Réessayez plus tard.'
            : errorMessage(err),
        );
      },
      () => {
        this.backingUp.set(false);
        this.toast.ok('Sauvegarde téléchargée');
      },
    );
  }
}
