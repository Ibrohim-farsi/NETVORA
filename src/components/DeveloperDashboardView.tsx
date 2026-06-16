import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Laptop, Bot, Smartphone, Eye, Download, Wallet, Star, BarChart3,
  Edit3, Trash2, ArrowUpRight, Upload, X, ShieldAlert, History, KeyRound, Check
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from './AuthContext';
import { useLocalization } from './LocalizationContext';
import { useToast } from './ToastContext';
import { Product, ProductCategory } from '../types';

export default function DeveloperDashboardView() {
  const { user, requestWithdrawal, refreshUser } = useAuth();
  const { t, formatPrice } = useLocalization();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'products' | 'add' | 'analytics' | 'withdraw'>('products');
  const [developerProducts, setDeveloperProducts] = useState<Product[]>([]);
  const [analytics, setAnalytics] = useState({
    productCount: 0,
    totalViews: 0,
    totalDownloads: 0,
    rawRevenue: 0,
    netEarnings: 0,
    avgRating: 5.0
  });

  // Version patch modal state
  const [updatingProduct, setUpdatingProduct] = useState<Product | null>(null);
  const [newVersion, setNewVersion] = useState('');
  const [newChangelog, setNewChangelog] = useState('');

  // Submit product states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('apps');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('0');
  const [isFree, setIsFree] = useState(true);
  const [externalUrl, setExternalUrl] = useState('');
  const [fileSize, setFileSize] = useState('15 MB');
  const [compatibility, setCompatibility] = useState('Android 9.0+');
  const [tags, setTags] = useState('');
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // File Upload drag states
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([
    'https://images.unsplash.com/photo-1626379953822-baec19c3bbcd?w=600&auto=format&fit=crop&q=80'
  ]);

  // Withdraw states
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const fetchDeveloperStats = async () => {
    if (!user) return;
    try {
      // Fetch analyst data
      const statRes = await fetch(`/api/developer/analytics/${user.id}`);
      if (statRes.ok) {
        const statData = await statRes.json();
        setAnalytics(statData);
      }

      // Fetch developer products
      const pRes = await fetch('/api/products');
      if (pRes.ok) {
        const pData: Product[] = await pRes.json();
        // Since we are simulating, we'll fetch all products but filter down those matching developer id
        const filtered = pData.filter(p => p.developerId === user.id);
        setDeveloperProducts(filtered);
      }
    } catch (e) {
      console.error('Failed to load publisher stats:', e);
    }
  };

  useEffect(() => {
    fetchDeveloperStats();
  }, [user?.id, activeTab]);

  if (!user || (user.role !== 'developer' && user.role !== 'admin' && user.role !== 'superadmin')) {
    return (
      <div className="text-center py-20 glass-card rounded-3xl border border-white/5 p-8 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-purple-400 mx-auto" />
        <h3 className="text-lg font-semibold text-white mt-4 font-display">License Required</h3>
        <p className="text-sm text-gray-400 mt-2 font-sans">
          You are currently signed in as a consumer. To upload mobile apps, bot links, and source codes, please visit settings to register your developer credentials.
        </p>
      </div>
    );
  }

  // File drag-and-drop mechanics (USABILITY REQUIREMENT)
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      showToast(`Attached local installer archive: ${file.name}`, 'info');
    }
  };

  const handleManualFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFileName(file.name);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      showToast(`Attached archive: ${file.name}`, 'info');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !shortDesc || !description) {
      showToast('Kindly fill all required metadata fields.', 'error');
      return;
    }

    setSubmittingProduct(true);
    try {
      const res = await fetch('/api/products/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          category,
          shortDescription: shortDesc,
          description,
          price: isFree ? 0 : parseFloat(price) || 0,
          isFree,
          screenshots,
          fileUrl: uploadedFileName ? `https://apphub.market/files/${uploadedFileName}` : '',
          externalUrl: category === 'bots' ? externalUrl : '',
          fileSize,
          compatibility,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean),
          developerId: user.id,
          developerName: user.name
        })
      });

      if (res.ok) {
        showToast('Submission uploaded! Sent to administrators for review.', 'success');
        // Reset inputs
        setName('');
        setShortDesc('');
        setDescription('');
        setPrice('0');
        setIsFree(true);
        setUploadedFileName('');
        setExternalUrl('');
        setActiveTab('products');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to submit application.', 'error');
      }
    } catch (e) {
      showToast('Problem connecting to backend server.', 'error');
    } finally {
      setSubmittingProduct(false);
    }
  };

  const handleVersionPatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingProduct) return;

    try {
      const res = await fetch(`/api/products/${updatingProduct.id}/version`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: newVersion,
          changelog: newChangelog,
          developerId: user.id
        })
      });

      if (res.ok) {
        showToast('Patch information uploaded successfully!', 'success');
        setUpdatingProduct(null);
        setNewVersion('');
        setNewChangelog('');
        fetchDeveloperStats();
      }
    } catch (e) {
      showToast('Failed to deploy patch details.', 'error');
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(withdrawAmount);
    if (!payoutDetails) {
      showToast('Beneficiary bank card configuration is required.', 'error');
      return;
    }

    if (user.walletBalance < val) {
      showToast('Withdrawal sum exceeds your earnings balance.', 'error');
      return;
    }

    setSubmittingWithdraw(true);
    const res = await requestWithdrawal(val, payoutDetails);
    setSubmittingWithdraw(false);

    if (res.success) {
      setWithdrawAmount('100');
      setPayoutDetails('');
      refreshUser();
    } else {
      showToast(res.error || 'Withdrawal rejected.', 'error');
    }
  };

  // Recharts analytic coordinates
  const chartData = [
    { date: 'Mon', downloads: 14, earnings: 45 },
    { date: 'Tue', downloads: 22, earnings: 90 },
    { date: 'Wed', downloads: 35, earnings: 180 },
    { date: 'Thu', downloads: 29, earnings: 120 },
    { date: 'Fri', downloads: 44, earnings: 250 },
    { date: 'Sat', downloads: 68, earnings: 410 },
    { date: 'Sun', downloads: 55, earnings: 380 },
  ];

  return (
    <div className="space-y-8 text-left">
      {/* Overview Analytics row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-2">
          <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wide">Published Products</span>
          <p className="text-2xl font-black text-white font-display">{analytics.productCount}</p>
        </div>
        <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-2">
          <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wide">Total Product Views</span>
          <p className="text-2xl font-black text-cyan-400 font-display">{analytics.totalViews}</p>
        </div>
        <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-2">
          <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wide">Downloads Logged</span>
          <p className="text-2xl font-black text-emerald-400 font-display">{analytics.totalDownloads}</p>
        </div>
        <div className="glass-card rounded-2xl p-5 border border-white/5 space-y-2">
          <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wide">Net Commission Earnings</span>
          <p className="text-2xl font-black text-fuchsia-400 font-display">
            {formatPrice(user.walletBalance)}
          </p>
        </div>
      </div>

      {/* Segment navigation bar */}
      <div className="flex p-1 bg-black/40 rounded-2xl border border-white/5 select-none overflow-x-auto">
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
            activeTab === 'products' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Laptop className="w-4 h-4" />
          My Submissions ({developerProducts.length})
        </button>
        <button
          onClick={() => setActiveTab('add')}
          className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
            activeTab === 'add' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
            activeTab === 'analytics' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Analytics Trend
        </button>
        <button
          onClick={() => setActiveTab('withdraw')}
          className={`flex items-center justify-center gap-2 flex-1 min-w-[120px] py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display ${
            activeTab === 'withdraw' ? 'bg-white/5 border border-white/10 text-white shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4" />
          Payouts
        </button>
      </div>

      {/* Tab 1: Products Listing */}
      {activeTab === 'products' && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
          <h3 className="text-lg font-bold text-white tracking-tight font-display">My Catalog Submissions</h3>

          {developerProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-500 text-sm font-sans">
              You haven't submitted any applications yet. Click "Add Product" to make your first upload!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {developerProducts.map((p) => (
                <div key={p.id} className="p-5 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono tracking-wider uppercase ${
                        p.status === 'approved' ? 'text-emerald-400 bg-emerald-500/10' :
                        p.status === 'pending' ? 'text-amber-400 bg-amber-500/10' : 'text-rose-400 bg-rose-500/10'
                      }`}>
                        {p.status}
                      </span>
                      <h4 className="text-base font-semibold text-white tracking-tight mt-1.5 font-display">
                        {p.name}
                      </h4>
                      <p className="text-xs text-gray-400 font-sans mt-1 line-clamp-1">
                        {p.shortDescription}
                      </p>
                    </div>

                    <span className="text-xs font-bold font-display text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 rounded-lg">
                      {p.isFree ? 'Free' : `$${p.price.toFixed(2)}`}
                    </span>
                  </div>

                  {/* Rejection context if rejected */}
                  {p.status === 'rejected' && p.rejectionReason && (
                    <div className="p-3 bg-rose-950/20 border border-rose-500/15 rounded-xl text-xs text-rose-300">
                      <strong>Rejection Reason:</strong> {p.rejectionReason}
                    </div>
                  )}

                  {/* Rating indicator */}
                  <div className="flex items-center gap-6 text-xs text-gray-400 font-mono">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      {p.views || 0}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      {p.downloads || 0}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {p.rating || '5.0'}
                    </span>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-white/5">
                    <button
                      onClick={() => {
                        setUpdatingProduct(p);
                        setNewVersion(p.version);
                        setNewChangelog('');
                      }}
                      className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs leading-none transition-colors cursor-pointer text-center"
                    >
                      Deploy Update
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Add Product Form (USABILITY REQUIRED DRAG-AND-DROP) */}
      {activeTab === 'add' && (
        <form onSubmit={handleCreateProduct} className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
          <h3 className="text-lg font-bold text-white tracking-tight font-display">Submit New Product</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Product Name</label>
              <input
                type="text"
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
                placeholder="Product title (e.g. Fast Messenger)..."
                className="w-full glass-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Core Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full glass-input px-3.5 py-2.5 text-xs text-white"
              >
                <option value="apps">Mobile or Desktop Desktop App (APK, EXE)</option>
                <option value="bots">Telegram Chatbot service (URL schema)</option>
                <option value="web">Web Script or source code template</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Short Catchy Slogan</label>
            <input
              type="text"
              value={shortDesc}
              required
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Give a brief 1-sentence descriptor..."
              className="w-full glass-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Full Features Markdown Description</label>
            <textarea
              value={description}
              required
              rows={4}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what your app does, installation instructions, full requirements list, logs, policies..."
              className="w-full glass-input px-3.5 py-3 text-sm focus:ring-1"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3 p-4 bg-black/20 rounded-2xl border border-white/5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Monetization Preference</label>
                <label className="flex items-center gap-2 text-xs font-semibold text-white select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFree}
                    onChange={(e) => setIsFree(e.target.checked)}
                    className="accent-purple-600 rounded"
                  />
                  Mark as Free product
                </label>
              </div>

              {!isFree && (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-[9px] uppercase font-bold text-gray-500 font-mono">Price (Base USD value)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    min="1"
                    step="0.1"
                    className="w-full glass-input px-3.5 py-2 text-xs text-white"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Compatibility OS</label>
              <input
                type="text"
                value={compatibility}
                onChange={(e) => setCompatibility(e.target.value)}
                placeholder="E.g. Android 10+ or Browser compatible"
                className="w-full glass-input px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Conditional attachment fields depending on category choice */}
          {category === 'bots' ? (
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Telegram Bot Link</label>
              <input
                type="url"
                value={externalUrl}
                required
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://t.me/your_bot_id"
                className="w-full glass-input px-3.5 py-2.5 text-sm"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono block">
                Deliverable Package Archive (ZIP, APK, EXE)
              </label>
              {/* Drag-and-drop installer upload (Touch-first click and drag) */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                  dragOver 
                    ? 'border-purple-500 bg-purple-500/5' 
                    : 'border-white/10 bg-black/20 hover:border-purple-500/30'
                }`}
              >
                <input
                  type="file"
                  accept=".apk,.zip,.rar,.exe"
                  onChange={handleManualFileSelect}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
                <Upload className="w-8 h-8 text-purple-400 mb-2" />
                {uploadedFileName ? (
                  <div className="text-center font-mono text-xs text-emerald-400">
                    <p className="font-semibold">{uploadedFileName}</p>
                    <p className="text-[10px] text-gray-500 mt-1">Ready for submission (Size: {fileSize})</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-sm text-gray-200 font-semibold">Drag & drop your archive here</p>
                    <p className="text-xs text-gray-500 mt-1">or browse files manually from computer</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Target Tags (Comma separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="E.g. tools, utility, speed, messaging..."
              className="w-full glass-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submittingProduct}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold tracking-wide transition-all scale-95 active:scale-90 cursor-pointer font-display"
          >
            {submittingProduct ? 'Submitting...' : 'Upload Product'}
          </button>
        </form>
      )}

      {/* Tab 3: Recharts Graphical Analytics */}
      {activeTab === 'analytics' && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Publisher Business Insights</h3>
            <span className="text-xs font-mono text-gray-400">Historical performance stats</span>
          </div>

          {/* Simple area evaluation charts using recharts */}
          <div className="w-full h-[320px] bg-black/20 rounded-2xl p-4 border border-white/5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorDownloads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4af37" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#d4af37" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: 8, color: 'white', fontSize: 12 }} />
                <Area type="monotone" dataKey="downloads" name="Installations" stroke="#a855f7" fillOpacity={1} fill="url(#colorDownloads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tab 4: Withdraw Payout Earnings */}
      {activeTab === 'withdraw' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
          {/* withdrawal forms */}
          <form onSubmit={handleRequestPayout} className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
            <h3 className="text-base font-semibold text-white tracking-tight font-display">Request Withdrawal Payout</h3>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Withdrawal Amount (USD)</label>
              <input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                min="10"
                required
                className="w-full glass-input px-3.5 py-2.5 text-sm font-mono"
              />
              <p className="text-[9px] text-gray-500">Min $10.00 withdrawal balance threshold</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 font-mono">Transfer credentials details</label>
              <textarea
                value={payoutDetails}
                required
                rows={3}
                onChange={(e) => setPayoutDetails(e.target.value)}
                placeholder="Insert your Bank card details, Somoni numbers (+992 900 11 2233), or USDT TRC20 wallet code..."
                className="w-full glass-input px-3.5 py-2.5 text-xs focus:ring-1 text-white font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={submittingWithdraw}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer font-display"
            >
              Request Withdrawal
            </button>
          </form>

          {/* payout explanation banner */}
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
            <h4 className="text-sm font-semibold text-white font-display">Withdrawal Ledger Policies</h4>
            <p className="text-xs text-gray-400 font-sans leading-relaxed">
              We process payouts manually relative to secure channels of CIS-region banking integrations. Standard lead time for cards (Somoni Credit, Visa/Master) is up to **24 hours**. TRC20 USDT payments are settled instantly upon administrator clearance.
            </p>

            <div className="pt-4 border-t border-white/5">
              <p className="text-[11px] text-gray-500 uppercase tracking-wider font-mono font-bold">Authorized beneficiary cards</p>
              <ul className="text-xs text-gray-300 space-y-1 font-mono mt-2 pl-3 list-disc">
                <li>Alif somoni card transfer</li>
                <li>Dushanbe City DC card transfer</li>
                <li>USDT TRC20 (Tether)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Inline update patch modal render */}
      <AnimatePresence>
        {updatingProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md glass-card rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-base font-semibold text-white font-display">Deploy Project Patch</h3>
                <button 
                  onClick={() => setUpdatingProduct(null)}
                  className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleVersionPatch} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-gray-500 font-bold block">New Version Number</label>
                  <input
                    type="text"
                    required
                    value={newVersion}
                    onChange={(e) => setNewVersion(e.target.value)}
                    placeholder="E.g. v1.1.2"
                    className="w-full glass-input px-3.5 py-2 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-gray-500 font-bold block">Developer Changelog File</label>
                  <textarea
                    required
                    rows={3}
                    value={newChangelog}
                    onChange={(e) => setNewChangelog(e.target.value)}
                    placeholder="List the fixes, features, or upgrades rolled in this version..."
                    className="w-full glass-input px-3.5 py-2.5 text-xs font-sans"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-xl text-xs font-semibold tracking-wide shadow-md transition-all active:scale-95 cursor-pointer font-display"
                >
                  Confirm Version Updates
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
