/** Couleurs de statut partagées par les listes admin générées côté client. */
export const adminStatusColors = {
  reservation: {
    pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    confirmed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  },
  quote: {
    draft: 'bg-gray-100 text-gray-800',
    sent: 'bg-blue-100 text-blue-800',
    accepted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    expired: 'bg-yellow-100 text-yellow-800',
    converted: 'bg-purple-100 text-purple-800',
  },
  invoice: {
    draft: 'bg-gray-100 text-gray-800',
    sent: 'bg-blue-100 text-blue-800',
    paid: 'bg-green-100 text-green-800',
    overdue: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-500',
  },
} as const;

/** Binding partagé des actions de ligne du Tableau d'administration. */
export function bindAdminTableActions(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-admin-action]:not([data-bound])').forEach((button) => {
    button.dataset.bound = 'true';
    button.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('admin-table-action', {
        detail: { kind: button.dataset.adminAction, id: button.dataset.id },
      }));
    });
  });
}

/** État vide partagé : Vide la liste et révèle le message. */
export function showAdminEmpty(items: readonly unknown[], listId: string, emptyId: string): boolean {
  const list = document.getElementById(listId);
  const empty = document.getElementById(emptyId);
  if (!list || !empty) return items.length === 0;
  if (items.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return true;
  }
  empty.classList.add('hidden');
  return false;
}
