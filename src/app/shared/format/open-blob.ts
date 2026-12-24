import { Observable } from 'rxjs';

/**
 * Opens a file the backend serves only with the token (invoice PDF, receipt) in a new tab.
 * The tab is opened during the click (so it is not blocked as a pop-up), then filled when the file
 * arrives. If the browser refuses the tab, the file is downloaded instead.
 */
export function openBlob(
  source: Observable<Blob>,
  fileName: string,
  onError: (err: unknown) => void,
): void {
  const tab = window.open('', '_blank');
  source.subscribe({
    next: (blob) => {
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    error: (err) => {
      tab?.close();
      onError(err);
    },
  });
}
