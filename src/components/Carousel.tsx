import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { SliderSlide } from '../types';

interface CarouselProps {
  slides: SliderSlide[];
}

export default function Carousel({ slides }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const activeSlides = slides.filter(s => s.active);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeSlides.length]);

  if (!activeSlides.length) return null;

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % activeSlides.length);
  };

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const current = activeSlides[index];

  return (
    <div id="hero-slider" className="relative w-full h-[320px] md:h-[460px] rounded-3xl overflow-hidden glass-card shadow-2xl group">
      {/* Background Graphic Slide */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          className="absolute inset-0 w-full h-full"
        >
          {/* Cover Dimmer Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/30 z-10" />
          <img
            src={current.image}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover brightness-[0.7]"
          />
        </motion.div>
      </AnimatePresence>

      {/* Slide Visual Contents */}
      <div className="absolute inset-0 z-20 flex flex-col justify-end p-6 md:p-12 lg:p-16 max-w-2xl text-left pointer-events-none">
        <motion.span 
          key={`badge-${current.id}`}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="px-2.5 py-1 text-xs font-bold tracking-widest text-[#d946ef] bg-fuchsia-500/10 border border-fuchsia-500/30 rounded-full w-fit uppercase font-display mb-3"
        >
          AppHub Choice
        </motion.span>

        <motion.h1
          key={`title-${current.id}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="text-2xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white font-display leading-[1.1]"
        >
          {current.title}
        </motion.h1>

        <motion.p
          key={`sub-${current.id}`}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-xs md:text-base text-gray-300 mt-2 font-sans line-clamp-2 md:line-clamp-none"
        >
          {current.subtitle}
        </motion.p>

        <motion.div
          key={`btn-${current.id}`}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 pointer-events-auto"
        >
          <a
            href={current.buttonLink}
            onClick={(e) => {
              // Smooth page change triggers using native element routing
              if (current.buttonLink.startsWith('/')) {
                e.preventDefault();
                window.location.hash = current.buttonLink;
              }
            }}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl text-xs md:text-sm font-semibold tracking-wide transition-all duration-300 shadow-md shadow-purple-500/10 hover:shadow-purple-500/20 active:scale-95 cursor-pointer font-display"
          >
            {current.buttonText}
            <ChevronRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>

      {/* Nav Arrow Buttons (Desktop Only) */}
      {activeSlides.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full glass-card border-white/5 text-white bg-black/40 hover:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-auto cursor-pointer"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full glass-card border-white/5 text-white bg-black/40 hover:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-auto cursor-pointer"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Segment Carousel Indicators */}
      {activeSlides.length > 1 && (
        <div className="absolute bottom-4 right-6 md:right-12 z-30 flex gap-1.5">
          {activeSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === index ? 'w-6 bg-fuchsia-500' : 'w-1.5 bg-white/20 hover:bg-white/45'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
