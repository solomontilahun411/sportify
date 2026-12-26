import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  FileText,
  LogOut,
  MapPin,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { authService } from '../services/authService';
import type { Order } from '../types/store';
import { computeClubTier } from '../utils/checkoutLogic';

type AuthMode = 'login' | 'register' | 'forgot';

export const AccountPage: React.FC = () => {
  const {
    user,
    login,
    loginAsync,
    registerAsync,
    logout,
    updateProfile,
    addAddress,
    removeAddress,
    setDefaultAddress,
    wishlist,
  } = useAuth();
  const { orders, addToast } = useStore();
  const { t } = useLanguage();

  const [searchParams, setSearchParams] = useSearchParams();
  const resetUid = searchParams.get('reset_uid');
  const resetToken = searchParams.get('reset_token');

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [authMsg, setAuthMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Profile editor state
  const [editFirst, setEditFirst] = useState(user?.firstName ?? '');
  const [editLast, setEditLast] = useState(user?.lastName ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');

  // New address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrCountry, setAddrCountry] = useState('Ethiopia');
  const [addrDefault, setAddrDefault] = useState(false);

  // Printable invoice modal
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  useEffect(() => {
    setEditFirst(user?.firstName ?? '');
    setEditLast(user?.lastName ?? '');
    setEditPhone(user?.phone ?? '');
  }, [user]);

  if (!user) {
    if (resetUid && resetToken) {
      const handleConfirmReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        if (newPassword.length < 8) {
          setAuthMsg({ ok: false, text: 'New password must be at least 8 characters.' });
          return;
        }
        if (newPassword !== confirmPassword) {
          setAuthMsg({ ok: false, text: 'Passwords do not match.' });
          return;
        }
        if (!isApiEnabled()) {
          setAuthMsg({
            ok: false,
            text: 'Connect the Django backend (VITE_API_URL) to complete email password resets.',
          });
          return;
        }
        setSubmitting(true);
        setAuthMsg(null);
        try {
          const res = await authService.confirmPasswordReset(resetUid, resetToken, newPassword);
          setNewPassword('');
          setConfirmPassword('');
          setSearchParams({}, { replace: true });
          setMode('login');
          setAuthMsg({ ok: true, text: res.detail || 'Password updated. You can now sign in.' });
        } catch (err) {
          setAuthMsg({
            ok: false,
            text: err instanceof Error ? err.message : 'Invalid or expired reset link.',
          });
        } finally {
          setSubmitting(false);
        }
      };

      return (
        <main className="mx-auto max-w-lg px-4 py-14 sm:px-6">
          <div className="border border-[#E5E5E5] bg-white p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#467867]">
              {t('account.club')}
            </p>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-black">
              {t('account.setNewPassword')}
            </h1>
            <form onSubmit={handleConfirmReset} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('account.newPassword')}
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('account.confirmPassword')}
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              {authMsg && (
                <p className={`text-xs ${authMsg.ok ? 'text-[#467867]' : 'text-red-600'}`}>
                  {authMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>{t('account.updatePassword')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchParams({}, { replace: true });
                  setAuthMsg(null);
                }}
                className="w-full text-center text-xs underline text-[#666666] hover:text-black cursor-pointer"
              >
                {t('account.backToSignIn')}
              </button>
            </form>
          </div>
        </main>
      );
    }

    const handleAuth = async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitting) return;
      if (mode === 'forgot') {
        const cleanEmail = email.trim();
        if (!cleanEmail) {
          setAuthMsg({ ok: false, text: 'Enter your account email to receive reset steps.' });
          return;
        }
        if (!isApiEnabled()) {
          setAuthMsg({
            ok: true,
            text: `Reset email requests require connecting the Django backend (VITE_API_URL) and SMTP email settings. No email was sent in local preview mode.`,
          });
          return;
        }
        setSubmitting(true);
        try {
          const res = await authService.requestPasswordReset(cleanEmail);
          setAuthMsg({
            ok: true,
            text:
              res.detail ||
              'If an account matches that email, a password reset link has been sent.',
          });
        } catch (err) {
          setAuthMsg({
            ok: false,
            text:
              err instanceof Error ? err.message : 'Unable to send reset request right now.',
          });
        } finally {
          setSubmitting(false);
        }
        return;
      }
      setSubmitting(true);
      try {
        if (mode === 'login') {
          const res = await loginAsync(email, password);
          setAuthMsg({ ok: res.ok, text: res.message });
        } else {
          const res = await registerAsync({ firstName, lastName, email, password });
          setAuthMsg({ ok: res.ok, text: res.message });
        }
      } finally {
        setSubmitting(false);
      }
    };

    const quickLogin = (demoEmail: string, demoPassword: string) => {
      login(demoEmail, demoPassword);
    };

    return (
      <main className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <div className="border border-[#E5E5E5] bg-white p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#467867]">
            {t('account.club')}
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-black">
            {mode === 'login'
              ? t('account.signIn')
              : mode === 'register'
                ? t('account.createAccount')
                : t('account.resetPassword')}
          </h1>

          {/* Mode Tabs */}
          <div className="mt-5 flex border-b border-[#E5E5E5]">
            {(
              [
                { id: 'login', label: t('account.signIn') },
                { id: 'register', label: t('account.register') },
                { id: 'forgot', label: t('account.forgot') },
              ] as { id: AuthMode; label: string }[]
            ).map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => {
                  setMode(tabItem.id);
                  setAuthMsg(null);
                }}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  mode === tabItem.id
                    ? 'border-black text-black'
                    : 'border-transparent text-[#767677] hover:text-black'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuth} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('account.firstName')}
                  </label>
                  <input
                    required
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('account.lastName')}
                  </label>
                  <input
                    required
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                {t('account.email')}
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('account.password')}
                </label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
            )}

            {authMsg && (
              <p className={`text-xs ${authMsg.ok ? 'text-[#467867]' : 'text-red-600'}`}>
                {authMsg.text}
              </p>
            )}

            <button
              type="submit"
              className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <span>
                {mode === 'login'
                  ? t('account.signIn')
                  : mode === 'register'
                    ? t('account.joinClub')
                    : t('account.sendReset')}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Local Demo Access */}
          <div className="mt-7 border-t border-[#E5E5E5] pt-5 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
              {t('account.quickPreview')}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => quickLogin('alex.mercer@example.com', 'password123')}
                className="border border-[#D4D4D4] py-2 text-xs font-semibold text-black hover:border-black transition-colors cursor-pointer"
              >
                {t('account.customerDemo')}
              </button>
              <button
                type="button"
                onClick={() => quickLogin('admin@sportify.store', 'admin123')}
                className="border border-black bg-[#F5F5F5] py-2 text-xs font-semibold text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                {t('account.adminDemo')}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const userOrders = orders.filter(
    (o) =>
      user.role === 'admin' ||
      o.customerEmail.toLowerCase() === user.email.toLowerCase() ||
      o.userId === user.id
  );
  const recentOrders = userOrders.slice(0, 4);
  const tier = computeClubTier(user.clubPoints);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      firstName: editFirst.trim() || user.firstName,
      lastName: editLast.trim() || user.lastName,
      phone: editPhone.trim(),
    });
  };

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !addrPostal.trim()) {
      addToast('Complete street, city, and postal code', 'error');
      return;
    }
    addAddress({
      label: addrLabel.trim() || 'Address',
      fullName: `${user.firstName} ${user.lastName}`,
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim() || 'N/A',
      postalCode: addrPostal.trim(),
      country: addrCountry.trim() || 'Ethiopia',
      phone: user.phone ?? '',
      isDefault: addrDefault,
    });
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrPostal('');
    setAddrDefault(false);
  };

  return (
    <>
      <main
        className={`mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10 ${
          invoiceOrder ? 'print:hidden' : ''
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
          <div>
            <p className="text-xs font-medium text-[#666666]">
              {user.role === 'admin' ? 'Administrator Account' : 'Sportify Club Member'} · Since{' '}
              {user.memberSince}
            </p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
              {user.firstName} {user.lastName}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="inline-flex h-10 items-center gap-2 bg-[#467867] px-4 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90"
              >
                <ShieldCheck className="h-4 w-4" /> {t('account.openAdmin')}
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" /> {t('account.signOut')}
            </button>
          </div>
        </div>

        {/* Loyalty Tier & Stats Band */}
        <section className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="bg-black p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#7FB8A3]" />
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#A8D5C5]">
                  {t('account.clubTier')}
                </span>
              </div>
              <span className="font-display text-2xl font-extrabold uppercase tracking-wide">
                {tier.currentTier}
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-neutral-300 tabular-nums mb-1.5">
                <span>{user.clubPoints.toLocaleString()} Club Points</span>
                <span>
                  {tier.nextTier
                    ? `${tier.pointsToNext.toLocaleString()} pts to ${tier.nextTier}`
                    : 'Highest Tier Unlocked'}
                </span>
              </div>
              <div className="h-2 w-full bg-white/15">
                <div
                  className="h-full bg-[#467867] transition-all"
                  style={{ width: `${tier.progressPct}%` }}
                />
              </div>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-1.5 text-xs text-neutral-300 sm:grid-cols-2">
              {tier.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#7FB8A3] shrink-0" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#F5F5F5] p-5 flex flex-col justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
                {t('account.totalOrders')}
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold text-black tabular-nums">
                {userOrders.length}
              </p>
              <Link
                to="/orders"
                className="mt-2 text-xs font-semibold text-black underline underline-offset-4"
              >
                {t('account.trackOrders')}
              </Link>
            </div>
            <Link
              to="/wishlist"
              className="bg-[#F5F5F5] p-5 flex flex-col justify-between hover:bg-black hover:text-white transition-colors"
            >
              <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
                {t('account.savedWishlist')}
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">
                {wishlist.length}
              </p>
              <span className="mt-2 text-xs font-semibold underline underline-offset-4">
                {t('account.viewSaved')}
              </span>
            </Link>
          </div>
        </section>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Profile editor */}
          <section className="border border-[#E5E5E5] bg-white p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
              <UserIcon className="h-5 w-5" /> {t('account.profileDetails')}
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('account.firstName')}
                  </label>
                  <input
                    type="text"
                    value={editFirst}
                    onChange={(e) => setEditFirst(e.target.value)}
                    placeholder={user.firstName}
                    className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('account.lastName')}
                  </label>
                  <input
                    type="text"
                    value={editLast}
                    onChange={(e) => setEditLast(e.target.value)}
                    placeholder={user.lastName}
                    className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('account.email')}
                </label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="h-10 w-full border border-[#E5E5E5] bg-[#F5F5F5] px-3 text-sm text-[#666666]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('account.phone')}
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder={user.phone || '+1 555-0194'}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <button
                type="submit"
                className="h-10 bg-black px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer"
              >
                {t('account.saveChanges')}
              </button>
            </form>
          </section>

          {/* Saved Addresses */}
          <section className="border border-[#E5E5E5] bg-white p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
              <MapPin className="h-5 w-5" /> {t('account.savedAddresses')}
            </h2>
            <ul className="mt-4 space-y-3">
              {user.addresses.length === 0 ? (
                <p className="text-sm text-[#666666]">
                  No addresses saved yet. Add one below for faster checkout.
                </p>
              ) : (
                user.addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className={`flex items-start justify-between gap-3 p-3.5 text-sm border ${
                      addr.isDefault ? 'border-black bg-[#F5F5F5]' : 'border-[#E5E5E5] bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-black">{addr.label}</p>
                        {addr.isDefault && (
                          <span className="bg-black px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-[#444444] mt-0.5">{addr.street}</p>
                      <p className="text-xs text-[#666666]">
                        {addr.city}, {addr.state} {addr.postalCode} · {addr.country}
                      </p>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="mt-1.5 text-[11px] font-semibold text-[#467867] underline underline-offset-2 hover:text-black cursor-pointer"
                        >
                          Set as default
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAddress(addr.id)}
                      aria-label={`Remove ${addr.label} address`}
                      className="text-[#767677] hover:text-red-600 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))
              )}
            </ul>

            <form onSubmit={handleAddAddr} className="mt-5 border-t border-[#EFEFEF] pt-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-black">Add New Address</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
                <input
                  type="text"
                  value={addrCountry}
                  onChange={(e) => setAddrCountry(e.target.value)}
                  placeholder="Country"
                  className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
              </div>
              <input
                type="text"
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Street address *"
                className="h-10 w-full border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City *"
                  className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
                <input
                  type="text"
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State / Region"
                  className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
                <input
                  type="text"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  placeholder="Postal *"
                  className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-[#444444] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrDefault}
                    onChange={(e) => setAddrDefault(e.target.checked)}
                    className="h-4 w-4 accent-black"
                  />
                  <span>Set as default shipping address</span>
                </label>
                <button
                  type="submit"
                  className="h-9 border border-black px-5 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Recent Orders */}
        <section className="mt-10 border border-[#E5E5E5] bg-white">
          <div className="flex items-center justify-between border-b border-[#EFEFEF] px-6 py-4">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {t('account.recentOrders')}
            </h2>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-black hover:underline"
            >
              {t('account.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#666666]">
              You haven&apos;t placed any orders yet.{' '}
              <Link to="/catalog" className="font-semibold text-black underline underline-offset-4">
                Start shopping
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
                  <tr>
                    <th className="px-6 py-3">Order</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-6 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEF]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-6 py-3 font-bold text-black tabular-nums">
                        {order.id}
                        <p className="text-[11px] font-normal text-[#666666]">
                          {order.trackingNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#666666] tabular-nums">
                        {order.createdAt}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold uppercase tracking-wider ${
                            order.status === 'Cancelled' ? 'text-red-600' : 'text-[#467867]'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        ${order.total.toFixed(2)}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(order)}
                          className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] px-2.5 text-xs font-semibold text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </>
  );
};
