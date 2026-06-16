export type UserRole = 'guest' | 'user' | 'developer' | 'admin' | 'superadmin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  walletBalance: number; // in Base Currency (USD or TJS)
  isBanned: boolean;
  banReason?: string;
  avatar?: string;
  referralCode: string;
  referredBy?: string;
  isVerifiedDeveloper?: boolean;
  notificationPreferences?: {
    email: boolean;
    push: boolean;
  };
}

export type ProductCategory = 'apps' | 'bots' | 'web';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;
  price: number; // base price in USD (or base currency)
  isFree: boolean;
  screenshots: string[]; // base64 or urls
  fileUrl?: string; // base64 or mock download links
  externalUrl?: string; // e.g. for bots: link to TG; for web programs: live URL
  fileSize?: string;
  compatibility?: string;
  developerId: string;
  developerName: string;
  rating: number;
  ratingCount: number;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  views: number;
  downloads: number;
  revenue: number;
  version: string;
  changelog: string;
  tags: string[];
  isSponsored?: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  date: string;
  reply?: {
    text: string;
    date: string;
  };
}

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  type: 'topup' | 'purchase' | 'earnings' | 'withdrawal';
  amount: number; // in base currency (USD)
  currency: string; // the currency at transaction time (USD, TJS, RUB)
  localAmount: number; // the amount in the local currency
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  date: string;
  paymentMethod?: string; // manual, card, Alif, DC, etc.
  receiptUrl?: string; // in case of manual receipt upload
  description: string;
}

export interface SliderSlide {
  id: string;
  image: string; // base64 or URL
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  active: boolean;
  order: number;
  startDate?: string;
  endDate?: string;
}

export interface SiteSettings {
  maintenanceMode: boolean;
  siteName: string;
  contactEmail: string;
  socialLinks: {
    telegram?: string;
    instagram?: string;
    youtube?: string;
  };
  supportedLanguages: string[]; // ['tg', 'ru', 'en']
  supportedCurrencies: string[]; // ['TJS', 'RUB', 'USD']
  exchangeRates: {
    USD: number; // 1
    TJS: number; // relative to USD, e.g. 10.9
    RUB: number; // relative to USD, e.g. 90
  };
  categories: { id: string; nameEn: string; nameRu: string; nameTg: string }[];
  smtpHost?: string;
  smtpPort?: string;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
}

export interface AbuseReport {
  id: string;
  productId: string;
  productName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  date: string;
  status: 'pending' | 'resolved';
}

export interface WithdrawalRequest {
  id: string;
  developerId: string;
  developerName: string;
  developerEmail: string;
  amount: number; // base currency (USD)
  status: 'pending' | 'approved' | 'rejected';
  paymentDetails: string; // bank details or wallet
  date: string;
}

// Translations type
export type DictionaryLanguage = 'tg' | 'ru' | 'en';
export type Dictionary = Record<string, Record<string, string>>;
