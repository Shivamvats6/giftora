// Default values for every settings group. Everything here can be overridden from the admin dashboard.
export const DEFAULTS = {
  general: { siteName: 'GIFtora', tagline: 'Gifts. Vouchers. Possibilities.', announcement: 'Instant digital gifting, delivered securely.', currency: 'INR', currencySymbol: '₹', locale: 'en-IN', timezone: 'Asia/Kolkata' },
  branding: { logo: '', favicon: '', primaryColor: '#7045E8', accentColor: '#FF873B', navyColor: '#171329', headingFont: 'Manrope', bodyFont: 'Plus Jakarta Sans', uiFont: 'Inter' },
  contact: { supportEmail: 'hello@giftora.in', phone: '', whatsapp: '', address: '', hours: 'Mon–Sat, 10:00–19:00 IST', mapUrl: '' },
  social: { instagram: '', facebook: '', twitter: '', linkedin: '', youtube: '' },
  seo: { metaTitle: 'GIFtora — Gifts. Vouchers. Possibilities.', metaDescription: 'Premium digital gift cards, prepaid cards, corporate gifting and experiences, delivered instantly.', keywords: 'gift cards, digital vouchers, prepaid cards, corporate gifting', ogImage: '', robots: 'index,follow' },
  homepage: { heroTitle: 'Gifting, made unforgettable.', heroSubtitle: 'Digital gift cards, prepaid rewards and experiences from brands they love — delivered in seconds.', newsletterTitle: 'Gift ideas, before everyone else.', newsletterText: 'New brands, festive offers and corporate gifting tips. No spam, unsubscribe anytime.' },
  checkout: { taxEnabled: false, taxRate: 18, taxInclusive: true, taxLabel: 'GST', deliveryFee: 0, freeDeliveryAbove: 0, minOrder: 0, maxQtyPerItem: 10, couponsEnabled: true, giftMessageEnabled: true, termsNote: 'Digital products are delivered by email. Please review the refund policy before purchasing.' },
  payment: {
    onlineEnabled: false, mode: 'test',
    test: { keyId: '', keySecret: '', webhookSecret: '' },
    live: { keyId: '', keySecret: '', webhookSecret: '' },
    instructions: 'Pay securely using UPI, cards, net banking or wallets via Razorpay.',
    enquiryTitle: 'Online payments are paused',
    enquiryText: 'Share your requirements and our team will contact you with a payment link or quote.',
    enquiryButton: 'Send Enquiry',
  },
  email: { enabled: false, host: '', port: 587, secure: 'tls', username: '', password: '', fromName: 'GIFtora', fromEmail: '', replyTo: '' },
  whatsapp: {
    enabled: false, accessToken: '', phoneNumberId: '', businessAccountId: '', apiVersion: 'v21.0', verifyToken: '', appSecret: '', defaultCountryCode: '91',
    // Meta requires pre-approved templates for business-initiated messages. Set the approved name + language per event.
    templates: {
      otp: { name: '', language: 'en', copyButton: true },
      registration: { name: '', language: 'en' },
      orderConfirmation: { name: '', language: 'en' },
      paymentSuccess: { name: '', language: 'en' },
      paymentFailed: { name: '', language: 'en' },
      orderStatus: { name: '', language: 'en' },
      enquiryReceived: { name: '', language: 'en' },
      adminAlert: { name: '', language: 'en' },
    },
  },
  otp: {
    emailEnabled: true, phoneEnabled: false, requireEmailVerification: true, requirePhoneVerification: false,
    length: 6, expiryMinutes: 10, resendCooldownSeconds: 45, maxAttempts: 5, maxResendsPerHour: 5, ratePerIpPerHour: 20,
    emailProvider: 'smtp', phoneProvider: 'whatsapp',
    msg91: { authKey: '', templateId: '', senderId: '' },
    twilio: { accountSid: '', authToken: '', fromNumber: '' },
  },
  notifications: {
    customer: {
      registration: { email: true, whatsapp: true }, orderConfirmation: { email: true, whatsapp: true }, paymentSuccess: { email: true, whatsapp: true },
      paymentFailed: { email: true, whatsapp: false }, orderStatus: { email: true, whatsapp: true }, enquiryReceived: { email: true, whatsapp: false },
    },
    admin: { newOrder: { email: true, whatsapp: false }, paymentFailed: { email: true, whatsapp: false }, newEnquiry: { email: true, whatsapp: false }, newCustomer: { email: false, whatsapp: false } },
    adminEmail: '', adminWhatsapp: '',
  },
  emailTemplates: {},
  pages: { about: '', privacy: '', terms: '', refund: '', faqs: [] },
};

// Secret fields (dot paths) encrypted at rest and never returned to any client.
export const SECRETS = {
  payment: ['test.keySecret', 'test.webhookSecret', 'live.keySecret', 'live.webhookSecret'],
  email: ['password'],
  whatsapp: ['accessToken', 'appSecret'],
  otp: ['msg91.authKey', 'twilio.authToken'],
};

// Legacy flat keys written by the previous version of the app.
export const LEGACY = {
  general: ['siteName', 'tagline', 'announcement', 'currency'],
  branding: ['logo', 'favicon', 'primaryColor'],
  contact: ['supportEmail'],
  homepage: ['heroTitle', 'heroSubtitle'],
};

export const GROUP_PERMISSION = {
  general: 'settings.general', branding: 'settings.general', contact: 'settings.general', social: 'settings.general', seo: 'settings.general',
  homepage: 'settings.general', checkout: 'settings.general', pages: 'settings.general', notifications: 'settings.notifications',
  payment: 'settings.payment', email: 'settings.email', emailTemplates: 'settings.email', whatsapp: 'settings.whatsapp', otp: 'settings.otp',
};
