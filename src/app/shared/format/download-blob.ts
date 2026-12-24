import { Observable } from 'rxjs';

/** Saves a file the backend serves only with the token (Excel export…) under fileName. */
export function downloadBlob(
  source: Observable<Blob>,
  fileName: string,
  onError: (err: unknown) => void,
  onDone?: () => void,
): void {
  source.subscribe({
    next: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      onDone?.();
    },
    error: onError,
  });
}
