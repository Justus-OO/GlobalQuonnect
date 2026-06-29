import React, { useEffect, useState } from 'react';
import { X, Lock, Loader2, ShieldCheck, CreditCard, Smartphone } from 'lucide-react';

export interface BillingPlan {
  name: string;
  price: string;
  priceUSD: number;
  limit?: string;
  features?: string[];
}

interface PaystackPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  plan: BillingPlan;
  onSuccess?: (reference: string) => void;
  onError?: (error: string) => void;
  isProcessing?: boolean;
}

export default function PaystackPaymentModal({
  isOpen,
  onClose,
  email,
  plan,
  onSuccess,
  onError,
  isProcessing = false
}: PaystackPaymentModalProps) {
  const [paystackLoaded, setPaystackLoaded] = useState(false);
  const [localProcessing, setLocalProcessing] = useState(false);

  // Dynamic Conversion
  const USD_TO_KES_RATE = 135; 
  const amountInKES = plan.priceUSD * USD_TO_KES_RATE;

  useEffect(() => {
    if (!isOpen) return;

    if (document.querySelector('script[src="https://js.paystack.co/v1/inline.js"]')) {
      setPaystackLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => setPaystackLoaded(true);
    script.onerror = () => {
      onError?.('Failed to load gateway. Check your connection.');
      setPaystackLoaded(false);
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [isOpen, onError]);

  const handlePaymentClick = async () => {
    if (!paystackLoaded || localProcessing || isProcessing) return;

    setLocalProcessing(true);

    try {
      const safeEmail = email && email.includes('@') ? email : 'billing@company.com';
      const amountInKobo = Math.round(amountInKES * 100); 

      if (amountInKobo <= 0 || isNaN(amountInKobo)) {
        onError?.("Invalid amount calculated.");
        setLocalProcessing(false);
        return;
      }

      const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_your_key';

      const handler = (window as any).PaystackPop.setup({
        key: publicKey,
        email: safeEmail,
        amount: amountInKobo,
        currency: 'KES', 
        onClose: () => setLocalProcessing(false),
        callback: (response: any) => {
          if (response.reference) {
            onSuccess?.(response.reference);
            setLocalProcessing(false);
          } else {
            onError?.('Payment failed or cancelled.');
            setLocalProcessing(false);
          }
        }
      });

      handler.openIframe();
    } catch (error: any) {
      console.error("Paystack Error:", error);
      onError?.(error.message || 'Payment processing failed');
      setLocalProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      {/* PRO UX: Tighter max-width (360px), rounded-2xl instead of 3xl, 
        and no massive shadows to keep it looking native.
      */}
      <div className="w-full max-w-[360px] bg-white dark:bg-slate-900 rounded-2xl shadow-xl border theme-border flex flex-col animate-in zoom-in-95 duration-200 overflow-hidden">
        
        {/* Sleek Header */}
        <div className="px-5 py-4 border-b theme-border flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/20">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center text-white text-[10px] font-black">P</div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Secure Checkout</h3>
          </div>
          <button 
            onClick={onClose}
            disabled={isProcessing || localProcessing}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Invoice Box */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border theme-border">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-bold text-slate-500">{plan.name}</span>
              <span className="text-xs font-bold text-slate-400 font-mono">${plan.priceUSD.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] font-bold text-slate-400">{email}</span>
            </div>
            
            <div className="pt-3 border-t theme-border flex justify-between items-end">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Due</div>
                <div className="text-[10px] text-slate-400 font-medium mt-0.5">Rate: $1 = KSh {USD_TO_KES_RATE}</div>
              </div>
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
                <span className="text-xs mr-1 text-indigo-400 dark:text-indigo-500">KSh</span>
                {amountInKES.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Trust Signals & Accepted Methods */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-md">
              <ShieldCheck className="w-3 h-3" /> Encrypted
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <CreditCard className="w-4 h-4" />
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="p-5 pt-0">
          <button 
            onClick={handlePaymentClick}
            disabled={!paystackLoaded || isProcessing || localProcessing}
            className={`w-full py-3.5 text-white rounded-xl font-black text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 ${
              !paystackLoaded ? 'bg-slate-400 cursor-wait' :
              isProcessing || localProcessing ? 'bg-indigo-500 opacity-75 cursor-wait' :
              'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
            }`}
          >
            {isProcessing || localProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </>
            ) : !paystackLoaded ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                Pay KSh {amountInKES.toLocaleString()}
              </>
            )}
          </button>
          <p className="text-center text-[9px] font-bold text-slate-400 mt-3 flex items-center justify-center gap-1">
            Powered securely by <span className="text-slate-600 dark:text-slate-300 font-black">Paystack</span>
          </p>
        </div>
      </div>
    </div>
  );
}