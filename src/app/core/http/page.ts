/** Paged list from the backend: {content, page, size, totalElements, totalPages}; page starts at 0. */
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
