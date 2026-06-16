import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Laptop, Wallet, Star, ShieldAlert, Award, ArrowUpRight, 
  Upload, Globe, KeyRound, BellRing, Settings, Sliders, ChevronDown, 
  Trash2, FileDown, Check, X, Shield, Plus, Edit2, ToggleLeft, ToggleRight, Mail
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLocalization } from './LocalizationContext';
import { useToast } from './ToastContext';
import { 
  User, Product, Transaction, SliderSlide, SiteSettings, 
  AbuseReport, WithdrawalRequest 
} from '../types';

export default function AdminPanel() {
  const { user } = useAuth();
  const { t, formatPrice, settings, refreshSettings } = useLocalization();
  const { showToast } = useToast();

  const [activeSegment, setActiveSegment] = useState<'kpis' | 'moderation' | 'slides' | 'users' | 'settings' | 'financials'>('kpis');

  // KPI states
  const [kpis, setKpis] = useState({
    totalUsers: 0,
    totalDevs: 0,
    totalProducts: 0,
    totalRevenue: 0,
    pendingApprovals: 0,
    pendingWithdrawals: 0,
    pendingReceipts: 0
  });

  // Database lists
  const [pendingProducts, setPendingProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [reports, setReports] = useState<AbuseReport[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [pendingReceiptsList, setPendingReceiptsList] = useState<Transaction[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [slidesList, setSlidesList] = useState<SliderSlide[]>([]);

  // Search filter inside users
  const [userQuery, setUserQuery] = useState('');

  // Rejection modal context
  const [rejectingProduct, setRejectingProduct] = useState<Product | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Settings states
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [siteName, setSiteName] = useState('AppHub Market');
  const [contactEmail, setContactEmail] = useState('support@apphub.market');
  const [rateTJS, setRateTJS] = useState('10.9');
  const [rateRUB, setRateRUB] = useState('92.5');

  // SMTP Settings states
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('AppHub Market <noreply@apphub.market>');

  // New Translation state
  const [transLang, setTransLang] = useState<'tg' | 'ru' | 'en'>('en');
  const [transKey, setTransKey] = useState('');
  const [transValue, setTransValue] = useState('');

  // Slide CRUD state
  const [editingSlide, setEditingSlide] = useState<SliderSlide | null>(null);
  const [slideTitle, setSlideTitle] = useState('');
  const [slideSub, setSlideSub] = useState('');
  const [slideImage, setSlideImage] = useState('');
  const [slideButtonText, setSlideButtonText] = useState('Explore');
  const [slideButtonLink, setSlideButtonLink] = useState('/market');
  const [slideActive, setSlideActive] = useState(true);

  const loadAdminMetrics = async () => {
    try {
      // KPIs
      const kRes = await fetch('/api/admin/kpis');
      if (kRes.ok) setKpis(await kRes.json());

      // Products
      const pRes = await fetch('/api/products');
      if (pRes.ok) {
        const pList: Product[] = await pRes.json();
        setAllProducts(pList);
        // We also fetch direct server database for pending list
        // Filter down pending
        const prRes = await fetch('/api/products'); // fallback simulation
        if (prRes.ok) {
          const prList: Product[] = await prRes.json();
          setPendingProducts(prList.filter(p => p.status === 'pending'));
        }
      }

      // Reports
      const repRes = await fetch('/api/admin/reports');
      if (repRes.ok) setReports(await repRes.json());

      // Withdrawals
      const wRes = await fetch('/api/admin/withdrawals');
      if (wRes.ok) setWithdrawals(await wRes.json());

      // Receipts
      const rRes = await fetch('/api/admin/receipts');
      if (rRes.ok) setPendingReceiptsList(await rRes.json());

      // Users
      const uRes = await fetch('/api/admin/users');
      if (uRes.ok) setUsersList(await uRes.json());

      // Slides
      const sRes = await fetch('/api/slides');
      if (sRes.ok) setSlidesList(await sRes.json());

      // Current Settings setup
      if (settings) {
        setMaintenanceMode(settings.maintenanceMode);
        setSiteName(settings.siteName);
        setContactEmail(settings.contactEmail);
        setRateTJS(settings.exchangeRates.TJS.toString());
        setRateRUB(settings.exchangeRates.RUB.toString());
        
        // SMTP custom configs
        setSmtpHost(settings.smtpHost || 'smtp.gmail.com');
        setSmtpPort(settings.smtpPort || '465');
        setSmtpUser(settings.smtpUser || '');
        setSmtpPass(settings.smtpPass || '');
        setSmtpFrom(settings.smtpFrom || 'AppHub Market <noreply@apphub.market>');
      }
    } catch (e) {
      console.error('Failed to load admin systems:', e);
    }
  };

  useEffect(() => {
    loadAdminMetrics();
  }, [activeSegment, settings]);

  if (!user || (user.role !== 'admin' && user.role !== 'superadmin')) {
    return (
      <div className="text-center py-24 glass-card rounded-3xl border border-white/5 p-8 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto animate-pulse" />
        <h3 className="text-lg font-semibold text-white mt-4 font-display">Access Forbidden</h3>
        <p className="text-sm text-gray-400 mt-2 font-sans">
          This panel is protected. Only administrative profiles possess clearance credentials.
        </p>
      </div>
    );
  }

  const handleApproveProduct = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/products/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved' })
      });
      if (res.ok) {
        showToast('Developer product approved successfully.', 'success');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Action failed.', 'error');
    }
  };

  const handleRejectProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingProduct) return;

    try {
      const res = await fetch(`/api/admin/products/${rejectingProduct.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected', rejectionReason })
      });
      if (res.ok) {
        showToast('Product draft rejected. Notification sent to developer.', 'info');
        setRejectingProduct(null);
        setRejectionReason('');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Server error.', 'error');
    }
  };

  const handleResolveReport = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/reports/${id}/resolve`, {
        method: 'POST'
      });
      if (res.ok) {
        showToast('Abuse ticket resolved.', 'success');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Resolution trigger failed.', 'error');
    }
  };

  const handleWithdrawalStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        showToast(`Withdrawal request marked as ${status}.`, 'success');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Approval action failure.', 'error');
    }
  };

  const handleReceiptStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/receipts/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        showToast(`Receipt transaction verification marked ${status}.`, 'success');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Receipt moderation failed.', 'error');
    }
  };

  const handleBanUser = async (id: string, banState: boolean) => {
    const reason = banState ? prompt('Reason for account suspension:') : '';
    if (banState && reason === null) return; // cancel

    try {
      const res = await fetch(`/api/admin/users/${id}/ban`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ban: banState, reason: reason || 'Violation of AppHub terms' })
      });
      if (res.ok) {
        showToast(banState ? 'User banned.' : 'User unbanned.', 'info');
        loadAdminMetrics();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleChangeRole = async (id: string, role: string) => {
    try {
      const res = await fetch(`/api/admin/users/${id}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      if (res.ok) {
        showToast('Account user role updated.', 'success');
        loadAdminMetrics();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // General Settings
      const setRes = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          siteName, 
          maintenanceMode, 
          contactEmail,
          smtpHost,
          smtpPort,
          smtpUser,
          smtpPass,
          smtpFrom
        })
      });

      // Rates
      const ratesRes = await fetch('/api/admin/settings/rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ TJS: rateTJS, RUB: rateRUB })
      });

      if (setRes.ok && ratesRes.ok) {
        showToast('Site configuration settings updated.', 'success');
        refreshSettings(); // refresh localization rates
      }
    } catch (e) {
      showToast('Problem updating site configuration.', 'error');
    }
  };

  const handleSaveDictionaryString = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transKey || !transValue) return;

    try {
      const res = await fetch('/api/admin/settings/dict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: transLang, key: transKey, value: transValue })
      });
      if (res.ok) {
        showToast(`Saved localized [${transLang}] string: ${transKey}`, 'success');
        setTransKey('');
        setTransValue('');
        refreshSettings();
      }
    } catch (e) {
      showToast('Localization string update failed.', 'error');
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: slideTitle,
      subtitle: slideSub,
      image: slideImage,
      buttonText: slideButtonText,
      buttonLink: slideButtonLink,
      active: slideActive
    };

    try {
      const url = editingSlide ? `/api/admin/slides/${editingSlide.id}` : '/api/admin/slides';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showToast(editingSlide ? 'Slide updated successfully.' : 'New slide added to rotation.', 'success');
        setEditingSlide(null);
        setSlideTitle('');
        setSlideSub('');
        setSlideImage('');
        loadAdminMetrics();
      }
    } catch (e) {
      showToast('Action failed.', 'error');
    }
  };

  const handleDeleteSlide = async (id: string) => {
    if (!confirm('Are you sure you want to delete this slide?')) return;
    try {
      const res = await fetch(`/api/admin/slides/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Slide removed.', 'info');
        loadAdminMetrics();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredUsers = usersList.filter(u => 
    u.name.toLowerCase().includes(userQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(userQuery.toLowerCase()) ||
    u.id.toLowerCase().includes(userQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 text-left">
      {/* Side segment controls */}
      <div className="lg:col-span-1 space-y-3">
        <div className="p-3 bg-black/40 rounded-2xl border border-white/5 flex flex-col gap-1 text-xs">
          <button
            onClick={() => setActiveSegment('kpis')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'kpis' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            Dashboard Overview
          </button>
          <button
            onClick={() => setActiveSegment('moderation')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'moderation' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Laptop className="w-4 h-4" />
            Product Approvals ({pendingProducts.length})
          </button>
          <button
            onClick={() => setActiveSegment('slides')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'slides' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Homepage Slides
          </button>
          <button
            onClick={() => setActiveSegment('users')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'users' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            User Management
          </button>
          <button
            onClick={() => setActiveSegment('financials')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'financials' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Wallet className="w-4 h-4" />
            Financials & Payouts ({withdrawals.filter(w => w.status === 'pending').length})
          </button>
          <button
            onClick={() => setActiveSegment('settings')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all font-semibold font-display tracking-wide cursor-pointer ${
              activeSegment === 'settings' ? 'bg-purple-600 font-bold text-white shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            Site Configurations
          </button>
        </div>
      </div>

      {/* Main Panel views */}
      <div className="lg:col-span-3 space-y-6">
        {/* KPI Panel display */}
        {activeSegment === 'kpis' && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="text-lg font-bold text-white font-display border-b border-white/5 pb-2">Administrative KPIs</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-500 font-mono uppercase">System Users</span>
                <p className="text-3xl font-black text-white font-display">{kpis.totalUsers}</p>
              </div>
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-500 font-mono uppercase">Enroll Publishers</span>
                <p className="text-3xl font-black text-purple-400 font-display">{kpis.totalDevs}</p>
              </div>
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-500 font-mono uppercase">Catalog Products</span>
                <p className="text-3xl font-black text-cyan-400 font-display">{kpis.totalProducts}</p>
              </div>
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-500 font-mono uppercase">Awaiting Sandbox Approvals</span>
                <p className="text-3xl font-black text-amber-500 font-display">{kpis.pendingApprovals}</p>
              </div>
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1">
                <span className="text-[10px] text-gray-500 font-mono uppercase">Pending Withdrawals</span>
                <p className="text-3xl font-black text-rose-500 font-display">{kpis.pendingWithdrawals}</p>
              </div>
              <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-1 bg-gradient-to-tr from-fuchsia-950/10 to-fuchsia-500/5">
                <span className="text-[10px] text-fuchsia-400 font-mono uppercase font-bold">Total Sales Volume</span>
                <p className="text-3xl font-black text-fuchsia-400 font-display">${kpis.totalRevenue.toFixed(2)}</p>
              </div>
            </div>

            <div className="p-6 bg-purple-500/5 rounded-2xl border border-purple-500/10 space-y-3">
              <h4 className="text-sm font-semibold text-white tracking-tight font-display">Financial CSV Reporting</h4>
              <p className="text-xs text-gray-400 leading-relaxed font-sans">
                Export and archive full transactions bookkeeping including buyer details, currency values (Taj Somoni conversions), and payouts references directly into standard comma-separated templates.
              </p>
              <a
                href="/api/admin/export-transactions"
                download
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold font-display shadow-md transition-all active:scale-95"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export Ledger CSV
              </a>
            </div>
          </div>
        )}

        {/* Content Moderation approving */}
        {activeSegment === 'moderation' && (
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Product Approvals</h3>

            {pendingProducts.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-xs font-sans">
                Excellent! All catalog drafts are reviewed.
              </div>
            ) : (
              <div className="divide-y divide-white/5 space-y-6">
                {pendingProducts.map((p) => (
                  <div key={p.id} className="pt-4 first:pt-0 flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[9px] uppercase font-bold bg-purple-500/10 text-purple-400 rounded-md font-mono">
                          {p.category.toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500 font-mono">ID: {p.id}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-white tracking-tight font-display">{p.name}</h4>
                      <p className="text-xs text-gray-400 font-sans leading-relaxed">{p.description}</p>
                      <p className="text-xs text-gray-500 font-mono">Publisher: {p.developerName} • Price: {p.isFree ? 'Free' : `$${p.price.toFixed(2)}`}</p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleApproveProduct(p.id)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Approve Code
                      </button>
                      <button
                        onClick={() => {
                          setRejectingProduct(p);
                          setRejectionReason('');
                        }}
                        className="px-3.5 py-2 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Reject Draft
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Slide Management CRUD */}
        {activeSegment === 'slides' && (
          <div className="space-y-6">
            {/* Slide CRUD Form */}
            <form onSubmit={handleSaveSlide} className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
              <h3 className="text-base font-semibold text-white tracking-tight font-display">
                {editingSlide ? 'Update Hero Slide' : 'Create Hero Slide'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono font-bold text-gray-500">Slide Heading Title</label>
                  <input
                    type="text"
                    required
                    value={slideTitle}
                    onChange={(e) => setSlideTitle(e.target.value)}
                    placeholder="E.g. Hot bots inside Telegram..."
                    className="w-full glass-input px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono font-bold text-gray-500">Image URL Link</label>
                  <input
                    type="text"
                    required
                    value={slideImage}
                    onChange={(e) => setSlideImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full glass-input px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold text-gray-500">Slide Sub-headline catchphrase</label>
                <input
                  type="text"
                  value={slideSub}
                  onChange={(e) => setSlideSub(e.target.value)}
                  placeholder="Summarize slide content brief..."
                  className="w-full glass-input px-3-5 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer font-display"
              >
                {editingSlide ? 'Update Slide' : 'Add Slide'}
              </button>
            </form>

            {/* List slides */}
            <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
              <h4 className="text-sm font-semibold text-white tracking-tight font-display">Rotator Queue</h4>
              <div className="divide-y divide-white/5 space-y-4">
                {slidesList.map((s) => (
                  <div key={s.id} className="pt-4 first:pt-0 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img src={s.image} alt="" className="w-16 h-10 object-cover rounded-lg border border-white/5" />
                      <div>
                        <h4 className="text-xs font-semibold text-white font-display">{s.title}</h4>
                        <p className="text-[10px] text-gray-500 font-mono mt-0.5">{s.buttonLink}</p>
                      </div>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setEditingSlide(s);
                          setSlideTitle(s.title);
                          setSlideSub(s.subtitle);
                          setSlideImage(s.image);
                          setSlideButtonText(s.buttonText);
                          setSlideButtonLink(s.buttonLink);
                          setSlideActive(s.active);
                        }}
                        className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-lg cursor-pointer"
                        aria-label="Edit Slide"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteSlide(s.id)}
                        className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg cursor-pointer"
                        aria-label="Delete Slide"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* User accounts operations */}
        {activeSegment === 'users' && (
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
            <h3 className="text-lg font-bold text-white font-display">User Accounts Admin</h3>

            <input
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search user profiles by name, email, register ID..."
              className="w-full glass-input px-3.5 py-2.5 text-xs font-sans mb-4"
            />

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500">
                    <th className="py-2.5 font-mono">Name/Email</th>
                    <th className="py-2.5 font-mono">Role Status</th>
                    <th className="py-2.5 font-mono">Balance (USD)</th>
                    <th className="py-2.5 text-right font-mono">Suspension Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3">
                        <p className="font-semibold text-white font-display">{u.name}</p>
                        <p className="text-[10px] text-gray-500 font-mono mt-0.5">{u.email}</p>
                      </td>
                      <td className="py-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u.id, e.target.value)}
                          className="bg-zinc-900 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-purple-400"
                        >
                          <option value="user">User</option>
                          <option value="developer">Developer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3 font-mono font-semibold">${u.walletBalance.toFixed(2)}</td>
                      <td className="py-3 text-right">
                        {u.isBanned ? (
                          <button
                            onClick={() => handleBanUser(u.id, false)}
                            className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded text-[10px] font-semibold cursor-pointer"
                          >
                            Unban Profile
                          </button>
                        ) : (
                          <button
                            onClick={() => handleBanUser(u.id, true)}
                            className="px-2 py-1 bg-rose-500/10 text-rose-400 rounded text-[10px] font-semibold cursor-pointer"
                          >
                            Suspend Profile
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Financial & Transactions approval lists */}
        {activeSegment === 'financials' && (
          <div className="space-y-6">
            {/* Dev withdrawals requests list */}
            <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
              <h3 className="text-base font-semibold text-white font-display border-b border-white/5 pb-2">
                Developer Withdrawal Requests ({withdrawals.filter(w => w.status === 'pending').length})
              </h3>
              {withdrawals.length === 0 ? (
                <div className="text-center py-6 text-gray-505 text-xs">
                  No active developer withdrawals.
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-white">{w.developerName} ({w.developerEmail})</p>
                        <p className="text-[10px] text-gray-400 font-mono">Details: {w.paymentDetails}</p>
                        <p className="text-[10px] text-gray-500 font-mono">Sum requested: <strong>${w.amount.toFixed(2)}</strong> ({w.date})</p>
                      </div>

                      {w.status === 'pending' ? (
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => handleWithdrawalStatus(w.id, 'approved')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-semibold cursor-pointer"
                          >
                            Settle Payout
                          </button>
                          <button
                            onClick={() => handleWithdrawalStatus(w.id, 'rejected')}
                            className="px-2.5 py-1 bg-rose-600/10 text-rose-400 rounded text-[10px] font-semibold cursor-pointer"
                          >
                            Reject Payout
                          </button>
                        </div>
                      ) : (
                        <span className={`text-[10px] uppercase font-bold font-mono px-2 py-0.5 rounded ${
                          w.status === 'approved' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/15'
                        }`}>
                          {w.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Manual somoni bank receipt uploads */}
            <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
              <h3 className="text-base font-semibold text-white font-display border-b border-white/5 pb-2">
                Tajik Somoni Receipt Moderation ({pendingReceiptsList.length})
              </h3>
              {pendingReceiptsList.length === 0 ? (
                <div className="text-center py-6 text-gray-505 text-xs">
                  No pending Tajik payment checks to moderate.
                </div>
              ) : (
                <div className="divide-y divide-white/5 text-xs">
                  {pendingReceiptsList.map((tx) => (
                    <div key={tx.id} className="py-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{tx.userName} via {tx.paymentMethod}</p>
                          <p className="text-[10px] text-gray-500 font-mono">Deposit amount: <strong>${tx.amount.toFixed(2)}</strong> ({tx.date})</p>
                        </div>

                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => handleReceiptStatus(tx.id, 'approved')}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-semibold cursor-pointer"
                          >
                            Confirm Deposit
                          </button>
                          <button
                            onClick={() => handleReceiptStatus(tx.id, 'rejected')}
                            className="px-2.5 py-1.5 bg-rose-600/10 text-rose-400 rounded-lg text-[10px] font-semibold cursor-pointer"
                          >
                            Reject Check
                          </button>
                        </div>
                      </div>

                      {/* Display thumbnail of check upload */}
                      {tx.receiptUrl && (
                        <div className="w-fit p-1 bg-zinc-950 rounded-xl border border-white/5 max-w-[200px]">
                          <p className="text-[10px] text-gray-500 pl-1 mb-1 font-mono">Attachment:</p>
                          <img src={tx.receiptUrl} alt="receipt" className="max-h-24 rounded object-contain border border-white/5" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Global Config Settings, Maintenance toggles, Currency editor, Translation dictionary block */}
        {activeSegment === 'settings' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveSettings} className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
              <h3 className="text-lg font-bold text-white font-display border-b border-white/5 pb-2">Global Settings</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Maintenance Toggle */}
                <div className="space-y-3 p-4 bg-black/20 rounded-2xl border border-white/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono uppercase">Maintenance Shield</h4>
                      <p className="text-[10px] text-gray-500 mt-1 pl-0.5">Locks the public market pages</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMaintenanceMode(!maintenanceMode)}
                      className="text-purple-400 focus:outline-none cursor-pointer"
                    >
                      {maintenanceMode ? (
                        <ToggleRight className="w-10 h-10 text-purple-500" />
                      ) : (
                        <ToggleLeft className="w-10 h-10 text-gray-600" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Store Name title</label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full glass-input px-3.5 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Tajik somoni conversion setup rates relative to base currency */}
              <div className="space-y-3 bg-black/20 p-5 rounded-2xl border border-white/5">
                <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wide">
                  Somatic Exchange Rates Configuration (Base: $1.00 USD)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-mono">Tajik Somoni (TJS) exchange rate</label>
                    <input
                      type="number"
                      step="0.01"
                      value={rateTJS}
                      onChange={(e) => setRateTJS(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-mono">Russian Ruble (RUB) rate</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rateRUB}
                      onChange={(e) => setRateRUB(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Real Email Dispatch Server Setup (SMTP) */}
              <div className="space-y-4 bg-purple-500/5 p-5 rounded-2xl border border-purple-500/10">
                <div>
                  <h4 className="text-xs font-bold text-purple-300 font-mono uppercase tracking-wide flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-purple-400" />
                    Танзимоти SMTP / Танзимоти Почта барои фиристодани рамзҳо
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-1 pl-0.5">
                    Ин утилита барои бақайдгирии корбарон бо истифода аз рақами ҳақиқии почта (Verification code) пешниҳод мешавад. Номаҳои боварӣ ба қуттии воқеии Gmail фиристода мешаванд.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-mono uppercase">SMTP Server Host</label>
                    <input
                      type="text"
                      placeholder="smtp.gmail.com"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-mono uppercase">SMTP Port</label>
                    <input
                      type="text"
                      placeholder="465"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-mono uppercase">Sender Email Format (From)</label>
                    <input
                      type="text"
                      placeholder="AppHub Market <noreply@apphub.market>"
                      value={smtpFrom}
                      onChange={(e) => setSmtpFrom(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-mono uppercase">Email address (SMTP Username)</label>
                    <input
                      type="email"
                      placeholder="your-email@gmail.com"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-mono uppercase">App Password/Пароли барномави (Secure SMTP Pass)</label>
                    <input
                      type="password"
                      placeholder="••••••••••••••••"
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                      className="w-full glass-input px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer font-display"
              >
                Save Configurations
              </button>
            </form>

            {/* Translation string editor matching Section 8.5 requirement */}
            <form onSubmit={handleSaveDictionaryString} className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
              <h3 className="text-base font-semibold text-white font-display border-b border-white/5 pb-2">
                In-Place Localization Editor
              </h3>
              <p className="text-xs text-gray-400 font-sans leading-relaxed">
                Add or modify target UI labels directly inside English, Russian, or Tajik translations records without updating react bundles.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-mono uppercase font-bold">Target translation</label>
                  <select
                    value={transLang}
                    onChange={(e) => setTransLang(e.target.value as 'tg'|'ru'|'en')}
                    className="w-full glass-input px-3 py-2 text-xs text-purple-400 font-display"
                  >
                    <option value="tg">Tajik (tg)</option>
                    <option value="ru">Russian (ru)</option>
                    <option value="en">English (en)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-mono uppercase font-bold">Access String Key</label>
                  <input
                    type="text"
                    required
                    value={transKey}
                    onChange={(e) => setTransKey(e.target.value)}
                    placeholder="E.g. btn_login"
                    className="w-full glass-input px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-mono uppercase font-bold">Localized label content</label>
                  <input
                    type="text"
                    required
                    value={transValue}
                    onChange={(e) => setTransValue(e.target.value)}
                    placeholder="E.g. Воридшавӣ..."
                    className="w-full glass-input px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer font-display"
              >
                Save Translation String
              </button>
            </form>
          </div>
        )}
      </div>

      {/* product rejection modal popup render */}
      <AnimatePresence>
        {rejectingProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm glass-card rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-sm font-semibold text-white font-display">Reject Project Draft</h3>
                <button onClick={() => setRejectingProduct(null)} className="text-gray-400 hover:text-white cursor-pointer select-none">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleRejectProduct} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-gray-500 font-bold block">Explain rejection reason</label>
                  <textarea
                    required
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="E.g. Screenshots are corrupt, incorrect pricing model tags..."
                    className="w-full glass-input px-3.5 py-2.5 text-xs text-white font-sans"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-rose-600 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer font-display"
                >
                  Confirm Rejection Reason
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
