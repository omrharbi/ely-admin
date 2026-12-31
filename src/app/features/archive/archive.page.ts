import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { errorMessage } from '../../core/http/api-error';
import { Page } from '../../core/http/page';
import { RelativeTimePipe } from '../../shared/format/relative-time';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Pagination } from '../../shared/ui/pagination';
import { ToastService } from '../../shared/ui/toast.service';
import { ArchiveApi } from './archive.api';
import { ARCHIVE_PAGE_SIZE, ARCHIVE_TYPES, ArchivedItem, ArchiveType } from './archive.models';

interface Filter {
  type: ArchiveType;
  q?: string;
  page: number;
}

/** ADMIN: everything that was deleted. Restore it, or erase it for good. */
@Component({
  selector: 'app-archive-page',
  imports: [Icon, Pagination, ConfirmDialog, RelativeTimePipe],
  templateUrl: './archive.page.html',
  styleUrl: './archive.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArchivePage {
  private readonly api = inject(ArchiveApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly types = ARCHIVE_TYPES;
  protected readonly pageSize = ARCHIVE_PAGE_SIZE;
  protected readonly filter = signal<Filter>({ type: 'PRODUCT', page: 0 });
  protected readonly counts = signal<Partial<Record<ArchiveType, number>>>({});
  protected readonly result = signal<Page<ArchivedItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /** Row whose button is working (restore or erase). */
  protected readonly busyId = signal<string | null>(null);
  protected readonly toPurge = signal<ArchivedItem | null>(null);

  private readonly reload$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  constructor() {
    this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(() => {
          const f = this.filter();
          return this.api.list(f.type, f.q, f.page).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((p) => {
        this.result.set(p);
        this.loading.set(false);
      });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((q) => {
      const type = q.get('type') as ArchiveType | null;
      this.filter.set({
        type: type && ARCHIVE_TYPES.some((t) => t.type === type) ? type : 'PRODUCT',
        q: q.get('q') ?? undefined,
        page: Number(q.get('page') ?? 0),
      });
      this.reload$.next();
    });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.navigate({ ...this.filter(), q: v.trim() || undefined, page: 0 }));

    this.loadCounts();
  }

  protected typeLabel(type: ArchiveType): string {
    return ARCHIVE_TYPES.find((t) => t.type === type)?.label ?? '';
  }

  protected purgeMessage(): string {
    return this.toPurge()?.type === 'CUSTOMER'
      ? 'Le client et toutes ses ventes seront effacés de la base de données. Cette action ne peut pas être annulée.'
      : 'Il sera effacé de la base de données. Cette action ne peut pas être annulée.';
  }

  protected setType(type: ArchiveType): void {
    this.navigate({ type, page: 0 });
  }

  protected onSearch(e: Event): void {
    this.search$.next((e.target as HTMLInputElement).value);
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filter(), page });
  }

  protected restore(item: ArchivedItem): void {
    this.busyId.set(item.id);
    this.api
      .restore(item.type, item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.toast.ok(`« ${item.label} » restauré`);
          this.afterChange();
        },
        error: (err) => {
          this.busyId.set(null);
          this.toast.error(errorMessage(err));
        },
      });
  }

  protected confirmPurge(): void {
    const item = this.toPurge();
    if (!item) return;
    this.busyId.set(item.id);
    this.api
      .purge(item.type, item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.toPurge.set(null);
          this.toast.ok(`« ${item.label} » supprimé définitivement`);
          this.afterChange();
        },
        error: (err) => {
          this.busyId.set(null);
          this.toPurge.set(null);
          this.toast.error(errorMessage(err));
        },
      });
  }

  private afterChange(): void {
    const r = this.result();
    // Last row of a page gone: go back one page.
    if (r && r.content.length === 1 && r.page > 0) {
      this.goToPage(r.page - 1);
    } else {
      this.reload$.next();
    }
    this.loadCounts();
  }

  private loadCounts(): void {
    this.api
      .counts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (c) => this.counts.set(c), error: () => this.counts.set({}) });
  }

  private navigate(f: Filter): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        type: f.type === 'PRODUCT' ? null : f.type,
        q: f.q ?? null,
        page: f.page ? f.page : null,
      },
    });
  }
}
