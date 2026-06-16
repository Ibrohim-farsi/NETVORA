import * as fs from 'fs';
import * as path from 'path';
import { 
  User, Product, Review, Transaction, SliderSlide, SiteSettings, 
  AbuseReport, WithdrawalRequest, Dictionary 
} from './src/types';

const DB_FILE = path.join(process.cwd(), 'db.json');

export interface DBTemplate {
  users: User[];
  passwords: Record<string, string>; // userId -> password (cleartext or hash for mock server)
  verificationCodes: Record<string, { code: string; expires: string }>; // email -> code & expiry
  products: Product[];
  reviews: Review[];
  transactions: Transaction[];
  slides: SliderSlide[];
  reports: AbuseReport[];
  withdrawals: WithdrawalRequest[];
  settings: SiteSettings;
  dictionary: Record<string, Record<string, string>>;
}

// Default localization dictionary
const defaultDictionary: Dictionary = {
  tg: {
    "nav_home": "Асосӣ",
    "nav_market": "Маркет",
    "nav_developer": "Панели таҳиягар",
    "nav_admin": "Админ панел",
    "nav_wallet": "Ҳамён",
    "nav_profile": "Профил",
    "btn_login": "Воридшавӣ",
    "btn_register": "Бақайдгирӣ",
    "btn_logout": "Хуруҷ",
    "hero_title": "Маркази Барномаҳо ва Скриптҳо",
    "hero_subtitle": "Ҷойи беҳтарин барои харид ва фурӯши Барномаҳои мобилӣ, Ботҳои Телеграм ва Скриптҳои веб.",
    "section_categories": "Категорияҳо",
    "section_featured": "Маҳсулоти Машҳур ва Нав",
    "how_it_works": "Чӣ тавр кор мекунад?",
    "how_step_1_title": "Ҷустуҷӯ ва Назар",
    "how_step_1_desc": "Маҳсули дилхоҳаро дар байни садҳо барномаҳо пайдо кунед.",
    "how_step_2_title": "Харид ё Озод",
    "how_step_2_desc": "Маҳсулро ройгон ё бо пардохти осон дастрас кунед.",
    "how_step_3_title": "Боргирӣ ва Истифода",
    "how_step_3_desc": "Файл ё линки утилитаро фавран қабул хоҳед кард.",
    "become_dev": "Мехоҳед Таҳиягар шавед?",
    "become_dev_desc": "Барномаҳо, ботҳо ё скриптҳои худро ба фурӯш гузоред ва даромад гиред.",
    "btn_join_dev": "Ҳамроҳ шудан ба Таҳиягарон",
    "stats_products": "Маҳсулот",
    "stats_downloads": "Боргириҳо",
    "stats_developers": "Таҳиягарон",
    "btn_explore": "Дидан",
    "btn_buy": "Харидан",
    "btn_download": "Боргирӣ",
    "badge_free": "Ройгон",
    "filter_all": "Ҳама",
    "filter_free": "Ройгон",
    "filter_paid": "Пардохтшаванда",
    "sort_newest": "Навтаринҳо",
    "sort_downloads": "Аз ҳама серборгиришуда",
    "search_placeholder": "Ҷустуҷӯи барномаҳо, ботҳо, скриптҳо...",
    "btn_add_product": "Иловаи маҳсулот",
    "my_wallet_balance": "Баланси ҳамён",
    "topup_wallet": "Пур кардани ҳамён",
    "request_withdrawal": "Дархости хуруҷ",
    "desc_empty_products": "Ягон маҳсулот пайдо нашуд.",
    "footer_rights": "Ҳамаи ҳуқуқҳо ҳифз шудаанд.",
    "tab_my_downloads": "Хуридҳои ман",
    "tab_my_reviews": "Шарҳҳои ман",
    "tab_profile_settings": "Танзимоти профил",
    "reports_tab": "Шикоятҳо",
    "success_purchase": "Харид бо муваффақият анҷом ёфт!"
  },
  ru: {
    "nav_home": "Главная",
    "nav_market": "Маркет",
    "nav_developer": "Разработчик",
    "nav_admin": "Админ панель",
    "nav_wallet": "Кошелек",
    "nav_profile": "Профиль",
    "btn_login": "Войти",
    "btn_register": "Регистрация",
    "btn_logout": "Выйти",
    "hero_title": "Центр Приложений и Скриптов",
    "hero_subtitle": "Лучшая торговая площадка для Мобильных приложений, Телеграм Ботов и Скриптов.",
    "section_categories": "Категории продуктов",
    "section_featured": "Популярные товары",
    "how_it_works": "Как это работает?",
    "how_step_1_title": "Просмотр и Поиск",
    "how_step_1_desc": "Найдите подходящий продукт среди сотен доступных программ.",
    "how_step_2_title": "Оплата или Бесплатно",
    "how_step_2_desc": "Забирайте бесплатно или оплачивайте через удобный шлюз.",
    "how_step_3_title": "Скачивание и Запуск",
    "how_step_3_desc": "Получите мгновенный доступ к файлам или ссылкам.",
    "become_dev": "Хотите стать Разработчиком?",
    "become_dev_desc": "Размещайте свои приложения, боты или веб-скрипты, зарабатывайте с продаж.",
    "btn_join_dev": "Стать разработчиком",
    "stats_products": "Всего продуктов",
    "stats_downloads": "Скачиваний",
    "stats_developers": "Разработчиков",
    "btn_explore": "Подробнее",
    "btn_buy": "Купить",
    "btn_download": "Скачать",
    "badge_free": "Бесплатно",
    "filter_all": "Все",
    "filter_free": "Бесплатные",
    "filter_paid": "Платные",
    "sort_newest": "Сначала новые",
    "sort_downloads": "По скачиваниям",
    "search_placeholder": "Поиск приложений, ботов, скриптов...",
    "btn_add_product": "Добавить продукт",
    "my_wallet_balance": "Баланс кошелька",
    "topup_wallet": "Пополнить баланс",
    "request_withdrawal": "Вывод средств",
    "desc_empty_products": "Продукты не найдены.",
    "footer_rights": "Все права защищены.",
    "tab_my_downloads": "Мои покупки",
    "tab_my_reviews": "Мои отзывы",
    "tab_profile_settings": "Настройки профиля",
    "reports_tab": "Жалобы",
    "success_purchase": "Покупка успешно совершена!"
  },
  en: {
    "nav_home": "Home",
    "nav_market": "Market",
    "nav_developer": "Developer Hub",
    "nav_admin": "Admin Panel",
    "nav_wallet": "Wallet",
    "nav_profile": "Profile",
    "btn_login": "Login",
    "btn_register": "Register",
    "btn_logout": "Logout",
    "hero_title": "The App & Script Hub",
    "hero_subtitle": "Discover and direct-download Mobile/Desktop Apps, Telegram Bots, and Web scripts.",
    "section_categories": "Categories",
    "section_featured": "Featured & Trending",
    "how_it_works": "How It Works",
    "how_step_1_title": "Browse & Select",
    "how_step_1_desc": "Find apps, telegram bots, or scripts that fit your precise requirements.",
    "how_step_2_title": "Get or Buy",
    "how_step_2_desc": "Download free items or securely complete an in-app purchase.",
    "how_step_3_title": "Download & Run",
    "how_step_3_desc": "Get direct access to archives, installation files, or active web links.",
    "become_dev": "Want to Publishing Products?",
    "become_dev_desc": "Upload your code or bots and monetize them directly with our CIS and global gateways.",
    "btn_join_dev": "Become a Publisher",
    "stats_products": "Total Products",
    "stats_downloads": "Downloads",
    "stats_developers": "Publishers",
    "btn_explore": "View Details",
    "btn_buy": "Purchase",
    "btn_download": "Download",
    "badge_free": "Free",
    "filter_all": "All",
    "filter_free": "Free Only",
    "filter_paid": "Paid Only",
    "sort_newest": "Newest",
    "sort_downloads": "Most Downloaded",
    "search_placeholder": "Search apps, telegram bots, scripts...",
    "btn_add_product": "Submit Product",
    "my_wallet_balance": "Wallet Balance",
    "topup_wallet": "Top Up Balance",
    "request_withdrawal": "Request Withdrawal",
    "desc_empty_products": "No products matched your criteria.",
    "footer_rights": "All rights reserved.",
    "tab_my_downloads": "Purchases / Downloads",
    "tab_my_reviews": "My Reviews",
    "tab_profile_settings": "Profile Settings",
    "reports_tab": "Abuse Reports",
    "success_purchase": "Product purchased successfully!"
  }
};

const defaultSettings: SiteSettings = {
  maintenanceMode: false,
  siteName: "AppHub Market",
  contactEmail: "support@apphub.market",
  socialLinks: {
    telegram: "https://t.me/apphub_market",
    instagram: "https://instagram.com/apphub_market",
    youtube: "https://youtube.com/apphub_market"
  },
  supportedLanguages: ["tg", "ru", "en"],
  supportedCurrencies: ["TJS", "RUB", "USD"],
  exchangeRates: {
    USD: 1.0,
    TJS: 10.9,
    RUB: 92.5
  },
  categories: [
    { id: "apps", nameEn: "Mobile & Desktop Apps", nameRu: "Мобильные и ПК Приложения", nameTg: "Барномаҳои Мобилӣ ва Компютерӣ" },
    { id: "bots", nameEn: "Telegram Bots", nameRu: "Телеграм Боты", nameTg: "Ботҳои Телеграм" },
    { id: "web", nameEn: "Web Programs & scripts", nameRu: "Веб Скрипты и Сайты", nameTg: "Веб Скриптҳо ва Сомонаҳо" }
  ]
};

// Seed initial slides
const defaultSlides: SliderSlide[] = [
  {
    id: "slide_1",
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
    title: "Trending Telegram Bots",
    subtitle: "Automate your workspace, channels or games with high-performance bots.",
    buttonText: "Browse Bots",
    buttonLink: "/market?category=bots",
    active: true,
    order: 0
  },
  {
    id: "slide_2",
    image: "https://images.unsplash.com/photo-1626379953822-baec19c3bbcd?w=1200&auto=format&fit=crop&q=80",
    title: "Premium Mobile & PC Apps",
    subtitle: "Unlock professional utilities, productivity enhancers, and mobile APKs.",
    buttonText: "Explore Apps",
    buttonLink: "/market?category=apps",
    active: true,
    order: 1
  },
  {
    id: "slide_3",
    image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80",
    title: "Exclusive PHP & React Scripts",
    subtitle: "Download source code templates, static websites, and fully-backed engines.",
    buttonText: "Explore Scripts",
    buttonLink: "/market?category=web",
    active: true,
    order: 2
  }
];

// Seed initial products
const defaultProducts: Product[] = [
  {
    id: "prod_1",
    name: "FastVPN Premium Client",
    category: "apps",
    shortDescription: "Ultra-fast secure VPN proxy client with zero-logs policy.",
    description: "FastVPN Premium is a modern, high-speed, military-grade encrypted VPN software designed for Android, iOS, and PC. It offers high-performance servers in over 60 countries, ensuring low-ping routing. Supports automatic kill-switch, split-tunneling, and unlimited bandwidth. Fully safe and optimized.",
    price: 9.99,
    isFree: false,
    screenshots: [
      "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80"
    ],
    fileUrl: "https://apphub.market/files/fastvpn.zip",
    fileSize: "14.2 MB",
    compatibility: "Android 8.0+, Windows 10/11",
    developerId: "dev_dummy_1",
    developerName: "Alif Technologies",
    rating: 4.8,
    ratingCount: 15,
    status: "approved",
    views: 450,
    downloads: 120,
    revenue: 1198.8,
    version: "1.4.2",
    changelog: "Upgraded encryption core, added 5 new servers, optimized energy consumption on Android.",
    tags: ["vpn", "security", "android", "utility"],
    isSponsored: true
  },
  {
    id: "prod_2",
    name: "Crypto Trading Alert Bot",
    category: "bots",
    shortDescription: "Real-time Telegram alert bot for price spikes, RSI, and MACD indicators.",
    description: "Connect this bot to your Telegram channel or group to receive instant signals of volume jumps, localized price changes, and technical alerts (RSI overbought/oversold, MACD crossings) for BTC, ETH, and top 200 altcoins. Extremely customizable. No installation needed.",
    price: 0,
    isFree: true,
    screenshots: [
      "https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=800&auto=format&fit=crop&q=80"
    ],
    externalUrl: "https://t.me/CryptoAlertHub_bot",
    fileSize: "Cloud Hosted",
    compatibility: "Telegram Messenger",
    developerId: "dev_dummy_2",
    developerName: "Somoni Systems",
    rating: 4.5,
    ratingCount: 8,
    status: "approved",
    views: 320,
    downloads: 185,
    revenue: 0,
    version: "2.1.0",
    changelog: "Added integration with Binance Futures and Bybit Spot API.",
    tags: ["crypto", "telegram", "bot", "finance"],
    isSponsored: false
  },
  {
    id: "prod_3",
    name: "Multi-vendor E-Commerce Engine",
    category: "web",
    shortDescription: "Beautiful React & Node.js landing and fully integrated dashboard script.",
    description: "Get full source code for a complete marketplace of physical and digital products. It includes clean, custom dashboards for customers and sellers, responsive cart-checkout widgets, full admin panel with financial stats, billing, products approval, and custom payment processors (Visa, somoni gateways, crypto wallets). Built with React 18, Express, and Tailwind CSS.",
    price: 49.00,
    isFree: false,
    screenshots: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80"
    ],
    fileUrl: "https://apphub.market/files/ecommerce-source.zip",
    fileSize: "8.5 MB",
    compatibility: "Node.js 18+, MySQL/Postgres",
    developerId: "dev_dummy_1",
    developerName: "Alif Technologies",
    rating: 4.9,
    ratingCount: 5,
    status: "approved",
    views: 280,
    downloads: 12,
    revenue: 588.0,
    version: "1.0.0",
    changelog: "Initial stable release with dynamic Tailwind elements.",
    tags: ["react", "ecommerce", "script", "fullstack"],
    isSponsored: true
  }
];

function createInitialDB(): DBTemplate {
  return {
    users: [
      {
        id: "usr_superadmin",
        name: "Manager",
        email: "admin@apphub.market",
        role: "superadmin",
        isVerified: true,
        walletBalance: 1000.0,
        isBanned: false,
        referralCode: "SUPER100",
        isVerifiedDeveloper: true
      },
      {
        id: "usr_tilakmurodov",
        name: "Ibrohim Tilakmurodov",
        email: "tilakmurodovibrohim@gmail.com",
        role: "superadmin",
        isVerified: true,
        walletBalance: 250.0,
        isBanned: false,
        referralCode: "IBROHIM",
        isVerifiedDeveloper: true
      }
    ],
    passwords: {
      "usr_superadmin": "adminpassword",
      "usr_tilakmurodov": "pass123"
    },
    verificationCodes: {},
    products: defaultProducts,
    reviews: [
      {
        id: "rev_1",
        productId: "prod_1",
        userId: "usr_buyer_1",
        userName: "Safedov D.",
        userAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
        rating: 5,
        comment: "Best VPN ever. Connects within 1 second and the speed doesn't drop!",
        date: "2026-06-10"
      }
    ],
    transactions: [
      {
        id: "tx_1",
        userId: "usr_tilakmurodov",
        userName: "Ibrohim Tilakmurodov",
        type: "topup",
        amount: 250,
        currency: "USD",
        localAmount: 250,
        status: "completed",
        date: "2026-06-12 14:30",
        paymentMethod: "Visa Card",
        description: "Wallet balance top-up"
      }
    ],
    slides: defaultSlides,
    reports: [],
    withdrawals: [],
    settings: defaultSettings,
    dictionary: defaultDictionary
  };
}

export function getDB(): DBTemplate {
  if (!fs.existsSync(DB_FILE)) {
    const initialDB = createInitialDB();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), 'utf-8');
    return initialDB;
  }

  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  try {
    const db = JSON.parse(raw) as DBTemplate;
    // Safeguard missing essential top-level properties to prevent null pointers
    if (!db.users) db.users = [];
    if (!db.passwords) db.passwords = {};
    if (!db.verificationCodes) db.verificationCodes = {};
    if (!db.products) db.products = [];
    if (!db.reviews) db.reviews = [];
    if (!db.transactions) db.transactions = [];
    if (!db.slides) db.slides = [];
    if (!db.reports) db.reports = [];
    if (!db.withdrawals) db.withdrawals = [];
    if (!db.settings) db.settings = defaultSettings;
    if (!db.dictionary) db.dictionary = defaultDictionary;
    return db;
  } catch (e) {
    console.error("Corruption or syntax issue in db.json, returning recovery set:", e);
    const recovery = createInitialDB();
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(recovery, null, 2), 'utf-8');
    } catch (saveErr) {
      console.error("Failed to write recovery db.json file:", saveErr);
    }
    return recovery;
  }
}

export function saveDB(db: DBTemplate) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}
