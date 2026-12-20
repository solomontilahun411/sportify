import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LogOut, MapPin, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

type AuthMode = 'login' | 'register' | 'forgot';

export const AccountPage: React.FC = () => {
  const { user, login, loginAsync, registerAsync, logout, updateProfile, addAddress, removeAddress, wishlist } =
    useAuth();
  const { orders, addToast } = useStore();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
  const [addrPostal, setAddrPostal] = useState('');

  if (!user) {
    const handleAuth = async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitting) return;
      if (mode === 'forgot') {
        if (!email.trim()) {
          setAuthMsg({ ok: false, text: 'Enter your account email to receive reset steps.' });
          return;
        }
        setAuthMsg({
          ok: true,
          text: `If an account exists for ${email}, a password reset instruction link would be sent via your backend email service.`,
        });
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
            Sportify Club
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-black">
            {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>

          {/* Mode Tabs */}
          <div className="mt-5 flex border-b border-[#E5E5E5]">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'register', label: 'Register' },
                { id: 'forgot', label: 'Forgot' },
              ] as { id: AuthMode; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id);
                  setAuthMsg(null);
                }}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  mode === t.id
                    ? 'border-black text-black'
                    : 'border-transparent text-[#767677] hover:text-black'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuth} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    First Name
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
                    Last Name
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
                Email Address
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
                  Password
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
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Join Sportify Club'
                    : 'Send Reset Link'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Local Demo Access */}
          <div className="mt-7 border-t border-[#E5E5E5] pt-5 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
              Quick Preview Accounts (Local Session)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => quickLogin('alex.mercer@example.com', 'password123')}
                className="border border-[#D4D4D4] py-2 text-xs font-semibold text-black hover:border-black transition-colors cursor-pointer"
              >
                Customer Account
              </button>
              <button
                type="button"
                onClick={() => quickLogin('admin@sportify.store', 'admin123')}
                className="border border-black bg-[#F5F5F5] py-2 text-xs font-semibold text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                Admin Account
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

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      firstName: editFirst || user.firstName,
      lastName: editLast || user.lastName,
      phone: editPhone,
    });
  };

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !addrPostal.trim()) {
      addToast('Complete street, city, and postal code', 'error');
      return;
    }
    addAddress({
      label: addrLabel || 'Address',
      fullName: `${user.firstName} ${user.lastName}`,
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: 'OR',
      postalCode: addrPostal.trim(),
      country: 'United States',
      phone: user.phone ?? '',
    });
    setAddrStreet('');
    setAddrCity('');
    setAddrPostal('');
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="text-xs font-medium text-[#666666]">
            {user.role === 'admin' ? 'Administrator Account' : 'Sportify Club Member'} · Since {user.memberSince}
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
              <ShieldCheck className="h-4 w-4" /> Open Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Quick stats row */}
      <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs uppercase tracking-wider text-[#666666]">Club Points</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {user.clubPoints.toLocaleString()}
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs uppercase tracking-wider text-[#666666]">Orders</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {userOrders.length}
          </p>
        </div>
        <Link to="/wishlist" className="bg-[#F5F5F5] p-5 hover:bg-black hover:text-white transition-colors col-span-2 sm:col-span-1">
          <p className="text-xs uppercase tracking-wider opacity-70">Saved Wishlist</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {wishlist.length}
          </p>
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Profile editor */}
        <section className="border border-[#E5E5E5] p-6">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
            <UserIcon className="h-5 w-5" /> Profile Details
          </h2>
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  First Name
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
                  Last Name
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
                Email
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
                Phone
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
              Save Changes
            </button>
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="border border-[#E5E5E5] p-6">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
            <MapPin className="h-5 w-5" /> Saved Addresses
          </h2>
          <ul className="mt-4 space-y-3">
            {user.addresses.length === 0 ? (
              <p className="text-sm text-[#666666]">No addresses saved yet.</p>
            ) : (
              user.addresses.map((addr) => (
                <li key={addr.id} className="flex items-start justify-between bg-[#F5F5F5] p-3.5 text-sm">
                  <div>
                    <p className="font-bold text-black">{addr.label}</p>
                    <p className="text-[#444444]">{addr.street}</p>
                    <p className="text-xs text-[#666666]">
                      {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAddress(addr.id)}
                    aria-label="Remove address"
                    className="text-[#767677] hover:text-black p-1 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>

          <form onSubmit={handleAddAddr} className="mt-5 border-t border-[#EFEFEF] pt-4 space-y-3">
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
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="h-10 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
              />
            </div>
            <input
              type="text"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="Street address"
              className="h-10 w-full border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={addrPostal}
                onChange={(e) => setAddrPostal(e.target.value)}
                placeholder="Postal code"
                className="h-10 flex-1 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
              />
              <button
                type="submit"
                className="h-10 border border-black px-4 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
};
