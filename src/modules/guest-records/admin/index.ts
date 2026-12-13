export const guestRecordAdmin = { resources: ['clients', 'reservations', 'invoices', 'quotes', 'messages'] as const } as const;
export { guestRecordAdminResources } from './resource';
export {
  clientTable,
  reservationTable,
  invoiceTable,
  quoteTable,
  messageTable,
} from './columns';
