import { MovementType } from './stock.models';

export const MOVEMENT_TYPES: { value: MovementType; label: string }[] = [
  { value: 'ENTRY', label: 'Entrée' },
  { value: 'ADJUSTMENT', label: 'Inventaire' },
  { value: 'SALE', label: 'Vente' },
  { value: 'RETURN', label: 'Retour' },
  { value: 'TRANSFER_OUT', label: 'Transfert sortant' },
  { value: 'TRANSFER_IN', label: 'Transfert entrant' },
];

export const MOVEMENT_LABEL = Object.fromEntries(
  MOVEMENT_TYPES.map((t) => [t.value, t.label]),
) as Record<MovementType, string>;

export const STOCK_ERRORS: Record<string, string> = {
  BELOW_RESERVED: 'La quantité comptée est inférieure à ce que réservent les commandes en cours.',
  OUT_OF_STOCK: 'Stock insuffisant dans le garage de départ.',
  SAME_LOCATION: 'Choisissez deux garages différents.',
  LOCATION_UNAVAILABLE: 'Ce garage est désactivé ou introuvable.',
  LOCATION_NAME_TAKEN: 'Un garage porte déjà ce nom.',
  DEFAULT_LOCATION: "Choisissez d'abord un autre garage par défaut avant de désactiver celui-ci.",
  LOCATION_NOT_EMPTY:
    'Ce garage a encore du stock : transférez-le ou faites un inventaire à 0 avant de le désactiver.',
  BAD_QUANTITY: 'La quantité doit être au moins 1.',
};

/** "+5" / "−3" with a real minus sign. */
export function signed(quantity: number): string {
  return quantity > 0 ? `+${quantity}` : quantity < 0 ? `−${Math.abs(quantity)}` : '0';
}
