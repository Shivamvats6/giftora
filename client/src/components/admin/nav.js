import { LayoutDashboard, Package, Tags, BadgeCheck, Image, Layers, TicketPercent, ShoppingBag, CreditCard, Users, MessagesSquare, BarChart3, Globe, Palette, Search, Phone, Share2, Wallet, Mail, MessageCircle, ShieldCheck, Bell, UserCog, ScrollText, UserRound } from 'lucide-react';

// perm = permission needed to see the item (checked again by the API on every call).
export const ADMIN_NAV = [
  { group: 'Overview', items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard, perm: 'dashboard.view', end: true }] },
  { group: 'Catalog', items: [
    { label: 'Products', to: '/admin/products', icon: Package, perm: 'products.manage' },
    { label: 'Categories', to: '/admin/categories', icon: Tags, perm: 'catalog.manage' },
    { label: 'Brands', to: '/admin/brands', icon: BadgeCheck, perm: 'catalog.manage' }] },
  { group: 'Storefront', items: [
    { label: 'Banners', to: '/admin/banners', icon: Image, perm: 'content.manage' },
    { label: 'Homepage sections', to: '/admin/home-sections', icon: Layers, perm: 'content.manage' }] },
  { group: 'Sales', items: [
    { label: 'Orders', to: '/admin/orders', icon: ShoppingBag, perm: 'orders.view' },
    { label: 'Enquiries', to: '/admin/enquiries', icon: MessagesSquare, perm: 'enquiries.manage' },
    { label: 'Customers', to: '/admin/customers', icon: Users, perm: 'customers.view' },
    { label: 'Coupons & discounts', to: '/admin/coupons', icon: TicketPercent, perm: 'coupons.manage' },
    { label: 'Payments', to: '/admin/payments', icon: CreditCard, perm: 'orders.view' },
    { label: 'Reports & analytics', to: '/admin/reports', icon: BarChart3, perm: 'reports.view' }] },
  { group: 'Settings', items: [
    { label: 'Payment gateway', to: '/admin/settings/payment', icon: Wallet, perm: 'settings.payment' },
    { label: 'Email', to: '/admin/settings/email', icon: Mail, perm: 'settings.email' },
    { label: 'WhatsApp', to: '/admin/settings/whatsapp', icon: MessageCircle, perm: 'settings.whatsapp' },
    { label: 'OTP verification', to: '/admin/settings/otp', icon: ShieldCheck, perm: 'settings.otp' },
    { label: 'Notifications', to: '/admin/settings/notifications', icon: Bell, perm: 'settings.notifications' },
    { label: 'Website & checkout', to: '/admin/settings/website', icon: Globe, perm: 'settings.general' },
    { label: 'Logo, colours & fonts', to: '/admin/settings/branding', icon: Palette, perm: 'settings.general' },
    { label: 'SEO', to: '/admin/settings/seo', icon: Search, perm: 'settings.general' },
    { label: 'Contact information', to: '/admin/settings/contact', icon: Phone, perm: 'settings.general' },
    { label: 'Social media', to: '/admin/settings/social', icon: Share2, perm: 'settings.general' }] },
  { group: 'Team', items: [
    { label: 'Roles & permissions', to: '/admin/roles', icon: UserCog, perm: 'roles.manage' },
    { label: 'Activity logs', to: '/admin/logs', icon: ScrollText, perm: 'logs.view' },
    { label: 'My profile', to: '/admin/profile', icon: UserRound }] },
];
export const flatNav = ADMIN_NAV.flatMap(g => g.items);
