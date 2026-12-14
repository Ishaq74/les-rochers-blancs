import { blogActions } from '@/modules/blog/actions';
import { bookingActions } from '@/modules/booking/actions';
import { contentActions } from '@/modules/content/actions';
import { contactActions } from '@/modules/contact/actions';
import { dashboardActions } from '@/modules/dashboard/actions';
import { galleryActions } from '@/modules/gallery/actions';
import { guestRecordsActions } from '@/modules/guest-records/actions';
import { hotelActions } from '@/modules/hotel/actions';
import { invoicingActions } from '@/modules/invoicing/actions';
import { mediaActions } from '@/modules/media/actions';
import { restaurantActions } from '@/modules/restaurant/actions';
import { reviewsActions } from '@/modules/reviews/actions';
import { settingsActions } from '@/modules/settings/actions';

/**
 * Pure registration adapter: the action implementations live in their domain
 * module (src/modules/<domain>/actions). This object only wires them into
 * Astro's `server` registry so action names and URLs stay unchanged.
 */
export const server = {
  saveBookingConfig: bookingActions.saveBookingConfig,
  submitReview: reviewsActions.submitReview,
  voteHelpful: reviewsActions.voteHelpful,
  toggleHelpfulVote: reviewsActions.toggleHelpfulVote,
  deleteHelpfulVote: reviewsActions.deleteHelpfulVote,
  approveReview: reviewsActions.approveReview,
  rejectReview: reviewsActions.rejectReview,
  deleteReview: reviewsActions.deleteReview,
  listCmsContent: contentActions.listCmsContent,
  upsertCmsContent: contentActions.upsertCmsContent,
  deleteCmsContent: contentActions.deleteCmsContent,
  bulkUpsertCms: contentActions.bulkUpsertCms,
  saveSiteSetting: contentActions.saveSiteSetting,
  saveThemeSetting: contentActions.saveThemeSetting,
  listPageSections: contentActions.listPageSections,
  savePageSections: contentActions.savePageSections,
  listClients: guestRecordsActions.listClients,
  saveClient: guestRecordsActions.saveClient,
  deleteClient: guestRecordsActions.deleteClient,
  saveReservation: guestRecordsActions.saveReservation,
  deleteReservation: guestRecordsActions.deleteReservation,
  saveInvoice: invoicingActions.saveInvoice,
  issueInvoice: invoicingActions.issueInvoice,
  emitInvoiceDocument: invoicingActions.emitInvoiceDocument,
  deleteInvoice: invoicingActions.deleteInvoice,
  issueCreditNote: invoicingActions.issueCreditNote,
  cancelInvoice: invoicingActions.cancelInvoice,
  recordInvoiceSent: invoicingActions.recordInvoiceSent,
  recordInvoiceSendFailed: invoicingActions.recordInvoiceSendFailed,
  archiveExpiredInvoices: invoicingActions.archiveExpiredInvoices,
  sendInvoiceByEmail: invoicingActions.sendInvoiceByEmail,
  listInvoiceItems: invoicingActions.listInvoiceItems,
  saveQuote: invoicingActions.saveQuote,
  deleteQuote: invoicingActions.deleteQuote,
  listQuoteItems: invoicingActions.listQuoteItems,
  convertQuoteToInvoice: invoicingActions.convertQuoteToInvoice,
  markMessageRead: guestRecordsActions.markMessageRead,
  deleteContactMessage: guestRecordsActions.deleteContactMessage,
  listGallery: galleryActions.listGallery,
  saveGalleryImage: galleryActions.saveGalleryImage,
  deleteGalleryImage: galleryActions.deleteGalleryImage,
  listBlogPosts: blogActions.listBlogPosts,
  approveComment: blogActions.approveComment,
  rejectComment: blogActions.rejectComment,
  deleteComment: blogActions.deleteComment,
  submitComment: blogActions.submitComment,
  editComment: blogActions.editComment,
  saveBlogPost: blogActions.saveBlogPost,
  deleteBlogPost: blogActions.deleteBlogPost,
  listBlogCategories: blogActions.listBlogCategories,
  saveBlogCategory: blogActions.saveBlogCategory,
  deleteBlogCategory: blogActions.deleteBlogCategory,
  getPublicBlogPosts: blogActions.getPublicBlogPosts,
  getPublicBlogPost: blogActions.getPublicBlogPost,
  listPublicBlogCategories: blogActions.listPublicBlogCategories,
  toggleBlogReaction: blogActions.toggleBlogReaction,
  // -------------------------------------------------
  // CONTACT (public)
  // -------------------------------------------------
  sendContact: contactActions.sendContact,
  // -------------------------------------------------
  // DASHBOARD
  // -------------------------------------------------
  getDashboardStats: dashboardActions.getDashboardStats,
  // -------------------------------------------------
  // RESTAURANT PRICING ITEMS
  // -------------------------------------------------
  listRestaurantPricingItems: restaurantActions.listRestaurantPricingItems,
  saveRestaurantPricingItem: restaurantActions.saveRestaurantPricingItem,
  deleteRestaurantPricingItem: restaurantActions.deleteRestaurantPricingItem,
  // -------------------------------------------------
  // ROOMS / ROOM EXTRAS / OPENINGS / PARTNERS
  // -------------------------------------------------
  listRooms: hotelActions.listRooms,
  saveRoom: hotelActions.saveRoom,
  deleteRoom: hotelActions.deleteRoom,
  listRoomExtras: hotelActions.listRoomExtras,
  saveRoomExtra: hotelActions.saveRoomExtra,
  deleteRoomExtra: hotelActions.deleteRoomExtra,
  listOpenings: hotelActions.listOpenings,
  saveOpening: hotelActions.saveOpening,
  deleteOpening: hotelActions.deleteOpening,
  listPartners: hotelActions.listPartners,
  savePartner: hotelActions.savePartner,
  deletePartner: hotelActions.deletePartner,
  // -------------------------------------------------
  // RESTAURANT MENUS / CATEGORIES / ITEMS
  // -------------------------------------------------
  listMenus: restaurantActions.listMenus,
  saveMenu: restaurantActions.saveMenu,
  deleteMenu: restaurantActions.deleteMenu,
  listMenuCategories: restaurantActions.listMenuCategories,
  saveMenuCategory: restaurantActions.saveMenuCategory,
  deleteMenuCategory: restaurantActions.deleteMenuCategory,
  listMenuItems: restaurantActions.listMenuItems,
  saveMenuItem: restaurantActions.saveMenuItem,
  deleteMenuItem: restaurantActions.deleteMenuItem,
  // -------------------------------------------------
  // MEDIA
  // -------------------------------------------------
  listMedia: mediaActions.listMedia,
  uploadMedia: mediaActions.uploadMedia,
  deleteMedia: mediaActions.deleteMedia,
  updateMedia: mediaActions.updateMedia,
  // -------------------------------------------------
  // SITE / THEME SETTINGS (list)
  // -------------------------------------------------
  listSiteSettings: settingsActions.listSiteSettings,
  listThemeSettings: settingsActions.listThemeSettings,
  deleteSiteSetting: settingsActions.deleteSiteSetting,
  deleteThemeSetting: settingsActions.deleteThemeSetting,
  // -------------------------------------------------
  // PAGES (CMS page management)
  // -------------------------------------------------
  listPages: contentActions.listPages,
  savePage: contentActions.savePage,
  deletePage: contentActions.deletePage,
};
