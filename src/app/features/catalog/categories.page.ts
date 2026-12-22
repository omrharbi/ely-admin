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
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/http/api-error';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { Category } from './catalog.models';
import { CATALOG_ERRORS } from './catalog.labels';
import { CategoryApi } from './category.api';

/** ADMIN: create, rename and delete categories. */
@Component({
  selector: 'app-categories-page',
  imports: [ReactiveFormsModule, RouterLink, Icon, ConfirmDialog],
  templateUrl: './categories.page.html',
  styleUrl: './categories.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage implements OnInit {
  private readonly api = inject(CategoryApi);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly addForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', Validators.maxLength(300)],
  });
  protected readonly adding = signal(false);
  protected readonly addError = signal<string | null>(null);

  protected readonly editingId = signal<string | null>(null);
  protected readonly editForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', Validators.maxLength(300)],
  });
  protected readonly savingEdit = signal(false);
  protected readonly editError = signal<string | null>(null);

  protected readonly toDelete = signal<Category | null>(null);
  protected readonly deleting = signal(false);

  ngOnInit(): void {
    this.reload();
  }

  protected add(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }
    this.adding.set(true);
    this.addError.set(null);
    const { name, description } = this.addForm.getRawValue();
    this.api
      .create({ name: name.trim(), description: description.trim() || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (c) => {
          this.adding.set(false);
          this.addForm.reset();
          this.categories.update((list) =>
            [...list, c].sort((a, b) => a.name.localeCompare(b.name)),
          );
          this.toast.ok(`Catégorie « ${c.name} » créée`);
        },
        error: (err) => {
          this.adding.set(false);
          this.addError.set(errorMessage(err, CATALOG_ERRORS));
        },
      });
  }

  protected startEdit(c: Category): void {
    this.editingId.set(c.id);
    this.editError.set(null);
    this.editForm.reset({ name: c.name, description: c.description ?? '' });
  }

  protected saveEdit(c: Category): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    this.savingEdit.set(true);
    const { name, description } = this.editForm.getRawValue();
    this.api
      .update(c.id, { name: name.trim(), description: description.trim() || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.savingEdit.set(false);
          this.editingId.set(null);
          this.categories.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
          this.toast.ok('Catégorie enregistrée');
        },
        error: (err) => {
          this.savingEdit.set(false);
          this.editError.set(errorMessage(err, CATALOG_ERRORS));
        },
      });
  }

  protected confirmDelete(): void {
    const c = this.toDelete();
    if (!c) return;
    this.deleting.set(true);
    this.api
      .delete(c.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.toDelete.set(null);
          this.categories.update((list) => list.filter((x) => x.id !== c.id));
          this.toast.ok(`Catégorie « ${c.name} » supprimée`);
        },
        error: (err) => {
          this.deleting.set(false);
          this.toDelete.set(null);
          this.toast.error(errorMessage(err, CATALOG_ERRORS));
        },
      });
  }

  private reload(): void {
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.categories.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
