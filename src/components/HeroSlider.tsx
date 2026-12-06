import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, PiggyBank, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { formatNaira } from '../utils/formatters';

interface HeroSliderProps {
  products: Product[];
  onNavigate: (view: string, params?: any) => void;
  onOpenProduct: (product: Product) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ products, onNavigate, onOpenProduct }) => {
  // Use real, visible products and their existing catalogue photos for every slide.
  const slides = useMemo(() => {
    const available = products.filter(product =>
      !product.isHidden && product.stock > 0 && product.images?.some(Boolean)
    );
    const featured = available.filter(product => product.featured || product.isBestSeller);
    return featured.length >= 2 ? featured : available;
  }, [products]);

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex(index => (index + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) {
    return (
      <section className="relative min-h-[340px] overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-8 flex items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-3">Neo Tech Gadget</p>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Find your next smartphone</h1>
          <p className="mt-3 text-slate-300">Explore our available smartphones and gadgets.</p>
          <button onClick={() => onNavigate('products')} className="mt-6 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white">Shop devices</button>
        </div>
      </section>
    );
  }

  const current = slides[currentIndex % slides.length];
  const image = current.images.find(Boolean) || '';

  return (
    <section className="relative isolate w-full min-h-[350px] sm:min-h-[410px] overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
      {/* The blurred full-bleed layer uses a real image from the product catalogue. */}
      <img
        key={current.id + '-background'}
        src={image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-[1px] transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/5" />

      <div className="relative z-10 grid min-h-[350px] sm:min-h-[410px] grid-cols-[1.08fr_0.92fr] items-center gap-1 px-5 py-8 sm:px-10 sm:py-10">
        <div className="min-w-0 py-3">
          <span className="inline-flex rounded-full border border-red-500/40 bg-red-600/15 px-3 py-1 text-[9px] sm:text-xs font-extrabold uppercase tracking-wider text-red-300 backdrop-blur">
            Featured device
          </span>
          <h1 className="mt-4 text-2xl sm:text-4xl md:text-5xl font-black leading-tight tracking-tight text-white">
            {current.name}
          </h1>
          <p className="mt-3 text-base sm:text-xl font-extrabold text-white">{formatNaira(current.price)}</p>
          <p className="mt-2 text-[11px] sm:text-sm text-slate-300">
            {current.condition === 'brand-new' ? 'Brand new' : 'Quality-checked UK-used'} · {current.brand}
          </p>
          <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenProduct(current)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-lg shadow-red-950/40 transition hover:bg-red-500"
            >
              <ShoppingBag className="h-4 w-4" /> View device <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('save-to-buy', { productId: current.id })}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-slate-950/65 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-200 backdrop-blur transition hover:bg-emerald-950/70"
            >
              <PiggyBank className="h-4 w-4" /> Save to Buy
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(current)}
          aria-label={'View ' + current.name}
          className="relative flex h-[250px] sm:h-[330px] min-w-0 items-center justify-center"
        >
          <div className="absolute inset-4 rounded-full bg-white/10 blur-3xl" />
          <img
            key={current.id + '-product'}
            src={image}
            alt={current.name}
            className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_24px_35px_rgba(0,0,0,0.65)] transition-transform duration-700"
          />
        </button>
      </div>

      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-slate-950/55 px-3 py-2 backdrop-blur">
          {slides.slice(0, 8).map((product, index) => (
            <button
              key={product.id}
              type="button"
              onClick={() => setCurrentIndex(index)}
              aria-label={'Show ' + product.name}
              aria-current={index === currentIndex ? 'true' : undefined}
              className={'h-2 rounded-full transition-all ' + (index === currentIndex ? 'w-7 bg-red-500' : 'w-2 bg-slate-500 hover:bg-slate-300')}
            />
          ))}
        </div>
      )}
    </section>
  );
};
