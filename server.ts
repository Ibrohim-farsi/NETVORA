import express from 'express';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { getDB, saveDB, DBTemplate } from './db-helper';
import { 
  User, Product, Review, Transaction, SliderSlide, SiteSettings, 
  AbuseReport, WithdrawalRequest, DictionaryLanguage, ProductCategory 
} from './src/types';

dotenv.config();

const app = express();
const PORT = 3000;

// Setup basic middlewares with high limit for base64 uploads
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Create a Nodemailer transporter dynamically based on env or db settings
function getMailerTransporter() {
  const db = getDB();
  const host = db.settings?.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(db.settings?.smtpPort || process.env.SMTP_PORT || '465');
  const user = db.settings?.smtpUser || process.env.SMTP_USER;
  const pass = db.settings?.smtpPass || process.env.SMTP_PASS;

  if (user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  }
  return null;
}

// Real/Mock Email Dispatcher
async function sendVerificationEmail(email: string, code: string, name: string) {
  const db = getDB();
  const fromName = db.settings?.smtpFrom || process.env.SMTP_FROM || 'AppHub Market <noreply@apphub.market>';
  const subject = 'Verify Your AppHub Market Account';
  const content = `Hello ${name},\n\nYour 6-digit verification code is: ${code}\n\nThis code expires in 10 minutes.\n\nBest regards,\nAppHub Market Team`;

  console.log(`[VERIFICATION EMAIL PENDING TO ${email}] Pin code: ${code}`);

  const transporter = getMailerTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromName,
        to: email,
        subject: subject,
        text: content,
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; background-color: #ffffff;">
            <h2 style="color: #6b21a8; text-align: center; margin-top: 0;">AppHub Market</h2>
            <p style="font-size: 14px; color: #374151;">Hello <strong>${name}</strong>,</p>
            <p style="font-size: 14px; color: #374151;">Thank you for registering at AppHub Market. Please use the following 6-digit verification code to complete your registration:</p>
            <div style="background-color: #f3e8ff; border: 1px dashed #c084fc; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
              <span style="font-size: 32px; font-weight: bold; font-family: monospace; letter-spacing: 4px; color: #7e22ce;">${code}</span>
            </div>
            <p style="font-size: 12px; color: #6b7280; text-align: center; margin-bottom: 0;">This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
          </div>
        `,
      });
      console.log(`[EMAIL SEND SUCCESS] Email successfully dispatched to ${email}`);
    } catch (error) {
      console.error(`[EMAIL SEND ERROR] Failed to dispatch email to ${email}:`, error);
    }
  } else {
    console.log(`
============================================================
[SIMULATED EMAIL DISPATCHER] (SMTP_USER or SMTP_PASS not set)
To: ${name} <${email}>
Subject: Verify Your AppHub Market Account
Content: Your 6-digit verification code is: ${code} (Expires in 10 minutes)
============================================================
To enable sending real emails, please specify your email credentials in the settings or set:
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
`);
  }
}

// Generate random ID
function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

// Global Maintenance Guard Middleware (bypasses admins)
function checkMaintenance(req: express.Request, res: express.Response, next: express.NextFunction) {
  const db = getDB();
  const isAdminRequest = req.path.startsWith('/api/admin') || req.path.includes('/admin');
  const userRole = req.headers['x-user-role'] as string; // Easy client-to-server role assertion or authorization payload for development

  if (db.settings.maintenanceMode && !isAdminRequest && userRole !== 'admin' && userRole !== 'superadmin') {
    return res.status(503).json({ 
      maintenance: true, 
      message: 'Site is currently in maintenance mode. Please try again later.' 
    });
  }
  next();
}

app.use(checkMaintenance);

// DEV DEBUG: Get verification codes for simple UI retrieval during testing!
app.get('/api/dev/get-codes', (req, res) => {
  const db = getDB();
  res.json(db.verificationCodes);
});

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, confirmPassword, referredBy } = req.body;
  if (!name || !email || !password || !confirmPassword) {
    return res.status(400).json({ error: 'All fields are strictly required.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  const db = getDB();
  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  // Create verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

  const userId = generateId('usr');
  const referralCode = name.slice(0, 4).toUpperCase() + Math.floor(100 + Math.random() * 900);

  // Default balance award if referred
  let referralBonusAwarded = false;
  let referrerId = '';
  if (referredBy) {
    const refUser = db.users.find(u => u.referralCode.toUpperCase() === referredBy.toUpperCase());
    if (refUser) {
      referrerId = refUser.id;
    }
  }

  const newUser: User = {
    id: userId,
    name,
    email: email.toLowerCase(),
    role: 'user', // Default registered user
    isVerified: false,
    walletBalance: 0,
    isBanned: false,
    referralCode,
    referredBy: referrerId || undefined,
    notificationPreferences: {
      email: true,
      push: true
    }
  };

  // Secure Password Hashing
  const passHash = crypto.createHash('sha256').update(password).digest('hex');

  // Store user and credentials
  db.users.push(newUser);
  db.passwords[userId] = passHash;
  db.verificationCodes[email.toLowerCase()] = { code, expires };

  saveDB(db);
  sendVerificationEmail(email, code, name);

  res.json({ 
    success: true, 
    userId: newUser.id,
    email: newUser.email,
    message: 'Registration successful! Verification code sent to email.' 
  });
});

app.post('/api/auth/verify', (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: 'Email and verification code are required.' });
  }

  const db = getDB();
  const cleanEmail = email.toLowerCase();
  const stored = db.verificationCodes[cleanEmail];

  if (!stored) {
    return res.status(400).json({ error: 'No verification request pending for this email.' });
  }

  if (new Date(stored.expires) < new Date()) {
    return res.status(400).json({ error: 'Verification code has expired. Please request a new one.' });
  }

  if (stored.code !== code) {
    return res.status(400).json({ error: 'Incorrect verification code.' });
  }

  // Update verified status
  const user = db.users.find(u => u.email === cleanEmail);
  if (!user) {
    return res.status(404).json({ error: 'User registration could not be located.' });
  }

  user.isVerified = true;
  delete db.verificationCodes[cleanEmail];

  // Referral bonus processing
  if (user.referredBy) {
    const referrer = db.users.find(u => u.id === user.referredBy);
    if (referrer) {
      // Award bonuses: 2 USD to referrer, 1 USD to referee on registration verification
      referrer.walletBalance += 2.0;
      user.walletBalance += 1.0;

      // Log transaction
      db.transactions.push({
        id: generateId('tx'),
        userId: referrer.id,
        userName: referrer.name,
        type: 'earnings',
        amount: 2.0,
        currency: 'USD',
        localAmount: 2.0,
        status: 'completed',
        date: new Date().toISOString(),
        description: `Referral signup bonus for inviting ${user.name}`
      });

      db.transactions.push({
        id: generateId('tx'),
        userId: user.id,
        userName: user.name,
        type: 'topup',
        amount: 1.0,
        currency: 'USD',
        localAmount: 1.0,
        status: 'completed',
        date: new Date().toISOString(),
        description: `Referral sign-up credit`
      });
    }
  }

  saveDB(db);

  res.json({ 
    success: true, 
    userId: user.id, 
    message: 'Account successfully verified! You may now log in.' 
  });
});

app.post('/api/auth/resend', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email parameter is required.' });
  }

  const db = getDB();
  const cleanEmail = email.toLowerCase();
  const user = db.users.find(u => u.email === cleanEmail);
  if (!user) {
    return res.status(404).json({ error: 'No user exists with this email address.' });
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  db.verificationCodes[cleanEmail] = { code, expires };
  saveDB(db);

  sendVerificationEmail(cleanEmail, code, user.name);

  res.json({ success: true, message: 'New code sent. Please check your email.' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = getDB();
  const cleanEmail = email.toLowerCase();
  const user = db.users.find(u => u.email === cleanEmail);

  if (!user) {
    return res.status(400).json({ error: 'No account registered with this email address.' });
  }

  if (user.isBanned) {
    return res.status(403).json({ 
      error: `Your account has been banned. Reason: ${user.banReason || 'Policy Violation'}` 
    });
  }

  const userHash = db.passwords[user.id];
  const inputHash = crypto.createHash('sha256').update(password).digest('hex');

  if (userHash !== inputHash && userHash !== password) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  if (!user.isVerified) {
    return res.status(403).json({ 
      error: 'Account email has not been verified yet.', 
      unverified: true 
    });
  }

  res.json({ success: true, user });
});

// Forgot Password Flow
app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required.' });

  const db = getDB();
  const cleanEmail = email.toLowerCase();
  const user = db.users.find(u => u.email === cleanEmail);
  if (!user) return res.status(404).json({ error: 'No user found with this email address.' });

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  db.verificationCodes[cleanEmail] = { code, expires };
  saveDB(db);

  sendVerificationEmail(cleanEmail, code, user.name);
  res.json({ success: true, message: 'Password recovery verification code dispatched.' });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    return res.status(400).json({ error: 'All parameters must be provided.' });
  }

  const db = getDB();
  const cleanEmail = email.toLowerCase();
  const stored = db.verificationCodes[cleanEmail];

  if (!stored || stored.code !== code || new Date(stored.expires) < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired recovery code.' });
  }

  const user = db.users.find(u => u.email === cleanEmail);
  if (!user) return res.status(404).json({ error: 'User accounts could not be mapped.' });

  const hashed = crypto.createHash('sha256').update(newPassword).digest('hex');
  db.passwords[user.id] = hashed;
  delete db.verificationCodes[cleanEmail];
  saveDB(db);

  res.json({ success: true, message: 'Your password has been securely reset. You can now login.' });
});


// ==========================================
// MARKET CATALOG ENDPOINTS
// ==========================================

app.get('/api/products', (req, res) => {
  const { category, type, search, sort } = req.query;
  const db = getDB();

  let list = db.products.filter(p => p.status === 'approved');

  // Apply filters
  if (category && category !== 'all') {
    list = list.filter(p => p.category === category);
  }
  if (type === 'free') {
    list = list.filter(p => p.isFree);
  } else if (type === 'paid') {
    list = list.filter(p => !p.isFree);
  }

  if (search) {
    const q = (search as string).toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || p.shortDescription.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q)));
  }

  // Sorting
  if (sort === 'downloads') {
    list.sort((a, b) => b.downloads - a.downloads);
  } else {
    // Default newest
    list.sort((a, b) => b.id.localeCompare(a.id));
  }

  res.json(list);
});

app.get('/api/products/search-suggestions', (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  const db = getDB();
  const query = (q as string).toLowerCase();
  const items = db.products
    .filter(p => p.status === 'approved' && (p.name.toLowerCase().includes(query) || p.tags.some(t => t.toLowerCase().includes(query))))
    .slice(0, 5)
    .map(p => ({ id: p.id, name: p.name, category: p.category }));
  res.json(items);
});

// Single product details
app.get('/api/products/:id', (req, res) => {
  const db = getDB();
  const prod = db.products.find(p => p.id === req.params.id);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });

  // Increment views
  prod.views = (prod.views || 0) + 1;
  saveDB(db);

  // Load reviews
  const reviews = db.reviews.filter(r => r.productId === prod.id);

  // Find related products (same category, approved, exc. current)
  const related = db.products
    .filter(p => p.category === prod.category && p.id !== prod.id && p.status === 'approved')
    .slice(0, 3);

  res.json({ product: prod, reviews, related });
});

// Submit a product (Developer)
app.post('/api/products/submit', (req, res) => {
  const { 
    name, category, shortDescription, description, price, isFree, 
    screenshots, fileUrl, externalUrl, fileSize, compatibility, tags, version, changelog, developerId, developerName
  } = req.body;

  if (!name || !category || !shortDescription || !description || !developerId) {
    return res.status(400).json({ error: 'Name, Category, Short Description, and Full Description are required.' });
  }

  const db = getDB();
  const dev = db.users.find(u => u.id === developerId);
  if (!dev || (dev.role !== 'developer' && dev.role !== 'admin' && dev.role !== 'superadmin')) {
    return res.status(403).json({ error: 'Only publishers/developers can submit products.' });
  }

  const pPrice = isFree ? 0 : parseFloat(price) || 0;

  const newProduct: Product = {
    id: generateId('prod'),
    name,
    category,
    shortDescription,
    description,
    price: pPrice,
    isFree: !!isFree,
    screenshots: screenshots || [],
    fileUrl: fileUrl || '',
    externalUrl: externalUrl || '',
    fileSize: fileSize || 'Unknown size',
    compatibility: compatibility || 'Universal',
    developerId,
    developerName: developerName || dev.name,
    rating: 5.0,
    ratingCount: 0,
    status: 'pending', // Awaiting admin approval moderations
    views: 0,
    downloads: 0,
    revenue: 0,
    version: version || '1.0.0',
    changelog: changelog || 'Initial release',
    tags: tags || []
  };

  db.products.push(newProduct);
  saveDB(db);

  res.json({ success: true, product: newProduct, message: 'Product submitted successfully. Pending admin review.' });
});

// Edit existing product
app.post('/api/products/:id/edit', (req, res) => {
  const { name, shortDescription, description, price, isFree, screenshots, fileUrl, externalUrl, fileSize, compatibility, tags, developerId } = req.body;
  const db = getDB();
  const productIdx = db.products.findIndex(p => p.id === req.params.id);
  if (productIdx === -1) return res.status(404).json({ error: 'Product not found.' });

  const product = db.products[productIdx];
  if (product.developerId !== developerId && req.headers['x-user-role'] !== 'admin' && req.headers['x-user-role'] !== 'superadmin') {
    return res.status(403).json({ error: 'Unauthorized to modify this product.' });
  }

  product.name = name;
  product.shortDescription = shortDescription;
  product.description = description;
  product.price = isFree ? 0 : parseFloat(price) || 0;
  product.isFree = !!isFree;
  if (screenshots) product.screenshots = screenshots;
  if (fileUrl) product.fileUrl = fileUrl;
  if (externalUrl) product.externalUrl = externalUrl;
  if (fileSize) product.fileSize = fileSize;
  if (compatibility) product.compatibility = compatibility;
  if (tags) product.tags = tags;

  // Set pending review again to maintain safe content
  product.status = 'pending';

  saveDB(db);
  res.json({ success: true, product, message: 'Product updated and sent to admin for re-approval.' });
});

// Update product version (Changlogs)
app.post('/api/products/:id/version', (req, res) => {
  const { version, changelog, developerId } = req.body;
  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  if (product.developerId !== developerId) {
    return res.status(403).json({ error: 'Unauthorized to publish updates on this product.' });
  }

  product.version = version;
  product.changelog = changelog;
  // Version updates go to pending review for security verification
  product.status = 'pending';

  saveDB(db);
  res.json({ success: true, message: 'New version submitted pending review.' });
});

// Submit review
app.post('/api/products/:id/review', (req, res) => {
  const { userId, userName, userAvatar, rating, comment } = req.body;
  if (!userId || !rating || !comment) {
    return res.status(400).json({ error: 'Rating and comments are required.' });
  }

  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  // Check if they've purchased or downloaded it (verified review constraint!)
  const hasHistory = db.transactions.some(tx => tx.userId === userId && tx.description.includes(product.name));
  const isFree = product.isFree;
  // If free, we check if they previously downloaded, if paid they must have premium invoice. Let's make it friendly but secure:
  if (!isFree && !hasHistory) {
    return res.status(403).json({ error: 'You must purchase this product before writing a review.' });
  }

  const newReview: Review = {
    id: generateId('rev'),
    productId: product.id,
    userId,
    userName,
    userAvatar: userAvatar || '',
    rating: parseInt(rating),
    comment,
    date: new Date().toISOString().split('T')[0]
  };

  db.reviews.push(newReview);

  // Recalculate average rating
  const pReviews = db.reviews.filter(r => r.productId === product.id);
  const avg = pReviews.reduce((sum, r) => sum + r.rating, 0) / pReviews.length;
  product.rating = parseFloat(avg.toFixed(1));
  product.ratingCount = pReviews.length;

  saveDB(db);
  res.json({ success: true, review: newReview, rating: product.rating, ratingCount: product.ratingCount });
});

// Reply to review (Developer)
app.post('/api/products/:id/review/:reviewId/reply', (req, res) => {
  const { developerId, replyText } = req.body;
  if (!replyText) return res.status(400).json({ error: 'Reply text cannot be empty.' });

  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product || product.developerId !== developerId) {
    return res.status(403).json({ error: 'Only the product publisher can reply.' });
  }

  const review = db.reviews.find(r => r.id === req.params.reviewId);
  if (!review) return res.status(404).json({ error: 'Review not found.' });

  review.reply = {
    text: replyText,
    date: new Date().toISOString().split('T')[0]
  };

  saveDB(db);
  res.json({ success: true, review });
});

// File downloads or trigger "Direct Get"
app.post('/api/products/:id/download', (req, res) => {
  const { userId } = req.body;
  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  product.downloads = (product.downloads || 0) + 1;

  // Add a history item as a transaction if download wasn't logged yet
  if (userId) {
    const user = db.users.find(u => u.id === userId);
    if (user) {
      const alreadyHas = db.transactions.some(tx => tx.userId === userId && tx.description.includes(product.name));
      if (!alreadyHas) {
        db.transactions.push({
          id: generateId('tx'),
          userId,
          userName: user.name,
          type: 'purchase',
          amount: 0,
          currency: 'USD',
          localAmount: 0,
          status: 'completed',
          date: new Date().toISOString(),
          description: `Downloaded free product: ${product.name}`
        });
      }
    }
  }

  saveDB(db);
  res.json({ success: true, fileUrl: product.fileUrl || product.externalUrl, downloads: product.downloads });
});

// Report a product
app.post('/api/products/:id/report', (req, res) => {
  const { userId, userName, reason } = req.body;
  if (!reason) return res.status(400).json({ error: 'Reason is required to submit a report.' });

  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const report: AbuseReport = {
    id: generateId('rep'),
    productId: product.id,
    productName: product.name,
    reporterId: userId || 'guest',
    reporterName: userName || 'Guest User',
    reason,
    date: new Date().toISOString().split('T')[0],
    status: 'pending'
  };

  db.reports.push(report);
  saveDB(db);

  res.json({ success: true, message: 'Report submitted for review.' });
});


// ==========================================
// WALLET AND PAYMENTS SYSTEM
// ==========================================

// direct or manual deposit
app.post('/api/wallet/topup', (req, res) => {
  const { userId, amount, method, receiptBase64 } = req.body;
  if (!userId || !amount) {
    return res.status(400).json({ error: 'UserId and Amount are required.' });
  }

  const val = parseFloat(amount);
  if (isNaN(val) || val <= 0) {
    return res.status(400).json({ error: 'Invalid deposit amount.' });
  }

  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  // For manual receipts (including Alif, DC Bank, Tajik somatic banking templates)
  const isManual = method === 'Alif Bank' || method === 'DC Bank' || method === 'Manual Receipt';
  const txStatus = isManual ? 'pending' : 'completed';

  const txId = generateId('tx');
  const transaction: Transaction = {
    id: txId,
    userId,
    userName: user.name,
    type: 'topup',
    amount: val, // Keep USD / index base.
    currency: 'USD',
    localAmount: val,
    status: txStatus,
    date: new Date().toISOString().replace('T', ' ').slice(0, 16),
    paymentMethod: method || 'Credit Card',
    receiptUrl: receiptBase64 || undefined,
    description: isManual ? `Wallet top-up via ${method} (Awaiting Admin review)` : `Instant wallet top-up via Card`
  };

  if (txStatus === 'completed') {
    user.walletBalance = (user.walletBalance || 0) + val;
  }

  db.transactions.push(transaction);
  saveDB(db);

  res.json({ 
    success: true, 
    transaction, 
    balance: user.walletBalance,
    message: isManual ? 'Receipt uploaded! Awaiting administrator approval.' : 'Wallet balance updated instantly!'
  });
});

// Premium product purchase handler
app.post('/api/payments/purchase', (req, res) => {
  const { userId, productId, paymentMethod } = req.body;
  if (!userId || !productId) return res.status(400).json({ error: 'Parameters missing.' });

  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const product = db.products.find(p => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const price = product.price;

  // Let's check purchase from wallet
  if (paymentMethod === 'wallet') {
    if (user.walletBalance < price) {
      return res.status(400).json({ error: 'Insufficient wallet balance.' });
    }

    // Deduct
    user.walletBalance -= price;
  } else {
    // Simulated instant credit checkout
    // Instant payment success sandbox
  }

  // Credit Developer: 85% revenue split (15% platform commission)
  const devCut = price * 0.85;
  const developer = db.users.find(u => u.id === product.developerId);
  if (developer) {
    developer.walletBalance = (developer.walletBalance || 0) + devCut;
    product.revenue = (product.revenue || 0) + price;

    // Log Developer Earnings
    db.transactions.push({
      id: generateId('tx'),
      userId: developer.id,
      userName: developer.name,
      type: 'earnings',
      amount: devCut,
      currency: 'USD',
      localAmount: devCut,
      status: 'completed',
      date: new Date().toISOString(),
      description: `Sell compensation (85%) for product: ${product.name}`
    });
  }

  // Record user purchase
  product.downloads += 1;
  const invoiceNumber = `INV-${Math.floor(100000 + Math.random() * 900000)}`;

  db.transactions.push({
    id: generateId('tx'),
    userId: user.id,
    userName: user.name,
    type: 'purchase',
    amount: price,
    currency: 'USD',
    localAmount: price,
    status: 'completed',
    date: new Date().toISOString(),
    paymentMethod: paymentMethod === 'wallet' ? 'Wallet Balance' : 'Online Gateway',
    description: `Purchased premium product: ${product.name} (Invoice: ${invoiceNumber})`
  });

  saveDB(db);
  res.json({ success: true, invoiceNumber, balance: user.walletBalance, downloads: product.downloads });
});

// Developer withdrawal request
app.post('/api/wallet/withdraw', (req, res) => {
  const { developerId, amount, paymentDetails } = req.body;
  if (!developerId || !amount || !paymentDetails) {
    return res.status(400).json({ error: 'Missing withdrawing parameters.' });
  }

  const val = parseFloat(amount);
  const db = getDB();
  const dev = db.users.find(u => u.id === developerId);
  if (!dev) return res.status(404).json({ error: 'Developer not found.' });

  if (dev.walletBalance < val) {
    return res.status(400).json({ error: 'Insufficient earnings balance for this request.' });
  }

  // Deduct immediately (held in escrow/withdrawing)
  dev.walletBalance -= val;

  const withdrawId = generateId('wdr');
  const request: WithdrawalRequest = {
    id: withdrawId,
    developerId,
    developerName: dev.name,
    developerEmail: dev.email,
    amount: val,
    status: 'pending',
    paymentDetails,
    date: new Date().toISOString().replace('T', ' ').slice(0, 16)
  };

  db.withdrawals.push(request);

  // Record Transaction
  db.transactions.push({
    id: generateId('tx'),
    userId: dev.id,
    userName: dev.name,
    type: 'withdrawal',
    amount: val,
    currency: 'USD',
    localAmount: val,
    status: 'pending',
    date: new Date().toISOString(),
    description: `Withdrawal request to: ${paymentDetails}`
  });

  saveDB(db);
  res.json({ success: true, balance: dev.walletBalance, message: 'Withdrawal successfully scheduled.' });
});

app.get('/api/wallet/transactions/:userId', (req, res) => {
  const db = getDB();
  const list = db.transactions.filter(t => t.userId === req.params.userId);
  res.json(list.reverse());
});

// Upgrade user to Developer
app.post('/api/auth/become-developer', (req, res) => {
  const { userId } = req.body;
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  user.role = 'developer';
  user.isVerifiedDeveloper = true; // Set verified developer badge!
  saveDB(db);

  res.json({ success: true, user, message: 'Congratulations! You are now a verified publisher.' });
});


// ==========================================
// ADMIN DASHBOARD SECTION ENDPOINTS
// ==========================================

// Get KPI numbers
app.get('/api/admin/kpis', (req, res) => {
  const db = getDB();
  const totalUsers = db.users.length;
  const totalDevs = db.users.filter(u => u.role === 'developer').length;
  const totalProducts = db.products.length;
  
  // Total Platform Revenue triggers
  const completedPurchases = db.transactions.filter(t => t.type === 'purchase' && t.status === 'completed' && t.amount > 0);
  const totalRevenue = completedPurchases.reduce((sum, t) => sum + t.amount, 0);

  const pendingApprovals = db.products.filter(p => p.status === 'pending').length;
  const pendingWithdrawals = db.withdrawals.filter(w => w.status === 'pending').length;
  const pendingReceipts = db.transactions.filter(t => t.type === 'topup' && t.status === 'pending').length;

  res.json({
    totalUsers,
    totalDevs,
    totalProducts,
    totalRevenue,
    pendingApprovals,
    pendingWithdrawals,
    pendingReceipts
  });
});

// Admin product moderation approval / rejection
app.post('/api/admin/products/:id/status', (req, res) => {
  const { status, rejectionReason } = req.body;
  const db = getDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  product.status = status;
  if (rejectionReason) {
    product.rejectionReason = rejectionReason;
  }

  saveDB(db);
  res.json({ success: true, product, message: `Product is now ${status}.` });
});

// Edit, disable, or delete any product from admin
app.delete('/api/admin/products/:id', (req, res) => {
  const db = getDB();
  const index = db.products.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Product not found.' });

  db.products.splice(index, 1);
  saveDB(db);
  res.json({ success: true, message: 'Product successfully deleted from marketplace.' });
});

// View active validation reports
app.get('/api/admin/reports', (req, res) => {
  const db = getDB();
  res.json(db.reports);
});

app.post('/api/admin/reports/:id/resolve', (req, res) => {
  const db = getDB();
  const rep = db.reports.find(r => r.id === req.params.id);
  if (!rep) return res.status(404).json({ error: 'Ticket not found.' });

  rep.status = 'resolved';
  saveDB(db);
  res.json({ success: true, message: 'Abuse report marked as resolved.' });
});

// View pending withdrawals
app.get('/api/admin/withdrawals', (req, res) => {
  const db = getDB();
  res.json(db.withdrawals);
});

app.post('/api/admin/withdrawals/:id/status', (req, res) => {
  const { status } = req.body; // approved / rejected
  const db = getDB();
  const request = db.withdrawals.find(w => w.id === req.params.id);
  if (!request) return res.status(404).json({ error: 'Withdrawal request not found.' });

  request.status = status;

  // If rejected, refund developer account balance
  if (status === 'rejected') {
    const dev = db.users.find(u => u.id === request.developerId);
    if (dev) {
      dev.walletBalance += request.amount;
    }
  }

  // Update original pending transaction logs
  const tx = db.transactions.find(t => t.userId === request.developerId && t.type === 'withdrawal' && t.amount === request.amount && t.status === 'pending');
  if (tx) {
    tx.status = status === 'approved' ? 'completed' : 'rejected';
  }

  saveDB(db);
  res.json({ success: true, message: `Withdrawal successfully ${status}.` });
});

// View receipts top up manual approvals
app.get('/api/admin/receipts', (req, res) => {
  const db = getDB();
  const list = db.transactions.filter(t => t.type === 'topup' && t.status === 'pending' && t.receiptUrl);
  res.json(list);
});

app.post('/api/admin/receipts/:id/status', (req, res) => {
  const { status } = req.body; // approved / rejected
  const db = getDB();
  const tx = db.transactions.find(t => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Receipt transaction not found.' });

  tx.status = status === 'approved' ? 'completed' : 'rejected';
  
  if (status === 'approved') {
    const user = db.users.find(u => u.id === tx.userId);
    if (user) {
      user.walletBalance = (user.walletBalance || 0) + tx.amount;
    }
  }

  saveDB(db);
  res.json({ success: true, message: `Deposit receipt has been ${status}.` });
});

// Admin: User Administration list
app.get('/api/admin/users', (req, res) => {
  const db = getDB();
  res.json(db.users);
});

// Ban or suspend user
app.post('/api/admin/users/:id/ban', (req, res) => {
  const { ban, reason } = req.body;
  const db = getDB();
  const user = db.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User profile not found.' });

  user.isBanned = !!ban;
  if (ban) {
    user.banReason = reason || 'No specific reasoning stated.';
  } else {
    delete user.banReason;
  }

  saveDB(db);
  res.json({ success: true, user, message: ban ? 'User has been banned.' : 'User has been unbanned.' });
});

// Promote users roles
app.post('/api/admin/users/:id/role', (req, res) => {
  const { role } = req.body;
  const db = getDB();
  const user = db.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User profile not found.' });

  user.role = role;
  saveDB(db);
  res.json({ success: true, user, message: `User role has been updated to ${role}.` });
});

// Export all transactions CSV format
app.get('/api/admin/export-transactions', (req, res) => {
  const db = getDB();
  const txs = db.transactions;
  
  let csv = 'Transaction ID,User Name,Type,Amount (USD),Currency,Status,Date,Method,Description\n';
  txs.forEach(t => {
    csv += `"${t.id}","${t.userName}","${t.type}",${t.amount},"${t.currency}","${t.status}","${t.date}","${t.paymentMethod || ''}","${t.description.replace(/"/g, '""')}"\n`;
  });

  res.header('Content-Type', 'text/csv');
  res.attachment('apphub-financials.csv');
  res.send(csv);
});


// ==========================================
// CRUD ON SLIDES (SECTION 8.3)
// ==========================================

app.get('/api/slides', (req, res) => {
  const db = getDB();
  res.json(db.slides.sort((a, b) => a.order - b.order));
});

app.post('/api/admin/slides', (req, res) => {
  const { image, title, subtitle, buttonText, buttonLink, active, startDate, endDate } = req.body;
  const db = getDB();
  
  const newSlide: SliderSlide = {
    id: generateId('slide'),
    image: image || 'https://images.unsplash.com/photo-1626379953822-baec19c3bbcd?w=800&auto=format&fit=crop&q=80',
    title: title || 'Untitled Slide',
    subtitle: subtitle || '',
    buttonText: buttonText || 'Details',
    buttonLink: buttonLink || '/market',
    active: active !== undefined ? !!active : true,
    order: db.slides.length,
    startDate,
    endDate
  };

  db.slides.push(newSlide);
  saveDB(db);
  res.json({ success: true, slide: newSlide });
});

app.post('/api/admin/slides/:id', (req, res) => {
  const { image, title, subtitle, buttonText, buttonLink, active, order, startDate, endDate } = req.body;
  const db = getDB();
  const slide = db.slides.find(s => s.id === req.params.id);
  if (!slide) return res.status(404).json({ error: 'Slide not found.' });

  if (image) slide.image = image;
  if (title !== undefined) slide.title = title;
  if (subtitle !== undefined) slide.subtitle = subtitle;
  if (buttonText !== undefined) slide.buttonText = buttonText;
  if (buttonLink !== undefined) slide.buttonLink = buttonLink;
  if (active !== undefined) slide.active = !!active;
  if (order !== undefined) slide.order = parseInt(order);
  if (startDate !== undefined) slide.startDate = startDate;
  if (endDate !== undefined) slide.endDate = endDate;

  saveDB(db);
  res.json({ success: true, slide });
});

app.delete('/api/admin/slides/:id', (req, res) => {
  const db = getDB();
  const index = db.slides.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Slide not found.' });

  db.slides.splice(index, 1);
  saveDB(db);
  res.json({ success: true, message: 'Slide deleted successfully.' });
});


// ==========================================
// SITE SETTINGS, DICTIONARY, & LOCALIZATION
// ==========================================

app.get('/api/settings', (req, res) => {
  const db = getDB();
  res.json({ settings: db.settings, dictionary: db.dictionary });
});

app.post('/api/admin/settings', (req, res) => {
  const { siteName, maintenanceMode, contactEmail, socialLinks, smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom } = req.body;
  const db = getDB();

  if (siteName) db.settings.siteName = siteName;
  if (maintenanceMode !== undefined) db.settings.maintenanceMode = !!maintenanceMode;
  if (contactEmail) db.settings.contactEmail = contactEmail;
  if (socialLinks) db.settings.socialLinks = socialLinks;
  
  if (smtpHost !== undefined) db.settings.smtpHost = smtpHost;
  if (smtpPort !== undefined) db.settings.smtpPort = smtpPort;
  if (smtpUser !== undefined) db.settings.smtpUser = smtpUser;
  if (smtpPass !== undefined) db.settings.smtpPass = smtpPass;
  if (smtpFrom !== undefined) db.settings.smtpFrom = smtpFrom;

  saveDB(db);
  res.json({ success: true, settings: db.settings });
});

app.post('/api/admin/settings/rates', (req, res) => {
  const { TJS, RUB } = req.body;
  const db = getDB();

  if (TJS) db.settings.exchangeRates.TJS = parseFloat(TJS) || db.settings.exchangeRates.TJS;
  if (RUB) db.settings.exchangeRates.RUB = parseFloat(RUB) || db.settings.exchangeRates.RUB;

  saveDB(db);
  res.json({ success: true, settings: db.settings });
});

app.post('/api/admin/settings/dict', (req, res) => {
  const { lang, key, value } = req.body;
  const db = getDB();

  if (!lang || !key) return res.status(400).json({ error: 'Language and key are required.' });

  if (!db.dictionary[lang]) {
    db.dictionary[lang] = {};
  }
  db.dictionary[lang][key] = value;

  saveDB(db);
  res.json({ success: true, dictionary: db.dictionary });
});


// ==========================================
// DEVELOPER ANALYTICS ENDPOINTS
// ==========================================

app.get('/api/developer/analytics/:devId', (req, res) => {
  const db = getDB();
  const devProducts = db.products.filter(p => p.developerId === req.params.devId);

  let totalEarnings = 0;
  let totalViews = 0;
  let totalDownloads = 0;

  devProducts.forEach(p => {
    totalViews += p.views || 0;
    totalDownloads += p.downloads || 0;
    totalEarnings += p.revenue || 0;
  });

  // Calculate 85% developer share of raw revenue
  const devNet = totalEarnings * 0.85;

  // Standard rating trend stats
  const ratingSum = devProducts.reduce((sum, p) => sum + p.rating, 0);
  const avgRating = devProducts.length ? parseFloat((ratingSum / devProducts.length).toFixed(1)) : 5.0;

  res.json({
    productCount: devProducts.length,
    totalViews,
    totalDownloads,
    rawRevenue: totalEarnings,
    netEarnings: devNet,
    avgRating
  });
});


// ==========================================
// VITE INTEGRATION AND ROOT BINDING
// ==========================================

async function initializeApp() {
  // Vite integration for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AppHub Server] Booted beautifully. Listening relative on port ${PORT}`);
  });
}

initializeApp().catch(err => {
  console.error("Express failed to start: ", err);
});
