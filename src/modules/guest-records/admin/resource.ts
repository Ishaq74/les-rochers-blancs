export const guestRecordAdminResources = [
  { id: 'client', list: true, create: true, update: true, delete: true },
  { id: 'reservation', list: true, create: true, update: true, delete: true },
  { id: 'invoice', list: true, create: true, update: true, delete: true },
  { id: 'quote', list: true, create: true, update: true, delete: true },
  { id: 'message', list: true, create: false, update: true, delete: true },
] as const;
