import React, { useState } from 'react';
import { X, Lock, Loader2, CreditCard } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

// Initialize Stripe (Ensure this is outside the component to avoid re-initialization)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || 'pk_test_...');

interface StripeModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: { name: string; priceUSD: number };
  clientSecret: string;
  email?: string;
  onSuccess: (paymentIntentId: string) => void;
}

interface CheckoutFormProps {
  plan: { name: string; priceUSD: number };
  onSuccess: (paymentIntentId: string) => void;
}

// 1. The Inner Form
const CheckoutForm = ({ plan, onSuccess }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    setErrorMessage('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required', 
    });

    if (error) {
      setErrorMessage(error.message || 'Payment failed.');
      setIsProcessing(false);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess(paymentIntent.id);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 p-5 overflow-y-auto custom-scrollbar">
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border theme-border mb-6">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-slate-500">{plan.name}</span>
          </div>
          <div className="pt-3 border-t theme-border flex justify-between items-end mt-4">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Due</div>
            <div className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
              ${plan.priceUSD.toFixed(2)}
            </div>
          </div>
        </div>

        <PaymentElement className="mb-4" />
        
        {errorMessage && (
          <div className="text-xs font-bold text-red-500 bg-red-50 p-3 rounded-lg border border-red-100">
            {errorMessage}
          </div>
        )}
      </div>

      <div className="p-5 border-t theme-border">
        <button 
          type="submit"
          disabled={!stripe || isProcessing}
          className="w-full py-3.5 text-white bg-slate-900 hover:bg-slate-800 rounded-xl font-black text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
          {isProcessing ? 'Processing...' : `Pay $${plan.priceUSD.toFixed(2)}`}
        </button>
      </div>
    </form>
  );
};

// 2. The Wrapper Component
export default function StripePaymentModal({ isOpen, onClose, plan, clientSecret, onSuccess }: StripeModalProps) {
  if (!isOpen) return null;

  // ✅ CRITICAL FIX: Ensure the component doesn't attempt to render <Elements> 
  // until the clientSecret is actually available from the backend.
  if (!clientSecret) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-[400px] h-full bg-white dark:bg-slate-900 shadow-2xl border-l theme-border flex flex-col animate-in slide-in-from-right duration-300">
        
        <div className="px-5 py-4 border-b theme-border flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/20">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-900 dark:bg-white rounded-md flex items-center justify-center">
              <CreditCard className="w-3 h-3 text-white dark:text-slate-900" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Secure Checkout</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Elements will now only mount with a valid, non-empty secret */}
        <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
          <CheckoutForm plan={plan} onSuccess={onSuccess} />
        </Elements>

      </div>
    </div>
  );
}