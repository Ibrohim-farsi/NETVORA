import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, Search, Laptop, Bot, Smartphone, Eye, Download, 
  Wallet, Star, ShieldAlert, Award, ArrowUpRight, Upload, Globe, 
  KeyRound, BellRing, Settings, Sliders, ChevronDown, Trash2, 
  Check, X, Shield, Plus, Edit2, Play, ChevronLeft, ChevronRight,
  Sparkles, Heart, Clock, HeartHandshake, User, Ban, LogOut, CheckCircle2,
  Code, Share2
} from 'lucide-react';

// Contexts & Components
import { ToastProvider, useToast } from './components/ToastContext';
import { LocalizationProvider, useLocalization } from './components/LocalizationContext';
import { AuthProvider, useAuth } from './components/AuthContext';
import Carousel from './components/Carousel';
import ProductCard from './components/ProductCard';
import ReviewsList from './components/ReviewsList';
import DashboardView from './components/DashboardView';
import DeveloperDashboardView from './components/DeveloperDashboardView';
import AdminPanel from './components/AdminPanel';
import { Product, ProductCategory, Review, SliderSlide } from './types';

function MainAppLayout() {
  const { user, login, register, verifyCode, resendCode, logout, devCodes, fetchDevCodes, becomeDeveloper } = useAuth();
  const { t, formatPrice, language, setLanguage, currency, setCurrency, settings } = useLocalization();
  const { showToast } = useToast();

  // Current view tracker ('home' | 'market' | 'developer' | 'admin' | 'dashboard' | 'product-details')
  const [currentView, setCurrentView] = useState<'home' | 'market' | 'dashboard' | 'developer' | 'admin' | 'product-details'>('home');

  // Navigation search bar states
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<{ id: string; name: string; category: string }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);

  // Home slider indicators
  const [slides, setSlides] = useState<SliderSlide[]>([]);

  // Marketplace filter states
  const [marketCategory, setMarketCategory] = useState<ProductCategory | 'all'>('all');
  const [marketType, setMarketType] = useState<'all' | 'free' | 'paid'>('all');
  const [marketSort, setMarketSort] = useState<'newest' | 'downloads'>('newest');
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loadingMarket, setLoadingMarket] = useState(false);

  // Product detail states
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductReviews, setSelectedProductReviews] = useState<Review[]>([]);
  const [selectedProductRelated, setSelectedProductRelated] = useState<Product[]>([]);
  const [reportText, setReportText] = useState('');
  const [showReportForm, setShowReportForm] = useState(false);

  // Wishlist/Favorites
  const [favorites, setFavorites] = useState<string[]>([]);

  // Authentication Modals states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'verify' | 'forgot' | 'reset'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authPassConfirm, setAuthPassConfirm] = useState('');
  const [authRefCode, setAuthRefCode] = useState('');
  const [authVerifyCode, setAuthVerifyCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Purchase overlay checkout state
  const [checkingOutProduct, setCheckingOutProduct] = useState<Product | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<'wallet' | 'card'>('wallet');

  // Load landing page metrics & slides
  const loadHomeMetrics = async () => {
    try {
      const sRes = await fetch('/api/slides');
      if (sRes.ok) setSlides(await sRes.json());

      const pRes = await fetch('/api/products');
      if (pRes.ok) {
        const list: Product[] = await pRes.json();
        // Featured Row is sponsored or top rated
        setFeaturedProducts(list.filter(p => p.isSponsored).slice(0, 4));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Live query search suggestions API (Section 5)
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSuggestions([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search-suggestions?q=${searchQuery}`);
        if (res.ok) {
          setSuggestions(await res.json());
        }
      } catch (e) {
        console.error(e);
      }
    }, 200);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Load market catalog products on filters change
  const loadMarketProducts = async () => {
    setLoadingMarket(true);
    try {
      const queryParams = new URLSearchParams({
        category: marketCategory,
        type: marketType,
        search: searchQuery,
        sort: marketSort
      });
      const res = await fetch(`/api/products?${queryParams.toString()}`);
      if (res.ok) {
        setProductsList(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMarket(false);
    }
  };

  // Cooldown timers resends (Section 3)
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    loadHomeMetrics();
    loadMarketProducts();

    // Check hash URL parameters for navigation link redirects
    const handleHashNavigation = () => {
      const hash = window.location.hash || '';
      if (hash.startsWith('#market')) {
        const params = new URLSearchParams(hash.slice(hash.indexOf('?')));
        const cat = params.get('category') as ProductCategory;
        if (cat) setMarketCategory(cat);
        setCurrentView('market');
      } else if (hash.startsWith('#product')) {
        const params = new URLSearchParams(hash.slice(hash.indexOf('?')));
        const id = params.get('id');
        if (id) {
          setSelectedProductId(id);
          setCurrentView('product-details');
        }
      } else if (hash === '#developer') {
        setCurrentView('developer');
      } else if (hash === '#admin') {
        setCurrentView('admin');
      } else if (hash === '#dashboard') {
        setCurrentView('dashboard');
      } else {
        setCurrentView('home');
      }
    };

    window.addEventListener('hashchange', handleHashNavigation);
    handleHashNavigation();

    // Load favorites from local storage
    const favs = localStorage.getItem('apphub_favorites');
    if (favs) {
      try {
        setFavorites(JSON.parse(favs));
      } catch (e) {
        localStorage.removeItem('apphub_favorites');
      }
    }

    return () => window.removeEventListener('hashchange', handleHashNavigation);
  }, []);

  // Sync favorites changes
  const toggleFavorite = (productId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let updated = [];
    if (favorites.includes(productId)) {
      updated = favorites.filter(id => id !== productId);
      showToast('Item removed from wishlist.', 'info');
    } else {
      updated = [...favorites, productId];
      showToast('Item saved to favorites!', 'success');
    }
    setFavorites(updated);
    localStorage.setItem('apphub_favorites', JSON.stringify(updated));
  };

  // Reload product details on selection change
  useEffect(() => {
    if (!selectedProductId) return;

    const fetchProductDetails = async () => {
      try {
        const res = await fetch(`/api/products/${selectedProductId}`);
        if (res.ok) {
          const data = await res.json();
          setSelectedProduct(data.product);
          setSelectedProductReviews(data.reviews);
          setSelectedProductRelated(data.related);
        } else {
          showToast('Failed to load product details.', 'error');
          setCurrentView('home');
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchProductDetails();
  }, [selectedProductId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    setCurrentView('market');
    loadMarketProducts();
  };

  // Product purchase checkout trigger
  const handlePurchaseProcess = async () => {
    if (!checkingOutProduct) return;
    if (!user) {
      showToast('Kindly sign in before purchasing.', 'info');
      setAuthMode('login');
      setShowAuthModal(true);
      return;
    }

    const res = await fetch('/api/payments/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        productId: checkingOutProduct.id,
        paymentMethod: paymentChoice
      })
    });

    const data = await res.json();
    if (res.ok) {
      showToast(`Purchase fully complete! Invoice: ${data.invoiceNumber}`, 'success');
      setCheckingOutProduct(null);
      // Reload details if active details page
      if (selectedProductId === checkingOutProduct.id) {
        setSelectedProductId(null);
        setTimeout(() => setSelectedProductId(checkingOutProduct.id), 100);
      }
    } else {
      showToast(data.error || 'Failed to complete transaction.', 'error');
    }
  };

  // Direct application installer payload trigger
  const handleDownloadApp = async (prod: Product) => {
    try {
      const res = await fetch(`/api/products/${prod.id}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id || null })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Secure fast channel opened for ${prod.name}!`, 'success');
        // Auto redirection to file source download or telegram bot username link
        window.open(prod.externalUrl || prod.fileUrl || '#', '_blank');
      }
    } catch (e) {
      showToast('Problem initiating direct downloader.', 'error');
    }
  };

  // Policies violations report creation
  const handleReportProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim() || !selectedProduct) return;

    try {
      const res = await fetch(`/api/products/${selectedProduct.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || null,
          userName: user?.name || null,
          reason: reportText
        })
      });
      if (res.ok) {
        showToast('Abuse ticket reported to moderator desk.', 'success');
        setReportText('');
        setShowReportForm(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Dynamic localization categories name
  const localizedCategoryName = (cat: ProductCategory) => {
    if (!settings) return cat;
    const math = settings.categories.find(c => c.id === cat);
    if (!math) return cat;
    if (language === 'tg') return math.nameTg;
    if (language === 'ru') return math.nameRu;
    return math.nameEn;
  };

  return (
    <div className="min-h-screen bg-[#07070a] text-gray-100 flex flex-col font-sans selection:bg-[#d946ef] selection:text-black">
      {/* Visual background ambient spotlights */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-fuchsia-600/10 rounded-full blur-[130px] pointer-events-none" />

      {/* Global Maintenance page shield (Section 8.5) */}
      {settings?.maintenanceMode && user?.role !== 'admin' && user?.role !== 'superadmin' ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto relative z-50">
          <ShieldAlert className="w-16 h-16 text-purple-400 animate-pulse" />
          <h1 className="text-3xl font-black mt-6 tracking-tight text-white font-display">Maintenance Mode</h1>
          <p className="text-sm text-gray-400 mt-3 leading-relaxed font-sans">
            Our engineers are currently updating AppHub Market systems. Storefront downloads and purchases will be restabilized shortly. Thank you for your patience!
          </p>
          <div className="mt-8 p-4 bg-purple-950/20 border border-purple-500/15 rounded-2xl text-[11px] text-purple-300 font-mono">
            Direct Support Hub: support@apphub.market
          </div>
        </div>
      ) : (
        <>
          {/* Header Navigation Area */}
          <header className="sticky top-0 z-40 w-full bg-black/50 backdrop-blur-md border-b border-white/5 px-4 md:px-12 py-3.5 flex items-center justify-between">
            {/* Logo + Platform Name */}
            <a href="#" onClick={() => { setCurrentView('home'); window.location.hash = ''; }} className="flex items-center gap-2.5 group cursor-pointer select-none">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-black text-white font-display tracking-tight group-hover:text-fuchsia-400 transition-colors">
                AppHub <span className="font-light text-gray-400">Market</span>
              </span>
            </a>

            {/* Middle Nav Items */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold select-none">
              <a href="#home" onClick={() => setCurrentView('home')} className={`transition-colors font-display ${currentView === 'home' ? 'text-[#d946ef]' : 'text-gray-300 hover:text-white'}`}>
                {t('nav_home')}
              </a>
              <a href="#market" onClick={() => { setMarketCategory('all'); setCurrentView('market'); }} className={`transition-colors font-display ${currentView === 'market' ? 'text-[#d946ef]' : 'text-gray-300 hover:text-white'}`}>
                {t('nav_market')}
              </a>
              {user && (user.role === 'developer' || user.role === 'admin' || user.role === 'superadmin') && (
                <a href="#developer" onClick={() => setCurrentView('developer')} className={`transition-colors font-display ${currentView === 'developer' ? 'text-[#d946ef]' : 'text-gray-300 hover:text-white'}`}>
                  {t('nav_developer')}
                </a>
              )}
              {user && (user.role === 'admin' || user.role === 'superadmin') && (
                <a href="#admin" onClick={() => setCurrentView('admin')} className={`flex items-center gap-1 transition-colors font-display ${currentView === 'admin' ? 'text-[#d946ef]' : 'text-gray-300 hover:text-white'}`}>
                  <Shield className="w-3.5 h-3.5" />
                  {t('nav_admin')}
                </a>
              )}
            </nav>

            {/* Right Controls: Locales + wallet + auth */}
            <div className="flex items-center gap-3.5">
              {/* Language Selector */}
              <div className="relative group">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/5 text-xs text-gray-300 transition-colors cursor-pointer capitalize font-mono">
                  <Globe className="w-3.5 h-3.5" />
                  {language}
                </button>
                <div className="absolute right-0 top-full mt-1.5 w-24 bg-zinc-950 border border-white/10 rounded-xl overflow-hidden shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto flex flex-col text-xs font-semibold">
                  <button onClick={() => setLanguage('en')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">English</button>
                  <button onClick={() => setLanguage('ru')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">Русский</button>
                  <button onClick={() => setLanguage('tg')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">Тоҷикӣ</button>
                </div>
              </div>

              {/* Currency Selector */}
              <div className="relative group">
                <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/5 text-xs text-fuchsia-400 font-bold transition-colors cursor-pointer font-mono">
                  {currency}
                </button>
                <div className="absolute right-0 top-full mt-1.5 w-20 bg-zinc-950 border border-white/10 rounded-xl overflow-hidden shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto flex flex-col text-xs font-semibold">
                  <button onClick={() => setCurrency('USD')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">USD $</button>
                  <button onClick={() => setCurrency('RUB')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">RUB ₽</button>
                  <button onClick={() => setCurrency('TJS')} className="px-3 py-2 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white font-mono">TJS Som</button>
                </div>
              </div>

              {/* User Profiling controls */}
              {user ? (
                <div className="flex items-center gap-3">
                  <div 
                    onClick={() => setCurrentView('dashboard')}
                    className="hidden sm:flex flex-col items-end cursor-pointer leading-tight font-display select-none"
                  >
                    <span className="text-xs font-bold text-white hover:text-purple-400 transition-colors">{user.name}</span>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold mt-0.5">{formatPrice(user.walletBalance)}</span>
                  </div>
                  <div className="relative group select-none cursor-pointer">
                    <div className="w-9 h-9 rounded-xl bg-purple-950/50 border border-[#a855f7]/30 flex items-center justify-center font-bold text-sm text-fuchsia-400 font-display overflow-hidden shadow-md shadow-purple-500/5">
                      {user.avatar ? (
                        <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        user.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    {/* User hover dropdown menu */}
                    <div className="absolute right-0 top-full mt-1.5 w-44 bg-zinc-950 border border-white/10 rounded-xl overflow-hidden shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto flex flex-col text-xs font-semibold font-display">
                      <button onClick={() => setCurrentView('dashboard')} className="px-4 py-2.5 text-left hover:bg-white/5 cursor-pointer text-gray-300 hover:text-white">
                        {t('nav_profile')}
                      </button>
                      {user.role === 'user' && (
                        <button onClick={() => becomeDeveloper()} className="px-4 py-2.5 text-left hover:bg-white/5 cursor-pointer text-purple-400 hover:text-purple-300">
                          Become Developer
                        </button>
                      )}
                      {user.role === 'admin' || user.role === 'superadmin' ? (
                        <button onClick={() => setCurrentView('admin')} className="px-4 py-2.5 text-left hover:bg-white/5 cursor-pointer text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5" />
                          Admin Panel
                        </button>
                      ) : null}
                      <button onClick={logout} className="px-4 py-2.5 text-left hover:bg-white/5 cursor-pointer text-rose-400 hover:text-rose-300 border-t border-white/5 flex items-center gap-1.5">
                        <LogOut className="w-3.5 h-3.5" />
                        {t('btn_logout')}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setShowAuthModal(true);
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-xl text-xs font-bold font-display shadow-md shadow-purple-500/10 cursor-pointer"
                >
                  {t('btn_login')}
                </button>
              )}
            </div>
          </header>

          {/* Nav Search Autocomplete (Section 5) */}
          <div className="w-full bg-[#111115]/40 border-b border-white/5 py-3 px-4 md:px-12 flex justify-center">
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-lg">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('search_placeholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/40 border border-white/5 focus:border-purple-500 text-xs text-white placeholder-gray-500 font-sans tracking-wide"
              />
              {/* Autocomplete drawer */}
              {showSuggestions && suggestions.length > 0 && (
                <div ref={suggestionRef} className="absolute left-0 right-0 top-full mt-1 bg-[#101014] border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50 text-left text-xs font-semibold">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedProductId(item.id);
                        setCurrentView('product-details');
                        setSearchQuery('');
                        window.location.hash = `#product?id=${item.id}`;
                      }}
                      className="w-full px-4 py-2.5 hover:bg-white/5 cursor-pointer flex items-center justify-between text-gray-300 hover:text-white"
                    >
                      <span>{item.name}</span>
                      <span className="text-[10px] font-mono text-fuchsia-400 capitalize">{localizedCategoryName(item.category as ProductCategory)}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Main Application stage */}
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-12 py-8 relative z-30">
            
            {/* VIEW 1: LANDING PAGE GUEST VIEW (Section 4) */}
            {currentView === 'home' && (
              <div className="space-y-16">
                {/* Swipe Slider Hero container */}
                <Carousel slides={slides} />

                {/* Categories blocks Row */}
                <section className="space-y-6">
                  <h2 className="text-xl font-bold text-white font-display text-left">
                    {t('section_categories')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                    {/* Apps block */}
                    <div className="glass-card rounded-3xl p-6 border border-white/5 hover:border-purple-500/20 transition-all space-y-4">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                        <Smartphone className="w-5 h-5 text-purple-400" />
                      </div>
                      <div>
                        <h4 className="text-base font-semibold text-white font-display">Mobile & Desktop</h4>
                        <p className="text-xs text-gray-400 mt-1 lines-clamp-2 h-8 font-sans">
                          Somatic direct utility APK installation packages and standalone desktop application installers.
                        </p>
                      </div>
                      <button onClick={() => { setMarketCategory('apps'); setCurrentView('market'); }} className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-400 hover:text-purple-300 cursor-pointer pt-2 font-display">
                        Explore row
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Bots block */}
                    <div className="glass-card rounded-3xl p-6 border border-white/5 hover:border-cyan-500/20 transition-all space-y-4">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-cyan-400" />
                      </div>
                      <div>
                        <h4 className="text-base font-semibold text-white font-display">Telegram Bot Links</h4>
                        <p className="text-xs text-gray-400 mt-1 lines-clamp-2 h-8 font-sans">
                          Automated price ticker monitors, channel mod bots, and community games links.
                        </p>
                      </div>
                      <button onClick={() => { setMarketCategory('bots'); setCurrentView('market'); }} className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer pt-2 font-display">
                        Explore row
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Web code block */}
                    <div className="glass-card rounded-3xl p-6 border border-white/5 hover:border-emerald-500/20 transition-all space-y-4">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                        <Code className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="text-base font-semibold text-white font-display">Scripts & Templates</h4>
                        <p className="text-xs text-gray-400 mt-1 lines-clamp-2 h-8 font-sans">
                          High performance React bundles, PHP e-commerce backends, and static HTML templates.
                        </p>
                      </div>
                      <button onClick={() => { setMarketCategory('web'); setCurrentView('market'); }} className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 cursor-pointer pt-2 font-display">
                        Explore row
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Trending / Featured Product columns */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-white font-display">
                      {t('section_featured')}
                    </h2>
                    <button 
                      onClick={() => { setMarketCategory('all'); setCurrentView('market'); }}
                      className="text-xs font-semibold text-[#d946ef] hover:text-[#f472b6] cursor-pointer font-display"
                    >
                      {t('btn_explore')}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {featuredProducts.length === 0 ? (
                      <div className="col-span-full text-center py-12 text-gray-500 text-sm">
                        Loading featured application lists...
                      </div>
                    ) : (
                      featuredProducts.map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          isFavorite={favorites.includes(p.id)}
                          onToggleFavorite={toggleFavorite}
                          onClick={(id) => {
                            setSelectedProductId(id);
                            setCurrentView('product-details');
                            window.location.hash = `#product?id=${id}`;
                          }}
                        />
                      ))
                    )}
                  </div>
                </section>

                {/* How It Works (Section 4) */}
                <section className="space-y-6 text-center">
                  <h2 className="text-xl font-bold text-white font-display">{t('how_it_works')}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left max-w-4xl mx-auto">
                    <div className="p-4 space-y-2">
                      <span className="text-3xl font-black text-purple-500 font-mono">01</span>
                      <h4 className="text-sm font-semibold text-white font-display">{t('how_step_1_title')}</h4>
                      <p className="text-xs text-gray-400 leading-relaxed font-sans">{t('how_step_1_desc')}</p>
                    </div>
                    <div className="p-4 space-y-2">
                      <span className="text-3xl font-black text-cyan-500 font-mono">02</span>
                      <h4 className="text-sm font-semibold text-white font-display">{t('how_step_2_title')}</h4>
                      <p className="text-xs text-gray-400 leading-relaxed font-sans">{t('how_step_2_desc')}</p>
                    </div>
                    <div className="p-4 space-y-2">
                      <span className="text-3xl font-black text-fuchsia-500 font-mono">03</span>
                      <h4 className="text-sm font-semibold text-white font-display">{t('how_step_3_title')}</h4>
                      <p className="text-xs text-gray-400 leading-relaxed font-sans">{t('how_step_3_desc')}</p>
                    </div>
                  </div>
                </section>

                {/* Become Developer Call To Action (Section 4) */}
                <section className="relative overflow-hidden rounded-3xl p-8 md:p-12 border border-white/5 text-center bg-gradient-to-tr from-purple-950/20 via-black/40 to-fuchsia-950/20">
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/5 to-fuchsia-500/5 blur-3xl pointer-events-none" />
                  <div className="max-w-2xl mx-auto space-y-4">
                    <h2 className="text-2xl md:text-3xl font-black text-white font-display">{t('become_dev')}</h2>
                    <p className="text-sm text-gray-300 font-sans leading-relaxed">
                      {t('become_dev_desc')}
                    </p>
                    <div className="pt-4">
                      {user ? (
                        <button
                          onClick={() => becomeDeveloper()}
                          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl text-xs font-bold font-display shadow-lg transition-transform active:scale-95 cursor-pointer"
                        >
                          {t('btn_join_dev')}
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setAuthMode('register');
                            setShowAuthModal(true);
                          }}
                          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl text-xs font-bold font-display shadow-lg transition-transform active:scale-95 cursor-pointer"
                        >
                          Join AppHub Market Now
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* Stats counter row fetched live (Section 4) */}
                <section className="grid grid-cols-3 gap-6 text-center max-w-3xl mx-auto py-8">
                  <div className="space-y-1">
                    <p className="text-3xl md:text-4xl font-black text-purple-400 font-mono">15+</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">{t('stats_products')}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl md:text-4xl font-black text-cyan-400 font-mono">3,200+</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">{t('stats_downloads')}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl md:text-4xl font-black text-fuchsia-400 font-mono">150+</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">{t('stats_developers')}</p>
                  </div>
                </section>
              </div>
            )}

            {/* VIEW 2: STORE MARKETPLACE CATALOG VIEW (Section 5) */}
            {currentView === 'market' && (
              <div className="space-y-8 text-left">
                {/* Header title */}
                <div className="space-y-2">
                  <h1 className="text-2xl font-black text-white font-display tracking-tight">AppHub Marketplace</h1>
                  <p className="text-xs text-gray-400 font-sans">Browse, filter, and direct load from developers sandbox.</p>
                </div>

                {/* Left filter options + right active grids */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  {/* Filters block Column */}
                  <div className="lg:col-span-1 space-y-6">
                    <div className="p-5 bg-white/[0.02] border border-white/5 rounded-3xl space-y-6 text-xs">
                      {/* Filter 1: Core category */}
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">Categorize</label>
                        <div className="flex flex-col gap-1 font-semibold">
                          <button onClick={() => { setMarketCategory('all'); loadMarketProducts(); }} className={`px-3 py-2 rounded-xl text-left transition-all ${marketCategory === 'all' ? 'bg-purple-600 font-bold text-white shadow' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                            {t('filter_all')}
                          </button>
                          <button onClick={() => { setMarketCategory('apps'); loadMarketProducts(); }} className={`px-3 py-2 rounded-xl text-left transition-all ${marketCategory === 'apps' ? 'bg-purple-600 font-bold text-white shadow' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                            Mobile & Desktop Apps
                          </button>
                          <button onClick={() => { setMarketCategory('bots'); loadMarketProducts(); }} className={`px-3 py-2 rounded-xl text-left transition-all ${marketCategory === 'bots' ? 'bg-purple-600 font-bold text-white shadow' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                            Telegram Chatbots
                          </button>
                          <button onClick={() => { setMarketCategory('web'); loadMarketProducts(); }} className={`px-3 py-2 rounded-xl text-left transition-all ${marketCategory === 'web' ? 'bg-purple-600 font-bold text-white shadow' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                            Web Scripts & HTML
                          </button>
                        </div>
                      </div>

                      {/* Filter 2: Pricing values */}
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">Pricing Model</label>
                        <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                          <button onClick={() => { setMarketType('all'); loadMarketProducts(); }} className={`flex-1 py-1.5 rounded-lg text-center font-bold ${marketType === 'all' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'}`}>{t('filter_all')}</button>
                          <button onClick={() => { setMarketType('free'); loadMarketProducts(); }} className={`flex-1 py-1.5 rounded-lg text-center font-bold ${marketType === 'free' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'}`}>{t('badge_free')}</button>
                          <button onClick={() => { setMarketType('paid'); loadMarketProducts(); }} className={`flex-1 py-1.5 rounded-lg text-center font-bold ${marketType === 'paid' ? 'bg-white/5 text-white' : 'text-gray-400 hover:text-white'}`}>Paid</button>
                        </div>
                      </div>

                      {/* Filter 3: Sorting dropdown */}
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">Sort Sequence</label>
                        <select
                          value={marketSort}
                          onChange={(e) => { setMarketSort(e.target.value as 'newest' | 'downloads'); loadMarketProducts(); }}
                          className="w-full bg-[#111115] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                        >
                          <option value="newest">{t('sort_newest')}</option>
                          <option value="downloads">{t('sort_downloads')}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Marketplace Products Display Grid */}
                  <div className="lg:col-span-3">
                    {loadingMarket ? (
                      <div className="text-center py-24 text-gray-400 text-sm font-sans">
                        Querying AppHub ledger...
                      </div>
                    ) : productsList.length === 0 ? (
                      <div className="text-center py-24 glass-card rounded-3xl border border-white/5">
                        <ShieldAlert className="w-12 h-12 text-gray-600 mx-auto" />
                        <h4 className="text-sm font-semibold text-white mt-4 font-display">
                          {t('desc_empty_products')}
                        </h4>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {productsList.map((p) => (
                          <ProductCard
                            key={p.id}
                            product={p}
                            isFavorite={favorites.includes(p.id)}
                            onToggleFavorite={toggleFavorite}
                            onClick={(id) => {
                              setSelectedProductId(id);
                              setCurrentView('product-details');
                              window.location.hash = `#product?id=${id}`;
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 3: PRODUCT DETAIL FULL PAGE (Section 5) */}
            {currentView === 'product-details' && selectedProduct && (
              <div className="space-y-8 text-left animate-fade-in">
                {/* Back link */}
                <button
                  onClick={() => {
                    setCurrentView('market');
                    setSelectedProduct(null);
                    setSelectedProductId(null);
                    window.location.hash = '#market';
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white cursor-pointer select-none font-display"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to Marketplace
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left block Column 1 and 2: Details carousel + description */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <h1 className="text-2xl md:text-3xl font-black text-white font-display tracking-tight leading-none">
                          {selectedProduct.name}
                        </h1>

                        <span className="px-3 py-1 font-bold text-xs bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-400 rounded-full font-mono uppercase shrink-0">
                          {localizedCategoryName(selectedProduct.category)}
                        </span>
                      </div>

                      {/* Screenshots Carousel */}
                      <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/5 bg-zinc-950/80">
                        <img
                          src={selectedProduct.screenshots?.[0] || 'https://images.unsplash.com/photo-1626379953822-baec19c3bbcd?w=400&auto=format&fit=crop&q=80'}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Features Description */}
                      <div className="space-y-3 pt-4 border-t border-white/5">
                        <h4 className="text-sm font-semibold uppercase text-gray-400 tracking-wider font-mono">Product overview</h4>
                        <p className="text-sm text-gray-300 leading-relaxed font-sans">{selectedProduct.description}</p>
                      </div>

                      {/* Logs & Patch versions timeline */}
                      {selectedProduct.changelog && (
                        <div className="space-y-3 pt-6 border-t border-white/5">
                          <h4 className="text-sm font-bold uppercase text-fuchsia-400 tracking-wider font-mono">
                            Release Version: {selectedProduct.version}
                          </h4>
                          <div className="p-4 bg-purple-950/10 border border-purple-500/10 rounded-2xl">
                            <p className="text-xs text-gray-300 pl-1 leading-relaxed font-mono">
                              Changelog commits: <br />
                              {selectedProduct.changelog}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Integrated verified purchaser review comment threads list */}
                    <div className="glass-card rounded-3xl p-6 border border-white/5">
                      <ReviewsList
                        productId={selectedProduct.id}
                        productName={selectedProduct.name}
                        reviews={selectedProductReviews}
                        isDeveloper={user?.id === selectedProduct.developerId}
                        // User owns it if they bought/downloaded or it is free and logged in
                        hasVerifiedOwnership={
                          selectedProduct.isFree 
                            ? !!user 
                            : !!user && user.id === selectedProduct.developerId
                        }
                        onReviewSubmitted={(newRev) => {
                          setSelectedProductReviews(prev => [newRev, ...prev]);
                        }}
                        onReplySubmitted={(reviewId, replyText) => {
                          setSelectedProductReviews(prev => prev.map(r => r.id === reviewId ? {
                            ...r,
                            reply: { text: replyText, date: new Date().toISOString().split('T')[0] }
                          } : r));
                        }}
                      />
                    </div>
                  </div>

                  {/* Right Sidebar Column 3: Specs + billing triggers */}
                  <div className="lg:col-span-1 space-y-6">
                    <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
                      <div className="space-y-2">
                        <span className="text-[10px] text-gray-500 font-mono uppercase block">Publisher License</span>
                        <p className="text-sm font-bold text-white font-display flex items-center gap-1">
                          {selectedProduct.developerName}
                        </p>
                      </div>

                      <div className="space-y-4 border-t border-b border-white/5 py-4 text-xs space-y-3.5">
                        <div className="flex justify-between font-mono">
                          <span className="text-gray-500">File footprint:</span>
                          <span className="text-gray-300 font-semibold">{selectedProduct.fileSize || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between font-mono">
                          <span className="text-gray-500">Target OS:</span>
                          <span className="text-gray-300 font-semibold">{selectedProduct.compatibility || 'Universal'}</span>
                        </div>
                        <div className="flex justify-between font-mono">
                          <span className="text-gray-500">Downloads list:</span>
                          <span className="text-gray-300 font-semibold">{selectedProduct.downloads || 0} times</span>
                        </div>
                      </div>

                      {/* Download/Install button depending on free or paid status */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-gray-400">Total payable:</span>
                          <span className="text-2xl font-black text-white font-display">
                            {formatPrice(selectedProduct.price)}
                          </span>
                        </div>

                        {selectedProduct.isFree ? (
                          <button
                            onClick={() => handleDownloadApp(selectedProduct)}
                            className="w-full py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-bold rounded-2xl text-xs tracking-wide transition-all scale-100 shadow-md shadow-purple-500/10 cursor-pointer text-center flex items-center justify-center gap-2"
                          >
                            <Download className="w-4 h-4" />
                            {t('btn_download')}
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              if (!user) {
                                showToast('You must sign in before checking out.', 'info');
                                setAuthMode('login');
                                setShowAuthModal(true);
                              } else {
                                setCheckingOutProduct(selectedProduct);
                                setPaymentChoice('wallet');
                              }
                            }}
                            className="w-full py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-bold rounded-2xl text-xs tracking-wide transition-all scale-100 shadow-md shadow-purple-500/10 cursor-pointer text-center flex items-center justify-center gap-2 font-display"
                          >
                            <ShoppingBag className="w-4 h-4" />
                            Buy Premium
                          </button>
                        )}
                      </div>

                      {/* Share button using Web Share API with clipboard fallback */}
                      <button
                        onClick={async () => {
                          const shareUrl = `${window.location.origin}${window.location.pathname}#product?id=${selectedProduct.id}`;
                          const shareData = {
                            title: selectedProduct.name,
                            text: selectedProduct.shortDescription || 'Check this out on AppHub Market!',
                            url: shareUrl
                          };

                          if (navigator.share) {
                            try {
                              await navigator.share(shareData);
                              showToast('Product shared successfully!', 'success');
                            } catch (err: any) {
                              if (err.name !== 'AbortError') {
                                try {
                                  await navigator.clipboard.writeText(shareUrl);
                                  showToast('Product link copied to clipboard!', 'success');
                                } catch (clipErr) {
                                  showToast('Failed to copy link.', 'error');
                                }
                              }
                            }
                          } else {
                            try {
                              await navigator.clipboard.writeText(shareUrl);
                              showToast('Product link copied to clipboard!', 'success');
                            } catch (clipErr) {
                              showToast('Failed to copy link.', 'error');
                            }
                          }
                        }}
                        className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-2xl text-xs tracking-wide transition-all border border-white/10 cursor-pointer flex items-center justify-center gap-2 font-display select-none"
                      >
                        <Share2 className="w-4 h-4 text-purple-400" />
                        Share Product
                      </button>

                      {/* Policy reports flag */}
                      <button
                        onClick={() => setShowReportForm(!showReportForm)}
                        className="w-full py-2 bg-rose-500/5 hover:bg-rose-500/10 text-rose-400 text-[11px] rounded-xl border border-rose-500/10 transition-all font-mono"
                      >
                        Report policy abuse
                      </button>

                      {/* Abuse report sheet form */}
                      {showReportForm && (
                        <form onSubmit={handleReportProduct} className="p-4 bg-zinc-950/60 rounded-2xl border border-white/5 space-y-3 animate-fade-in">
                          <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">Why is this item violating terms?</label>
                          <textarea
                            value={reportText}
                            required
                            onChange={(e) => setReportText(e.target.value)}
                            placeholder="MALWARE, fake credentials description, copyrights infringement..."
                            rows={2}
                            className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
                          />
                          <button type="submit" className="px-3.5 py-1.5 bg-rose-600 text-white text-[10px] font-bold rounded-lg cursor-pointer">Submit Report</button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 4: USER PORTFOLIO DASHBOARD VIEW */}
            {currentView === 'dashboard' && <DashboardView />}

            {/* VIEW 5: PUBLISHER CONSOLE CONTROL */}
            {currentView === 'developer' && <DeveloperDashboardView />}

            {/* VIEW 6: ACTION COMMAND SYSTEM CONTROL */}
            {currentView === 'admin' && <AdminPanel />}

          </main>
        </>
      )}

      {/* Footer switches (Section 4) */}
      <footer className="w-full py-6 mt-auto bg-black/60 border-t border-white/5 px-4 md:px-12 flex flex-col md:flex-row items-center justify-between text-xs text-gray-500 select-none">
        <p className="font-sans">
          &copy; {new Date().getFullYear()} AppHub Market. {t('footer_rights')}
        </p>
        <div className="flex items-center gap-6 mt-3 md:mt-0 font-display font-semibold">
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Developer Portal APIs</a>
        </div>
      </footer>

      {/* MODAL 1: AUTHENTICATION LOGIN AND REGISTER SHEETS */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-sm glass-card rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4 text-left"
            >
              {/* Head Section */}
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-base font-semibold text-white font-display">
                  {authMode === 'login' ? 'Welcome Back' : authMode === 'register' ? 'Register Account' : 'Verify Email Credentials'}
                </h3>
                <button
                  onClick={() => setShowAuthModal(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* AUTH PANEL 1: LOGIN CARD */}
              {authMode === 'login' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await login(authEmail, authPass);
                    if (res.success) {
                      setShowAuthModal(false);
                      setAuthPass('');
                    } else {
                      showToast(res.error || 'Login failure.', 'error');
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Email Address</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
                      placeholder="e.g. tilakmurodov@apphub.market"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Secure Password</label>
                    <input
                      type="password"
                      required
                      value={authPass}
                      onChange={(e) => setAuthPass(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold font-display shadow-md transition-transform active:scale-95 cursor-pointer"
                  >
                    Confirm Login
                  </button>

                  <p className="text-center text-[10px] text-gray-500 font-sans mt-3">
                    Don't have an account?{' '}
                    <button type="button" onClick={() => setAuthMode('register')} className="text-purple-400 hover:underline select-none cursor-pointer">Register</button>
                  </p>
                </form>
              )}

              {/* AUTH PANEL 2: REGISTRATION FORM */}
              {authMode === 'register' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (authPass !== authPassConfirm) {
                      showToast('Confirm passwords must match exactly.', 'error');
                      return;
                    }

                    const res = await register(authName, authEmail, authPass, authPassConfirm, authRefCode);
                    if (res.success) {
                      setAuthMode('verify');
                    } else {
                      showToast(res.error || 'Registration failed.', 'error');
                    }
                  }}
                  className="space-y-3 text-xs"
                >
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Full Name</label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Email Address</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Password</label>
                      <input
                        type="password"
                        required
                        value={authPass}
                        placeholder="pass123"
                        onChange={(e) => setAuthPass(e.target.value)}
                        className="w-full glass-input px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Confirm</label>
                      <input
                        type="password"
                        required
                        value={authPassConfirm}
                        placeholder="pass123"
                        onChange={(e) => setAuthPassConfirm(e.target.value)}
                        className="w-full glass-input px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Referral Code (Optional)</label>
                    <input
                      type="text"
                      value={authRefCode}
                      onChange={(e) => setAuthRefCode(e.target.value)}
                      placeholder="SUPER100"
                      className="w-full glass-input px-3.5 py-2 text-xs text-white font-mono uppercase"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-xl text-xs font-bold font-display shadow-md cursor-pointer mt-3"
                  >
                    Create Account
                  </button>

                  <p className="text-center text-[10px] text-gray-500 font-sans mt-2">
                    Already registered?{' '}
                    <button type="button" onClick={() => setAuthMode('login')} className="text-purple-400 hover:underline select-none cursor-pointer font-bold">Login</button>
                  </p>
                </form>
              )}

              {/* AUTH PANEL 3: 6-DIGIT EMAIL CODE VERIFICATION Flow (Section 3) */}
              {authMode === 'verify' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await verifyCode(authEmail, authVerifyCode);
                    if (res.success) {
                      setAuthMode('login');
                      setAuthVerifyCode('');
                    } else {
                      showToast(res.error || 'Verification pin error.', 'error');
                    }
                  }}
                  className="space-y-4"
                >
                  <p className="text-xs text-gray-400 font-sans leading-relaxed">
                    We sent a random 6-digit verification code to <span className="text-white font-semibold font-mono">{authEmail}</span>. Enter code below to activate your AppHub license.
                  </p>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono font-bold text-gray-500">Enter Clearance Pin</label>
                    <input
                      type="text"
                      required
                      value={authVerifyCode}
                      placeholder="------"
                      maxLength={6}
                      onChange={(e) => setAuthVerifyCode(e.target.value)}
                      className="w-full glass-input text-center py-3 text-lg font-mono font-black tracking-widest text-[#d946ef]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold font-display transition-transform active:scale-95 cursor-pointer"
                  >
                    Confirm Clearances Pin
                  </button>

                  <div className="flex justify-between items-center text-[10px] font-mono mt-3">
                    <span className="text-gray-500">No code received?</span>
                    {resendCooldown > 0 ? (
                      <span className="text-purple-400">Resend in {resendCooldown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          const success = await resendCode(authEmail);
                          if (success) {
                            setResendCooldown(60); // 60s cooldown limit!
                          }
                        }}
                        className="text-purple-400 hover:underline cursor-pointer font-bold"
                      >
                        Resend Code
                      </button>
                    )}
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: CHECKOUT BILLING SCREEN */}
      <AnimatePresence>
        {checkingOutProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm glass-card rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-base font-semibold text-white font-display">Confirm Purchase Checkout</h3>
                <button
                  onClick={() => setCheckingOutProduct(null)}
                  className="p-1 rounded-full text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#111115] border border-white/5 p-4 rounded-2xl flex items-center gap-3">
                <img src={checkingOutProduct.screenshots?.[0]} alt="" className="w-14 h-14 object-cover rounded-xl border border-white/5 shrink-0" />
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-sm font-semibold text-white truncate font-display">{checkingOutProduct.name}</h4>
                  <p className="text-xs text-gray-500 truncate font-mono">By: {checkingOutProduct.developerName}</p>
                  <p className="text-sm font-bold text-purple-400 font-display mt-1">{formatPrice(checkingOutProduct.price)}</p>
                </div>
              </div>

              {/* checkout payment choices */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-mono font-bold text-gray-500 block">Payment Strategy</span>
                
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <button
                    onClick={() => setPaymentChoice('wallet')}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                      paymentChoice === 'wallet' 
                        ? 'border-purple-500 bg-purple-500/5 text-white' 
                        : 'border-white/5 bg-black/20 text-gray-400 hover:text-white'
                    }`}
                  >
                    <Wallet className="w-5 h-5 text-purple-400" />
                    <span className="font-semibold font-display">Use Wallet</span>
                  </button>

                  <button
                    onClick={() => setPaymentChoice('card')}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                      paymentChoice === 'card' 
                        ? 'border-purple-500 bg-purple-500/5 text-white' 
                        : 'border-white/5 bg-black/20 text-gray-400 hover:text-white'
                    }`}
                  >
                    <Plus className="w-5 h-5 text-cyan-400" />
                    <span className="font-semibold font-display">Bank Card</span>
                  </button>
                </div>
              </div>

              <button
                onClick={handlePurchaseProcess}
                className="w-full py-3 mt-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl text-xs font-bold font-display shadow-lg shadow-purple-500/10 cursor-pointer"
              >
                Confirm Purchase Payment
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <LocalizationProvider>
        <AuthProvider>
          <MainAppLayout />
        </AuthProvider>
      </LocalizationProvider>
    </ToastProvider>
  );
}
