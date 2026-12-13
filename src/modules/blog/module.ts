import {
  assertModuleCapabilityProviders,
  defineModule,
  defineModulePresentations,
} from '@/core/modules';
import { blogCapabilityProviders, blogImplementation } from './capabilities';

// Chaque variante déclarée doit avoir un appelant public ou admin accessible.
// Les entrées sans appelant ont été retirées (raison en commentaire), sans
// introduire de format tableau : ADR 0003 le réserve à l'administration.
export const blogPresentations = defineModulePresentations({
  // La mise en avant est la section dédiée BlogFeatured, rendue par la liste :
  // la variante BlogPostCard 'featured' n'a pas d'appelant et la dupliquerait.
  // La variante 'dense' est bien rendue, par les articles récents de BlogSidebar.
  card: ['default', 'compact', 'dense', 'horizontal'],
  // Il n'existe pas de liste dense publique : le rendu dense est celui des
  // cartes de la sidebar (déclaré ci-dessus). 'search' est la liste filtrée
  // par le paramètre q, rendue avec le formulaire partagé.
  list: ['default', 'search', 'category', 'pagination'],
  // Le partage, les réactions, les commentaires et les avis sont toujours
  // présents sur la fiche article : il n'y a pas de fiche « engagement » distincte.
  single: ['default', 'reader'],
  // Les métadonnées sont rendues par BlogPostContent et PostReader ;
  // BlogMeta n'a aucun appelant et n'est donc pas déclaré comme variante publique.
  ui: ['comment-form', 'comment-thread', 'category-admin', 'view-toggle', 'reader-toggle', 'search-form'],
});

export const blogModule = defineModule({
  id: 'blog',
  entity: 'blog_post',
  capabilityProviders: blogCapabilityProviders,
  implementation: blogImplementation,
  presentations: blogPresentations,
});

assertModuleCapabilityProviders(blogModule);

export const blogExports = {
  actions: blogImplementation.actions,
  loaders: blogImplementation.loaders,
  schema: blogImplementation.schema,
  admin: blogImplementation.admin,
  i18n: blogImplementation.i18n,
} as const;
