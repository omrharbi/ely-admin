export type ArchiveType =
  'PRODUCT' | 'CATEGORY' | 'SUPPLIER' | 'CUSTOMER' | 'USER' | 'LOCATION' | 'ORDER';

export interface ArchivedItem {
  type: ArchiveType;
  id: string;
  label: string;
  detail: string | null;
  archivedAt: string;
  archivedByName: string | null;
}

/** Tabs of the archive page, in this order. */
export const ARCHIVE_TYPES: readonly { type: ArchiveType; label: string }[] = [
  { type: 'PRODUCT', label: 'Articles' },
  { type: 'CATEGORY', label: 'Catégories' },
  { type: 'SUPPLIER', label: 'Fournisseurs' },
  { type: 'CUSTOMER', label: 'Clients' },
  { type: 'ORDER', label: 'Ventes' },
  { type: 'LOCATION', label: 'Garages' },
  { type: 'USER', label: 'Utilisateurs' },
];

export const ARCHIVE_PAGE_SIZE = 20;

/** Text of the "Supprimer ?" popup everywhere: nothing is lost right away. */
export function archiveMessage(what: string): string {
  return `${what} part dans l’Archive. Vous pourrez le restaurer ou le supprimer définitivement depuis la page Archive.`;
}
