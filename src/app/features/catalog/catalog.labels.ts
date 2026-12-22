import { ProductType, Season } from './catalog.models';

export const PRODUCT_TYPES: { value: ProductType; label: string }[] = [
  { value: 'TIRE', label: 'Pneu' },
  { value: 'OIL', label: 'Huile' },
  { value: 'PART', label: 'Pièce' },
];

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  TIRE: 'Pneu',
  OIL: 'Huile',
  PART: 'Pièce',
};

export const SEASONS: { value: Season; label: string }[] = [
  { value: 'SUMMER', label: 'Été' },
  { value: 'WINTER', label: 'Hiver' },
  { value: 'ALL_SEASON', label: '4 saisons' },
];

/** Backend error codes of the catalog, in French. */
export const CATALOG_ERRORS: Record<string, string> = {
  REFERENCE_TAKEN: 'Un autre article a déjà cette référence.',
  TIRE_SPEC_REQUIRED: 'Renseignez les dimensions du pneu.',
  CATEGORY_NAME_TAKEN: 'Une catégorie porte déjà ce nom.',
  CATEGORY_IN_USE: 'Cette catégorie contient des articles : déplacez-les avant de la supprimer.',
  TOO_MANY_PHOTOS: 'Un article peut avoir 8 photos au maximum.',
  FILE_TOO_LARGE: 'Une photo dépasse 10 Mo.',
  UNSUPPORTED_IMAGE_TYPE: 'Formats acceptés : JPEG, PNG et WebP.',
  INVALID_IMAGE: "Cette image n'a pas pu être lue.",
  IMAGE_UPLOAD_FAILED: "L'envoi de la photo a échoué. Réessayez.",
  IMAGE_STORAGE_NOT_CONFIGURED: "Le stockage des photos n'est pas configuré (Cloudinary).",
};
