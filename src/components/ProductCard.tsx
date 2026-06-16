import React from 'react';
import { motion } from 'motion/react';
import { Star, Smartphone, Bot, Code, Laptop, Heart } from 'lucide-react';
import { Product } from '../types';
import { useLocalization } from './LocalizationContext';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  onClick: (id: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
}

export default function ProductCard({ product, onClick, isFavorite = false, onToggleFavorite }: ProductCardProps) {
  const { formatPrice, t } = useLocalization();

  const getCategoryIcon = () => {
    switch (product.category) {
      case 'apps':
        return <Smartphone className="w-4 h-4 text-purple-400" />;
      case 'bots':
        return <Bot className="w-4 h-4 text-cyan-400" />;
      case 'web':
        return <Code className="w-4 h-4 text-emerald-400" />;
      default:
        return <Laptop className="w-4 h-4" />;
    }
  };

  const getCategoryName = () => {
    switch (product.category) {
      case 'apps':
        return t('category_apps_label') || 'App';
      case 'bots':
        return t('category_bots_label') || 'Bot';
      case 'web':
        return t('category_web_label') || 'Script';
      default:
        return 'Item';
    }
  };

  const roundedRating = Math.round(product.rating || 5);

  return (
    <motion.div
      onClick={() => onClick(product.id)}
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-20px' }}
      whileHover={{ y: -5, scale: 1.01, boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="relative flex flex-col h-full rounded-2xl glass-card overflow-hidden group cursor-pointer border border-white/5 hover:border-fuchsia-500/30 transition-all duration-300"
    >
      {/* Product Image/Hero representation */}
      <div className="relative w-full aspect-video overflow-hidden bg-[#0a0a0c]">
        {/* Category Indicator Badge */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white bg-black/60 backdrop-blur-md rounded-full border border-white/5">
          {getCategoryIcon()}
          <span>{getCategoryName()}</span>
        </div>

        {/* Sponsored/Featured badge if sponsored */}
        {product.isSponsored && (
          <div className="absolute top-3 right-3 z-10 px-2 py-0.5 text-[10px] uppercase tracking-wider font-extrabold text-black bg-gradient-to-r from-amber-400 to-amber-300 rounded-md shadow-lg shadow-amber-500/20 font-display">
            SPONSORED
          </div>
        )}

        {/* Favorite heart selector */}
        {onToggleFavorite && (
          <button
            onClick={(e) => onToggleFavorite(product.id, e)}
            className="absolute bottom-3 right-3 z-10 p-2 rounded-full glass-card border-white/5 text-white/70 hover:text-rose-500 hover:bg-black/40 transition-colors pointer-events-auto cursor-pointer"
            aria-label="Add to Wishlist"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        )}

        <img
          src={product.screenshots?.[0] || 'https://images.unsplash.com/photo-1626379953822-baec19c3bbcd?w=400&auto=format&fit=crop&q=80'}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Card Metadata block */}
      <div className="flex flex-col flex-1 p-5 text-left">
        <p className="text-[11px] text-gray-500 font-mono tracking-wide truncate mb-1">
          {product.developerName}
        </p>
        
        <h3 className="text-base font-semibold text-white tracking-tight leading-snug truncate group-hover:text-fuchsia-400 transition-colors font-display">
          {product.name}
        </h3>

        <p className="text-xs text-gray-400 mt-1 lines-clamp-2 line-clamp-2 h-8 leading-snug font-sans">
          {product.shortDescription}
        </p>

        {/* Star evaluation panel */}
        <div className="flex items-center gap-1 mt-4">
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 ${
                  s <= roundedRating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-mono font-medium text-gray-400">
            {product.rating || 5.0} ({product.ratingCount || 0})
          </span>
        </div>

        {/* Footer info: downloads + price */}
        <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
          <span className="text-[11px] text-gray-500 font-mono">
            {product.downloads || 0} {t('stats_downloads_lower') || 'downloads'}
          </span>

          <span className={`text-sm font-bold font-display ${product.isFree ? 'text-emerald-400' : 'text-purple-400'}`}>
            {formatPrice(product.price)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
