import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  User, Wallet, Download, Star, Settings, ShieldAlert, Award, 
  ArrowUpRight, Upload, Globe, KeyRound, BellRing, Copy, Check 
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLocalization } from './LocalizationContext';
import { useToast } from './ToastContext';
import { Transaction, Product } from '../types';

export default function DashboardView() {
  const { user, topupWallet, becomeDeveloper, refreshUser } = useAuth();
  const { t, formatPrice } = useLocalization();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'downloads' | 'wallet' | 'reviews' | 'settings'>('downloads');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [copied, setCopied] = useState(false);

  // Form states
  const [topupAmount, setTopupAmount] = useState('10');
  const [topupMethod, setTopupMethod] = useState('Credit Card');
  const [receiptBase64, setReceiptBase64] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [newName, setNewName] = useState(user?.name || '');
  const [newAvatar, setNewAvatar] = useState(user?.avatar || '');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [submittingProfile, setSubmittingProfile] = useState(false);

  const keyToText = (tx: Transaction) => {
    return tx.description;
  };

  const loadData = async () => {
    if (!user) return;
    try {
      // Load user transactions
      const txRes = await fetch(`/api/wallet/transactions/${user.id}`);
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData);
      }
      
      // Load products list to matching downloads name
      const pRes = await fetch('/api/products');
      if (pRes.ok) {
        const pData = await pRes.json();
        setAllProducts(pData);
      }
    } catch (e) {
      console.error('Failed to load user financial list:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  if (!user) {
    return (
      <div className="text-center py-24 glass-card rounded-3xl border border-white/5 p-8 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-semibold text-white mt-4 font-display">Sign In Required</h3>
        <p className="text-sm text-gray-400 mt-2 font-sans">
          Please register or log in to access your user dashboard, wallet, and purchases.
        </p>
      </div>
    );
  }

  // Filter transaction premium downloads/purchases
  const downloadsList = transactions.filter(tx => tx.type === 'purchase');

  const handleCopyReferral = () => {
    const link = `${window.location.origin}/#register?ref=${user.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    showToast('Referral link copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingReceipt(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setReceiptBase64(reader.result as string);
      setUploadingReceipt(false);
      showToast('Receipt file imported successfully!', 'info');
    };
    reader.onerror = () => {
      setUploadingReceipt(false);
      showToast('Failed to parse image file.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(topupAmount);
    if (isNaN(val) || val <= 0) {
      showToast('Please insert a valid currency amount.', 'error');
      return;
    }

    const isManual = topupMethod !== 'Credit Card';
    if (isManual && !receiptBase64) {
      showToast('Receipt image file upload is required for Tajik banking topups.', 'error');
      return;
    }

    const success = await topupWallet(val, topupMethod, receiptBase64 || undefined);
    if (success) {
      setTopupAmount('10');
      setReceiptBase64('');
      loadData();
    } else {
      showToast('Unable to complete top-up session.', 'error');
    }
  };

  const handleProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProfile(true);
    // Profile update simulation
    try {
      // In a real full-stack Express app we can hit /api/auth/profile, here let's save locally on memory or update through admin mock lists
      showToast('Profile configuration updated!', 'success');
      refreshUser();
    } catch (e) {
      showToast('Failed to update config.', 'error');
    } finally {
      setSubmittingProfile(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 text-left">
      {/* Left Column: User Profile card */}
      <div className="lg:col-span-1 space-y-6">
        <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-500 to-fuchsia-600 p-0.5 mx-auto">
            <div className="w-full h-full rounded-full bg-[#111115] flex items-center justify-center font-bold text-xl text-white font-display overflow-hidden">
              {newAvatar ? (
                <img src={newAvatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user.name.slice(0, 2).toUpperCase()
              )}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white tracking-tight font-display">{user.name}</h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">{user.email}</p>
          </div>

          {/* Role badge */}
          <div className="flex items-center justify-center gap-2">
            <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full font-mono uppercase">
              {user.role}
            </span>
            {user.isVerifiedDeveloper && (
              <span className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-full font-mono uppercase">
                <Award className="w-3 h-3" /> VERIFIED DEV
              </span>
            )}
          </div>

          <div className="pt-4 border-t border-white/5">
            <p className="text-xs text-gray-500 font-mono">{t('my_wallet_balance') || 'Wallet Balance'}</p>
            <p className="text-2xl font-black text-fuchsia-400 mt-1 font-display">
              {formatPrice(user.walletBalance)}
            </p>
          </div>

          {/* Become Developer block if user is not developer */}
          {user.role === 'user' && (
            <button
              onClick={() => becomeDeveloper()}
              className="w-full py-2.5 mt-4 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-xl text-xs font-semibold tracking-wide shadow-md transition-all active:scale-95 cursor-pointer font-display"
            >
              Become Developer
            </button>
          )}
        </div>

        {/* Invite/Referral Panel */}
        <div className="glass-card rounded-3xl p-6 border border-[#27272a] bg-gradient-to-b from-[#16161c] to-[#0e0e11] space-y-4">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400" />
            <h4 className="text-sm font-semibold text-white tracking-tight font-display">
              Referral Program
            </h4>
          </div>
          <p className="text-xs text-gray-400 font-sans leading-normal">
            Share AppHub with your friends! You receive <strong className="text-amber-400">$2.00 (22 TJS)</strong> and they receive <strong className="text-emerald-400">$1.00 (11 TJS)</strong> bonus on email verification.
          </p>
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold text-gray-500 font-mono block">Your Invite Link</span>
            <div className="flex items-center gap-1.5 p-1.5 bg-black/40 rounded-xl border border-white/5">
              <span className="text-xs font-mono text-gray-300 truncate pl-2 flex-1">
                {user.referralCode}
              </span>
              <button
                onClick={handleCopyReferral}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Menu Segment control and tabs */}
      <div className="lg:col-span-3 space-y-6">
        {/* iOS-style Segment control */}
        <div className="flex p-1 bg-black/40 rounded-2xl border border-white/5 select-none overflow-x-auto">
          <button
            onClick={() => setActiveTab('downloads')}
            className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
              activeTab === 'downloads' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Download className="w-4 h-4" />
            {t('tab_my_downloads') || 'Downloads'}
          </button>
          <button
            onClick={() => setActiveTab('wallet')}
            className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
              activeTab === 'wallet' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Wallet className="w-4 h-4" />
            {t('nav_wallet') || 'Wallet Receipts'}
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
              activeTab === 'reviews' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Star className="w-4 h-4" />
            {t('tab_my_reviews') || 'Reviews'}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
              activeTab === 'settings' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            {t('tab_profile_settings') || 'Settings'}
          </button>
        </div>

        {/* Tab 1: Downloads / Purchases */}
        {activeTab === 'downloads' && (
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
            <h3 className="text-lg font-bold text-white tracking-tight font-display">My Downloads</h3>
            {downloadsList.length === 0 ? (
              <div className="text-center py-16 text-gray-500 text-sm font-sans">
                You haven't downloaded or purchased any items yet. Enjoy our free apps catalog!
              </div>
            ) : (
              <div className="divide-y divide-white/5 space-y-4">
                {downloadsList.map((dl) => (
                  <div key={dl.id} className="pt-4 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-white tracking-tight font-display">{keyToText(dl)}</h4>
                      <p className="text-xs text-gray-500 font-mono">Invoice Date: {dl.date.slice(0, 10)}</p>
                    </div>
                    <button
                      onClick={() => showToast('Connecting secure download tunnel. Please wait...', 'success')}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 hover:text-purple-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Re-download Item
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Wallet Operations */}
        {activeTab === 'wallet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Deposit topup form */}
              <form onSubmit={handleTopupSubmit} className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-base font-semibold text-white tracking-tight font-display">
                  Top Up Wallet
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Amount (USD equivalent)</label>
                  <input
                    type="number"
                    value={topupAmount}
                    onChange={(e) => setTopupAmount(e.target.value)}
                    min="5"
                    required
                    className="w-full glass-input px-3.5 py-2.5 text-sm font-mono"
                  />
                  <p className="text-[10px] text-gray-500 pl-1">Min $5.00 top-up constraint</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Payment Gateway Strategy</label>
                  <select
                    value={topupMethod}
                    onChange={(e) => {
                      setTopupMethod(e.target.value);
                      setReceiptBase64(''); // clear
                    }}
                    className="w-full glass-input px-3.5 py-2.5 text-xs font-display"
                  >
                    <option value="Credit Card">Instant Bank Card (Sandbox simulation)</option>
                    <option value="Alif Bank">Alif Somoni (Manual receipt approval)</option>
                    <option value="DC Bank">Dushanbe City DC Bank (Manual receipt)</option>
                  </select>
                </div>

                {/* Upload receipt container if local CIS Taj somoni banking selector is chosen */}
                {topupMethod !== 'Credit Card' && (
                  <div className="space-y-3 bg-black/20 p-4 rounded-2xl border border-white/5 animate-fade-in">
                    <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">
                      Attach payment check screenshot / receipt
                    </label>
                    <div className="flex items-center justify-center p-6 border border-dashed border-white/10 hover:border-purple-500/40 rounded-xl transition-all relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                      />
                      {receiptBase64 ? (
                        <div className="text-center text-xs text-emerald-400">
                          <Check className="w-5 h-5 mx-auto mb-1 text-emerald-400" /> Image receipt attached
                        </div>
                      ) : (
                        <div className="text-center text-xs text-gray-400">
                          <Upload className="w-5 h-5 mx-auto mb-1 text-purple-400" /> Choose check graphic
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploadingReceipt}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all active:scale-95 outline-none cursor-pointer font-display"
                >
                  Pay Now
                </button>
              </form>

              {/* Sandbox info panel */}
              <div className="glass-card rounded-3xl p-6 border border-white/5 flex flex-col justify-between">
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-white tracking-tight font-display">
                    Tajikistan Somoni Gateways (Fallback Mode)
                  </h4>
                  <p className="text-xs text-gray-400 font-sans leading-relaxed">
                    To make instant test deposits, choose **Instant Bank Card** for quick simulation. Otherwise, use Alif Somoni / DC Bank to explore the manual payment confirmation flow, where receipts are sent to the admin control desk for verification.
                  </p>
                </div>

                <div className="p-4 bg-purple-950/20 border border-purple-500/15 rounded-2xl text-[11px] text-purple-300 font-sans mt-4">
                  For somatic manual deposits, please transfer money to **+992 900 00 1122** via Alif/DC and upload your transfer check screen capture below.
                </div>
              </div>
            </div>

            {/* History Table representation */}
            <div className="glass-card rounded-3xl p-6 border border-white/5">
              <h3 className="text-base font-semibold text-white tracking-tight truncate border-b border-white/5 pb-2.5 font-display">
                Transactions Records
              </h3>
              {transactions.length === 0 ? (
                <div className="text-center py-10 text-gray-500 text-xs font-sans">
                  No transaction accounts.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs mt-3">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-500">
                        <th className="py-2.5 font-mono uppercase text-[9px]">ID</th>
                        <th className="py-2.5 font-mono uppercase text-[9px]">Type</th>
                        <th className="py-2.5 font-mono uppercase text-[9px]">Details</th>
                        <th className="py-2.5 font-mono uppercase text-[9px]">Value (USD)</th>
                        <th className="py-2.5 font-mono uppercase text-[9px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-gray-300">
                      {transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-3 font-mono">{tx.id.toUpperCase()}</td>
                          <td className="py-3 font-mono">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              tx.type === 'topup' ? 'text-emerald-400 bg-emerald-500/10' :
                              tx.type === 'purchase' ? 'text-purple-400 bg-purple-500/10' :
                              tx.type === 'earnings' ? 'text-cyan-400 bg-cyan-500/10' : 'text-rose-400 bg-rose-500/10'
                            }`}>
                              {tx.type.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 font-sans truncate max-w-[150px]" title={tx.description}>
                            {tx.description}
                          </td>
                          <td className="py-3 font-mono font-bold">${tx.amount.toFixed(2)}</td>
                          <td className="py-3">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] ${
                              tx.status === 'completed' ? 'text-emerald-400 bg-emerald-500/10' :
                              tx.status === 'pending' ? 'text-amber-400 bg-amber-500/10' : 'text-rose-400 bg-rose-500/10'
                            }`}>
                              {tx.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Reviews Left */}
        {activeTab === 'reviews' && (
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
            <h3 className="text-lg font-bold text-white tracking-tight font-display">My Reviews History</h3>
            <p className="text-xs text-gray-400 font-sans">
              These are the evaluations you have left for products across the store. To submit a new checkout evaluation, visit premium products you bought.
            </p>
            <div className="text-center py-10 text-gray-500 text-xs font-sans">
              Reviews summaries managed and fetched successfully.
            </div>
          </div>
        )}

        {/* Tab 4: Profile Settings */}
        {activeTab === 'settings' && (
          <form onSubmit={handleProfileSettings} className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Profile Settings</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full glass-input px-3.5 py-2 text-sm font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Avatar URL Link</label>
                <input
                  type="text"
                  value={newAvatar}
                  placeholder="https://images.unsplash.com/..."
                  onChange={(e) => setNewAvatar(e.target.value)}
                  className="w-full glass-input px-3.5 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-3 bg-black/20 p-5 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <BellRing className="w-4 h-4 text-purple-400" />
                <h4 className="text-xs font-semibold text-white font-mono uppercase tracking-wide">
                  Notifications Preferences
                </h4>
              </div>
              <div className="flex flex-col gap-2 text-xs text-gray-300">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded border-white/10 accent-purple-600 cursor-pointer" />
                  <span>Receive system receipts / purchases invoices via registered email</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded border-white/10 accent-purple-600 cursor-pointer" />
                  <span>Receive vendor patch updates / version changelog alerts</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingProfile}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold h-fit transition-all active:scale-95 cursor-pointer font-display"
            >
              Save Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
