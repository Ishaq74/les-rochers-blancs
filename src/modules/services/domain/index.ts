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
  /** Note moyenne (0–5) calculée à partir des avis approuvés. */
  ratingAverage?: number | null;
  /** Nombre d'avis approuvés. */
  ratingCount?: number | null;
}
