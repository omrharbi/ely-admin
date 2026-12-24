import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { CustomerForm } from './customer-form';

/** The customer fields, shared by "new customer" and "edit customer". */
@Component({
  selector: 'app-customer-fields',
  imports: [ReactiveFormsModule],
  template: `
    <div class="grid" [formGroup]="form()">
      <div class="field">
        <label [for]="prefix() + 'name'">Nom complet *</label>
        <input
          [id]="prefix() + 'name'"
          class="input"
          formControlName="fullName"
          placeholder="ex. Karim Bennani"
          [class.invalid]="bad('fullName')"
        />
        @if (bad('fullName')) {
          <span class="error">Saisissez le nom.</span>
        }
      </div>
      <div class="field">
        <label [for]="prefix() + 'phone'">Téléphone *</label>
        <input
          [id]="prefix() + 'phone'"
          class="input"
          type="tel"
          formControlName="phone"
          placeholder="ex. 0661 23 45 67"
          [class.invalid]="bad('phone')"
        />
        @if (bad('phone')) {
          <span class="error">Saisissez un numéro valide.</span>
        }
      </div>
      <div class="field">
        <label [for]="prefix() + 'city'">Ville *</label>
        <input
          [id]="prefix() + 'city'"
          class="input"
          formControlName="city"
          placeholder="ex. Oujda"
          [class.invalid]="bad('city')"
        />
        @if (bad('city')) {
          <span class="error">Saisissez la ville.</span>
        }
      </div>
      <div class="field">
        <label [for]="prefix() + 'email'">E-mail</label>
        <input
          [id]="prefix() + 'email'"
          class="input"
          type="email"
          formControlName="email"
          placeholder="Optionnel"
          [class.invalid]="bad('email')"
        />
        @if (bad('email')) {
          <span class="error">E-mail non valide.</span>
        }
      </div>
      <div class="field wide">
        <label [for]="prefix() + 'address'">Adresse</label>
        <input
          [id]="prefix() + 'address'"
          class="input"
          formControlName="address"
          placeholder="Optionnelle"
        />
      </div>
      <div class="field wide">
        <label [for]="prefix() + 'note'">Note interne</label>
        <textarea
          [id]="prefix() + 'note'"
          class="input textarea"
          formControlName="note"
          placeholder="ex. Garage partenaire, paie en fin de mois"
        ></textarea>
      </div>
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: start;
    }
    .wide {
      grid-column: 1 / -1;
    }
    .error {
      color: var(--red);
      font-size: 12px;
    }
    .textarea {
      min-height: 72px;
    }
    @media (max-width: 560px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerFields {
  readonly form = input.required<CustomerForm>();
  readonly prefix = input('c-');

  protected bad(name: keyof CustomerForm['controls']): boolean {
    const c = this.form().controls[name];
    return c.invalid && c.touched;
  }
}
