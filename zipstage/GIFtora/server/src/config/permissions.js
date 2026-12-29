export const PERMISSIONS = [
  ['dashboard.view', 'View dashboard'], ['reports.view', 'Reports & analytics'],
  ['products.manage', 'Products, variants & images'], ['catalog.manage', 'Categories & brands'],
  ['content.manage', 'Banners & homepage sections'], ['coupons.manage', 'Coupons & discounts'],
  ['orders.view', 'View orders'], ['orders.manage', 'Update orders & payments'],
  ['customers.view', 'View customers'], ['customers.manage', 'Manage customers'],
  ['enquiries.manage', 'Enquiries'],
  ['settings.general', 'Website, branding, SEO & contact'], ['settings.payment', 'Payment gateway'], ['settings.email', 'Email & templates'],
  ['settings.whatsapp', 'WhatsApp'], ['settings.otp', 'OTP'], ['settings.notifications', 'Notification settings'],
  ['roles.manage', 'Roles & staff'], ['logs.view', 'Activity logs'],
];
export const ALL = PERMISSIONS.map(p => p[0]);
export const DEFAULT_ROLES = [
  { key: 'admin', name: 'Super Admin', description: 'Full access to everything.', permissions: ['*'], system: true },
  { key: 'manager', name: 'Manager', description: 'Runs catalog, orders and customers.', permissions: ['dashboard.view', 'reports.view', 'products.manage', 'catalog.manage', 'content.manage', 'coupons.manage', 'orders.view', 'orders.manage', 'customers.view', 'enquiries.manage'], system: true },
  { key: 'support', name: 'Support', description: 'Handles orders and enquiries.', permissions: ['dashboard.view', 'orders.view', 'customers.view', 'enquiries.manage'], system: true },
  { key: 'content', name: 'Content Editor', description: 'Manages products and homepage content.', permissions: ['dashboard.view', 'products.manage', 'catalog.manage', 'content.manage'], system: true },
];
