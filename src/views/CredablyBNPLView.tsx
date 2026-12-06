import React, { useMemo, useState } from 'react';
import { CreditCard, ArrowRight, ShoppingCart, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import { formatNaira } from '../utils/formatters';
import { useCart } from '../context/CartContext';

interface CredablyBNPLViewProps {
  products: Product[];
  initialProductId?: string;
  onNavigate: (view: string, params?: any) => void;
}

export const CredablyBNPLView: React.FC<CredablyBNPLViewProps> = ({
  products,
  initialProductId,
  onNavigate,
}) => {
  const { items, addToCart } = useCart();
  const [selectedProductId, setSelectedProductId] = useState(initialProductId || products[0]?.id || '');
  const selectedProduct = useMemo(
    () => products.find(product => product.id === selectedProductId) || products[0],
    [products, selectedProductId]
  );
  const alreadyInCart = items.some(item => item.productId === selectedProduct?.id);

  const handleContinue = () => {
    if (!selectedProduct) return;
    if (!alreadyInCart) {
      const result = addToCart(selectedProduct, 1);
      if (!result.success) return;
    }
    onNavigate('checkout');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-400">
          <CreditCard className="h-4 w-4" /> Credably Buy Now Pay Later
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Finance your device with Credably</h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Choose a device and continue to checkout. Neo Tech Gadget collects your delivery details only.
          Credably handles eligibility checks, identity verification, repayment options and the credit decision.
        </p>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-7 space-y-5">
        <label className="block text-sm font-semibold text-slate-200">Select the device you want to buy</label>
        <select
          value={selectedProductId}
          onChange={event => setSelectedProductId(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
        >
          {products.map(product => (
            <option key={product.id} value={product.id}>{product.name} — {formatNaira(product.price)}</option>
          ))}
        </select>

        {selectedProduct && (
          <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
            <img src={selectedProduct.images[0]} alt={selectedProduct.name} className="h-20 w-20 rounded-xl bg-slate-900 object-contain p-1" />
            <div className="min-w-0">
              <h2 className="font-bold text-white">{selectedProduct.name}</h2>
              <p className="mt-1 text-sm text-slate-400">Retail price: <span className="font-bold text-white">{formatNaira(selectedProduct.price)}</span></p>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-slate-300">
          <div className="mb-1 flex items-center gap-2 font-bold text-blue-300"><ShieldCheck className="h-4 w-4" /> Your application stays with Credably</div>
          No BVN, income, employment or loan-tenure form is collected by this store.
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedProduct}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 text-sm font-extrabold text-white shadow-xl shadow-blue-600/20 transition hover:bg-blue-500 disabled:opacity-50"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>{alreadyInCart ? 'Continue to Checkout' : 'Add Device & Continue to Checkout'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
