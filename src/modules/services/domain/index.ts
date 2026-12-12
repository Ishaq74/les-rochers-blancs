/** Forme publique d'un Service partagée par les cartes, listes et pages. */
export interface ServiceListItem {
  id?: string;
  slug: string;
  name: string;
  description?: string | null;
  content?: string | null;
  icon?: string | null;
  imageUrl?: string | null;
  isActive?: boolean | null;
  sortOrder?: number | null;
}
