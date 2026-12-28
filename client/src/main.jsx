import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/shell.css';
import './styles/store.css';
import './styles/admin.css';
import { AppProvider } from './context/AppContext';
import { FeedbackProvider, Loader, ErrorState } from './components/ui';
import StoreLayout from './components/StoreLayout';
import AdminLayout from './components/admin/AdminLayout';
import AdminLogin from './pages/admin/Login';

const S = n => lazy(() => import(`./pages/store/${n}.jsx`));
const A = n => lazy(() => import(`./pages/admin/${n}.jsx`));
const Info = k => lazy(() => import('./pages/store/Info.jsx').then(m => ({ default: m[k] })));

const Home = S('Home'), Shop = S('Shop'), Categories = S('Categories'), Brands = S('Brands'), BrandDetail = S('BrandDetail'), ProductDetail = S('ProductDetail'),
  Cart = S('Cart'), Wishlist = S('Wishlist'), Checkout = S('Checkout'), OrderSuccess = S('OrderSuccess'), Account = S('Account'), Orders = S('Orders'), OrderDetail = S('OrderDetail'), EnquiryDetail = S('EnquiryDetail'),
  Login = S('Login'), Register = S('Register'), ForgotPassword = S('ForgotPassword'), ResetPassword = S('ResetPassword'), Contact = S('Contact'), Corporate = S('Corporate'),
  About = Info('About'), Faqs = Info('Faqs'), Privacy = Info('Privacy'), Terms = Info('Terms'), Refund = Info('Refund');

const Dashboard = A('Dashboard'), Products = A('Products'), ProductForm = A('ProductForm'), AdminCategories = A('Categories'), AdminBrands = A('Brands'), Banners = A('Banners'), HomeSections = A('HomeSections'),
  Coupons = A('Coupons'), AdminOrders = A('Orders'), AdminOrderDetail = A('OrderDetail'), Customers = A('Customers'), Enquiries = A('Enquiries'), Payments = A('Payments'),
  PaymentSettings = A('PaymentSettings'), EmailSettings = A('EmailSettings'), WhatsappSettings = A('WhatsappSettings'), OtpSettings = A('OtpSettings'), NotificationSettings = A('NotificationSettings'),
  WebsiteSettings = A('WebsiteSettings'), BrandingSettings = A('BrandingSettings'), SeoSettings = A('SeoSettings'), ContactSettings = A('ContactSettings'), SocialSettings = A('SocialSettings'),
  AdminProfile = A('Profile'), Roles = A('Roles'), Logs = A('Logs'), Reports = A('Reports');

class Boundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() { return this.state.err ? <div className="container" style={{ padding: '60px 0' }}><ErrorState title="This page hit a problem" text="Reload the page. If it keeps happening, contact support." onRetry={() => location.reload()} /></div> : this.props.children; }
}

function App() {
  return <BrowserRouter><AppProvider><FeedbackProvider><Boundary><Suspense fallback={<Loader />}>
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="gift-cards" element={<Shop preset="gift-card" />} />
        <Route path="prepaid-cards" element={<Shop preset="prepaid-card" />} />
        <Route path="travel" element={<Shop preset="travel-card" />} />
        <Route path="benefits" element={<Shop preset="benefit" />} />
        <Route path="search" element={<Shop search />} />
        <Route path="categories" element={<Categories />} />
        <Route path="categories/:slug" element={<Shop />} />
        <Route path="brands" element={<Brands />} />
        <Route path="brands/:slug" element={<BrandDetail />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-success/:id" element={<OrderSuccess />} />
        <Route path="account" element={<Account />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="enquiries/:id" element={<EnquiryDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="contact" element={<Contact />} />
        <Route path="corporate" element={<Corporate />} />
        <Route path="about" element={<About />} />
        <Route path="faqs" element={<Faqs />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="refund-policy" element={<Refund />} />
        <Route path="help" element={<Navigate to="/faqs" replace />} />
        <Route path="legal" element={<Navigate to="/terms" replace />} />
        <Route path="*" element={<div className="container"><ErrorState title="Page not found" text="The page you are looking for does not exist or has moved." onRetry={() => (location.href = '/')} /></div>} />
      </Route>
      <Route path="admin/login" element={<AdminLogin />} />
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="brands" element={<AdminBrands />} />
        <Route path="banners" element={<Banners />} />
        <Route path="home-sections" element={<HomeSections />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrderDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="payments" element={<Payments />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings/payment" element={<PaymentSettings />} />
        <Route path="settings/email" element={<EmailSettings />} />
        <Route path="settings/whatsapp" element={<WhatsappSettings />} />
        <Route path="settings/otp" element={<OtpSettings />} />
        <Route path="settings/notifications" element={<NotificationSettings />} />
        <Route path="settings/website" element={<WebsiteSettings />} />
        <Route path="settings/branding" element={<BrandingSettings />} />
        <Route path="settings/seo" element={<SeoSettings />} />
        <Route path="settings/contact" element={<ContactSettings />} />
        <Route path="settings/social" element={<SocialSettings />} />
        <Route path="roles" element={<Roles />} />
        <Route path="logs" element={<Logs />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="*" element={<ErrorState title="Page not found" />} />
      </Route>
    </Routes>
  </Suspense></Boundary></FeedbackProvider></AppProvider></BrowserRouter>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
