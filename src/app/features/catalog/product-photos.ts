import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  OnDestroy,
  signal,
} from '@angular/core';
import { errorMessage } from '../../core/http/api-error';
import { Icon } from '../../shared/icon/icon';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { ToastService } from '../../shared/ui/toast.service';
import { Photo } from './catalog.models';
import { CATALOG_ERRORS } from './catalog.labels';
import { ProductApi } from './product.api';

export const MAX_PHOTOS = 8;
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface Pending {
  file: File;
  preview: string;
}

/**
 * Photos of a product.
 * - New product (no productId): files are kept here (pendingFiles) and sent with the form.
 * - Existing product: each change goes to the backend right away.
 * The first photo is the main one (list, site).
 */
@Component({
  selector: 'app-product-photos',
  imports: [Icon, ConfirmDialog],
  templateUrl: './product-photos.html',
  styleUrl: './product-photos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPhotos implements OnDestroy {
  private readonly api = inject(ProductApi);
  private readonly toast = inject(ToastService);

  readonly productId = input<string | null>(null);
  readonly photos = model<Photo[]>([]);
  readonly pendingFiles = model<File[]>([]);

  protected readonly pending = signal<Pending[]>([]);
  protected readonly uploading = signal(0);
  protected readonly toDelete = signal<Photo | null>(null);
  protected readonly deleting = signal(false);
  protected readonly dragOver = signal(false);
  protected readonly max = MAX_PHOTOS;
  protected readonly uploadingSlots = computed(() =>
    Array.from({ length: this.uploading() }, (_, i) => i),
  );

  protected readonly count = computed(
    () => this.photos().length + this.pending().length + this.uploading(),
  );

  protected onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.add(Array.from(input.files ?? []));
    input.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  protected removePending(index: number): void {
    const item = this.pending()[index];
    URL.revokeObjectURL(item.preview);
    this.pending.update((list) => list.filter((_, i) => i !== index));
    this.syncPending();
  }

  protected makePendingMain(index: number): void {
    this.pending.update((list) => [list[index], ...list.filter((_, i) => i !== index)]);
    this.syncPending();
  }

  protected makeMain(photo: Photo): void {
    const id = this.productId();
    if (!id) return;
    const order = [
      photo.id,
      ...this.photos()
        .filter((p) => p.id !== photo.id)
        .map((p) => p.id),
    ];
    this.api.reorderPhotos(id, order).subscribe({
      next: (photos) => {
        this.photos.set(photos);
        this.toast.ok('Photo principale changée');
      },
      error: (err) => this.toast.error(errorMessage(err, CATALOG_ERRORS)),
    });
  }

  protected confirmDelete(): void {
    const photo = this.toDelete();
    const id = this.productId();
    if (!photo || !id) return;
    this.deleting.set(true);
    this.api.deletePhoto(id, photo.id).subscribe({
      next: () => {
        this.photos.update((list) => list.filter((p) => p.id !== photo.id));
        this.deleting.set(false);
        this.toDelete.set(null);
        this.toast.ok('Photo supprimée');
      },
      error: (err) => {
        this.deleting.set(false);
        this.toast.error(errorMessage(err, CATALOG_ERRORS));
      },
    });
  }

  ngOnDestroy(): void {
    this.pending().forEach((p) => URL.revokeObjectURL(p.preview));
  }

  private add(files: File[]): void {
    const room = MAX_PHOTOS - this.count();
    const accepted: File[] = [];
    for (const f of files) {
      if (!TYPES.includes(f.type)) {
        this.toast.error(`${f.name} : formats acceptés JPEG, PNG et WebP.`);
      } else if (f.size > MAX_BYTES) {
        this.toast.error(`${f.name} dépasse 10 Mo.`);
      } else {
        accepted.push(f);
      }
    }
    if (accepted.length > room) {
      this.toast.error(`${MAX_PHOTOS} photos au maximum par article.`);
    }
    const kept = accepted.slice(0, Math.max(0, room));
    const id = this.productId();
    if (id) {
      kept.forEach((f) => this.upload(id, f));
    } else {
      this.pending.update((list) => [
        ...list,
        ...kept.map((file) => ({ file, preview: URL.createObjectURL(file) })),
      ]);
      this.syncPending();
    }
  }

  private upload(id: string, file: File): void {
    this.uploading.update((n) => n + 1);
    this.api.addPhoto(id, file).subscribe({
      next: (photo) => {
        this.uploading.update((n) => n - 1);
        this.photos.update((list) => [...list, photo]);
      },
      error: (err) => {
        this.uploading.update((n) => n - 1);
        this.toast.error(errorMessage(err, CATALOG_ERRORS));
      },
    });
  }

  private syncPending(): void {
    this.pendingFiles.set(this.pending().map((p) => p.file));
  }
}
