import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, FileText, RefreshCw, Smartphone, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Product, SwapRequest } from '../types';
import { swapService } from '../services/swapService';
import { formatNaira, formatDate } from '../utils/formatters';

interface SwapRequestsViewProps {
  products: Product[];
  initialProductId?: string;
  onNavigate: (view: string, params?: any) => void;
}

const inputClass = 'w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500';
const labelClass = 'block text-xs font-semibold text-slate-300 mb-1.5';

export const SwapRequestsView: React.FC<SwapRequestsViewProps> = ({ products, initialProductId, onNavigate }) => {
  const { firebaseUser, profile, openAuthModal } = useAuth();
  const [targetProductId, setTargetProductId] = useState(initialProductId || products[0]?.id || '');
  const [customerName, setCustomerName] = useState(profile?.fullName || firebaseUser?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [currentPhoneBrand, setCurrentPhoneBrand] = useState('Apple');
  const [currentPhoneModel, setCurrentPhoneModel] = useState('');
  const [currentPhoneStorage, setCurrentPhoneStorage] = useState('');
  const [currentPhoneRam, setCurrentPhoneRam] = useState('');
  const [currentPhoneCondition, setCurrentPhoneCondition] = useState<'brand-new' | 'used'>('used');
  const [batteryHealth, setBatteryHealth] = useState('');
  const [hasCracks, setHasCracks] = useState(false);
  const [hasScreenIssues, setHasScreenIssues] = useState(false);
  const [hasOtherFaults, setHasOtherFaults] = useState(false);
  const [faultDetails, setFaultDetails] = useState('');
  const [accessoriesIncluded, setAccessoriesIncluded] = useState('');
  const [wantsCredably, setWantsCredably] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState('');
  const [requests, setRequests] = useState<SwapRequest[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [startingFinance, setStartingFinance] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedProduct = useMemo(() => products.find(p => p.id === targetProductId), [products, targetProductId]);

  const refreshRequests = async () => {
    if (firebaseUser) setRequests(await swapService.getUserRequests(firebaseUser.uid));
  };

  useEffect(() => {
    if (firebaseUser) refreshRequests();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (profile?.fullName) setCustomerName(profile.fullName);
    if (profile?.phone) setCustomerPhone(profile.phone);
  }, [profile?.fullName, profile?.phone]);

  const handleProof = (file?: File) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setError('Upload a JPG, PNG, WEBP or PDF receipt/ID document.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setError('The proof document must be 7MB or smaller.');
      return;
    }
    setError('');
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = () => setProofPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const uploadProof = async (): Promise<string> => {
    if (!proofFile || !proofPreview) throw new Error('Upload a purchase receipt or a valid ID card as proof of ownership.');
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: proofPreview,
        mimeType: proofFile.type,
        folder: 'neotech-swap-proof',
        resourceType: proofFile.type === 'application/pdf' ? 'raw' : 'image',
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url) throw new Error(result.error || 'Could not upload your proof document. Please try again.');
    return result.url;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!firebaseUser) {
      openAuthModal('login');
      return;
    }
    if (!selectedProduct) {
      setError('Please select the new phone you want to swap towards.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !currentPhoneModel.trim() ||
        !currentPhoneStorage.trim() || !currentPhoneRam.trim()) {
      setError('Please complete your contact details and your phone model, storage and RAM.');
      return;
    }
    if (!proofFile) {
      setError('Upload either your original purchase receipt or a valid ID card to prove ownership.');
      return;
    }

    setSubmitting(true);
    try {
      const ownershipProofUrl = await uploadProof();
      const request = await swapService.createRequest({
        userId: firebaseUser.uid,
        customerName: customerName.trim(),
        customerEmail: firebaseUser.email || '',
        customerPhone: customerPhone.trim(),
        targetProductId: selectedProduct.id,
        targetProductName: selectedProduct.name,
        targetProductPrice: selectedProduct.price,
        currentPhoneBrand,
        currentPhoneModel: currentPhoneModel.trim(),
        currentPhoneStorage: currentPhoneStorage.trim(),
        currentPhoneRam: currentPhoneRam.trim(),
        currentPhoneCondition,
        batteryHealth: batteryHealth.trim(),
        hasCracks,
        hasScreenIssues,
        hasOtherFaults,
        faultDetails: faultDetails.trim(),
        accessoriesIncluded: accessoriesIncluded.trim(),
        ownershipProofUrl,
        ownershipProofName: proofFile.name,
        wantsCredably,
      });
      setSuccess('Your swap request has been submitted. Our team will review your device and notify you here.');
      setProofFile(null);
      setProofPreview('');
      setCurrentPhoneModel('');
      setCurrentPhoneStorage('');
      setCurrentPhoneRam('');
      setBatteryHealth('');
      setFaultDetails('');
      setAccessoriesIncluded('');
      await refreshRequests();
      if (request.id) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not submit your swap request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const startCredably = async (request: SwapRequest) => {
    if (!firebaseUser) {
      openAuthModal('login');
      return;
    }
    if (!request.balanceDue || request.balanceDue <= 0) {
      setError('There is no remaining balance to finance for this swap.');
      return;
    }
    setStartingFinance(request.id);
    setError('');
    try {
      const token = await firebaseUser.getIdToken();
      const response = await fetch('/api/credably/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          applicationNumber: 'NTG_SWAP_' + request.id,
          customerName: request.customerName,
          customerEmail: request.customerEmail,
          customerPhone: request.customerPhone,
          productId: 'swap-balance-' + request.id,
          productName: 'Swap balance for ' + request.targetProductName,
          productPrice: request.balanceDue,
          quantity: 1,
          returnUrl: window.location.origin,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success || !result.checkoutUrl) throw new Error(result.error || 'Credably could not start financing for this swap.');
      window.location.assign(result.checkoutUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Credably financing.');
    } finally {
      setStartingFinance('');
    }
  };

  const statusColor = (status: SwapRequest['status']) => {
    if (status === 'approved' || status === 'contacted') return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
    if (status === 'rejected') return 'text-rose-300 bg-rose-500/10 border-rose-500/30';
    if (status === 'reviewing') return 'text-blue-300 bg-blue-500/10 border-blue-500/30';
    return 'text-amber-300 bg-amber-500/10 border-amber-500/30';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <button onClick={() => onNavigate('home')} className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to store
      </button>

      <div className="space-y-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          <Smartphone className="w-3.5 h-3.5" /> Neo Tech Phone Swap
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white">Swap your old phone for a new one</h1>
        <p className="max-w-2xl text-sm sm:text-base text-slate-400">Tell us about your current device and upload proof of ownership. Our team will inspect your details, assess its trade-in value and contact you with the next steps.</p>
      </div>

      {!firebaseUser && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          Sign in to submit a swap request and track its progress.
          <button onClick={() => openAuthModal('login')} className="rounded-xl bg-red-600 px-4 py-2 font-bold text-white">Sign in</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-800 bg-slate-900 p-4 sm:p-7 space-y-6">
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-white">1. Choose the phone you want</h2>
          <label className={labelClass}>New phone</label>
          <select value={targetProductId} onChange={e => setTargetProductId(e.target.value)} className={inputClass} required>
            <option value="">Select a phone from our store</option>
            {products.filter(p => p.isAvailable && !p.isHidden).map(p => <option key={p.id} value={p.id}>{p.name} — ₦{p.price.toLocaleString('en-NG')}</option>)}
          </select>
          {selectedProduct && <div className="flex items-center gap-3 rounded-2xl bg-slate-950 p-3 border border-slate-800">
            <img src={selectedProduct.images?.[0]} alt={selectedProduct.name} className="h-16 w-16 rounded-xl bg-slate-900 object-contain p-1" />
            <div className="min-w-0"><p className="font-bold text-white">{selectedProduct.name}</p><p className="text-sm text-slate-400">Store price: ₦{selectedProduct.price.toLocaleString('en-NG')}</p></div>
          </div>}
        </div>

        <div className="border-t border-slate-800 pt-5 space-y-4">
          <h2 className="text-lg font-bold text-white">2. Your contact details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelClass}>Full name</label><input value={customerName} onChange={e => setCustomerName(e.target.value)} className={inputClass} placeholder="Your full name" required /></div>
            <div><label className={labelClass}>Email address</label><input value={firebaseUser?.email || ''} readOnly className={inputClass + ' opacity-70'} /></div>
            <div><label className={labelClass}>Phone / WhatsApp number</label><input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className={inputClass} placeholder="080..." inputMode="tel" required /></div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-5 space-y-4">
          <h2 className="text-lg font-bold text-white">3. Tell us about your current phone</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelClass}>Brand</label><select value={currentPhoneBrand} onChange={e => setCurrentPhoneBrand(e.target.value)} className={inputClass}><option>Apple</option><option>Samsung</option><option>Google</option><option>Tecno</option><option>Infinix</option><option>Itel</option><option>Xiaomi</option><option>OnePlus</option><option>Other</option></select></div>
            <div><label className={labelClass}>Phone model</label><input value={currentPhoneModel} onChange={e => setCurrentPhoneModel(e.target.value)} className={inputClass} placeholder="e.g. iPhone 13 Pro Max" required /></div>
            <div><label className={labelClass}>Storage</label><input value={currentPhoneStorage} onChange={e => setCurrentPhoneStorage(e.target.value)} className={inputClass} placeholder="e.g. 256GB" required /></div>
            <div><label className={labelClass}>RAM</label><input value={currentPhoneRam} onChange={e => setCurrentPhoneRam(e.target.value)} className={inputClass} placeholder="e.g. 6GB / 8GB" required /></div>
            <div><label className={labelClass}>Phone condition</label><select value={currentPhoneCondition} onChange={e => setCurrentPhoneCondition(e.target.value as 'brand-new' | 'used')} className={inputClass}><option value="used">Used</option><option value="brand-new">Brand new</option></select></div>
            <div><label className={labelClass}>Battery health (if known)</label><input value={batteryHealth} onChange={e => setBatteryHealth(e.target.value)} className={inputClass} placeholder="e.g. 87% or Not sure" /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"><input type="checkbox" checked={hasCracks} onChange={e => setHasCracks(e.target.checked)} /> Cracked body / back</label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"><input type="checkbox" checked={hasScreenIssues} onChange={e => setHasScreenIssues(e.target.checked)} /> Screen / display issue</label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200"><input type="checkbox" checked={hasOtherFaults} onChange={e => setHasOtherFaults(e.target.checked)} /> Other faults / errors</label>
          </div>
          {(hasCracks || hasScreenIssues || hasOtherFaults) && <div><label className={labelClass}>Describe the damage or errors</label><textarea value={faultDetails} onChange={e => setFaultDetails(e.target.value)} rows={3} className={inputClass} placeholder="Tell us what is damaged or not working..." /></div>}
          <div><label className={labelClass}>Accessories included (optional)</label><input value={accessoriesIncluded} onChange={e => setAccessoriesIncluded(e.target.value)} className={inputClass} placeholder="Charger, box, cable, etc." /></div>
        </div>

        <div className="border-t border-slate-800 pt-5 space-y-3">
          <h2 className="text-lg font-bold text-white">4. Proof of ownership</h2>
          <p className="text-sm text-slate-400">Upload either your original purchase receipt or a valid ID card. Accepted formats: JPG, PNG, WEBP or PDF (max 7MB).</p>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-600 bg-slate-950 p-5 text-center hover:border-red-500">
            <Upload className="h-6 w-6 text-red-400" />
            <span className="text-sm font-semibold text-white">{proofFile ? proofFile.name : 'Choose receipt or ID document'}</span>
            <span className="text-xs text-slate-500">Tap to upload from your phone</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={e => handleProof(e.target.files?.[0])} />
          </label>
          {proofPreview && <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-emerald-300 flex items-center gap-2"><FileText className="h-4 w-4" /> Proof selected and ready to upload</div>}
        </div>

        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-2">
          <label className="flex items-start gap-3 text-sm text-slate-200"><input type="checkbox" checked={wantsCredably} onChange={e => setWantsCredably(e.target.checked)} className="mt-1" /><span><strong>I'd like to use Credably Buy Now Pay Later</strong><span className="block text-xs text-slate-400 mt-1">If your swap is approved and there is a balance left to pay, you can apply to finance that balance through Credably.</span></span></label>
        </div>

        {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>}
        {success && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{success}</div>}
        <button type="submit" disabled={submitting || !firebaseUser} className="w-full rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 py-4 font-bold text-white flex items-center justify-center gap-2">
          {submitting ? 'Submitting your swap...' : 'Submit Swap Request'} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="text-center text-[11px] text-slate-500">Your device value is not final until our team reviews the details and physically inspects the phone.</p>
      </form>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="text-xl font-black text-white">Your swap requests</h2><p className="text-xs text-slate-400">Status updates and next steps from our team</p></div>
          <button onClick={refreshRequests} disabled={!firebaseUser} className="rounded-xl border border-slate-700 p-2.5 text-slate-300 hover:text-white" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
        </div>
        {!firebaseUser ? <p className="rounded-xl bg-slate-900 p-4 text-sm text-slate-400">Sign in to see your submitted swap requests.</p> :
          requests.length === 0 ? <p className="rounded-xl bg-slate-900 p-4 text-sm text-slate-400">You have not submitted a swap request yet.</p> :
          requests.map(request => <article key={request.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold text-white">{request.currentPhoneBrand} {request.currentPhoneModel} → {request.targetProductName}</p><p className="text-[11px] text-slate-500">{formatDate(request.createdAt)}</p></div><span className={`rounded-full border px-3 py-1 text-[11px] font-bold capitalize ${statusColor(request.status)}`}>{request.status}</span></div>
            {request.customerMessage && <div className="rounded-xl bg-slate-950 p-3 text-sm text-slate-200"><strong className="block text-xs text-emerald-300 mb-1">Update from Neo Tech</strong>{request.customerMessage}</div>}
            {request.status === 'approved' || request.status === 'contacted' ? <div className="grid grid-cols-2 gap-3 text-sm"><div><span className="block text-xs text-slate-500">Assessed trade-in value</span><strong className="text-emerald-300">₦{Number(request.assessedTradeInValue || 0).toLocaleString('en-NG')}</strong></div><div><span className="block text-xs text-slate-500">Balance for new phone</span><strong className="text-white">₦{Number(request.balanceDue || 0).toLocaleString('en-NG')}</strong></div></div> : null}
            {request.wantsCredably && (request.status === 'approved' || request.status === 'contacted') && Number(request.balanceDue) > 0 && <button onClick={() => startCredably(request)} disabled={startingFinance === request.id} className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-3 text-sm font-bold text-white">{startingFinance === request.id ? 'Connecting to Credably...' : 'Finance remaining balance with Credably'}</button>}
            <div className="flex items-center gap-2 text-[11px] text-slate-500"><Clock className="h-3.5 w-3.5" /> {request.reviewedAt ? `Last updated ${formatDate(request.reviewedAt)}` : 'Awaiting team review'}</div>
          </article>)
        }
      </section>
    </div>
  );
};
