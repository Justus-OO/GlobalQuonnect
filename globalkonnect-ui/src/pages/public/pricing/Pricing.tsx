import React, { useEffect, useState } from 'react';
import { Check, Zap, Building2, Target } from 'lucide-react';
import PublicPageHeader from '../../../components/PublicPageHeader';
import { publicContentService, type PricingContent } from '../../../api/publicContent.service';

export default function Pricing() {
  const [content, setContent] = useState<PricingContent | null>(null);

  useEffect(() => {
    let active = true;
    publicContentService.getPricing()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((error) => {
        console.error('Failed to load pricing page content:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const pricingContent = content ?? {
    name: 'GlobalKonnect',
    tagline: 'Choose the plan that fits your momentum.',
    description: 'Select the plan that aligns with your career goals. No hidden fees, upgrade or cancel anytime.',
    plans: [
      {
        name: 'Starter',
        price: '$29',
        description: 'Perfect for individual professionals starting their journey.',
        features: ['Basic Job Access', 'Email Alerts', 'Limited AI Matching', 'Standard Support'],
        buttonText: 'Get Started',
        popular: false,
      },
      {
        name: 'Pro',
        price: '$79',
        description: 'The ultimate tool for serious job hunters looking to scale.',
        features: ['Unlimited Job Access', 'Advanced AI Insights', 'Auto-Draft CVs', 'Priority Support', 'Visa Assistance'],
        buttonText: 'Go Pro',
        popular: true,
      },
      {
        name: 'Enterprise',
        price: 'Custom',
        description: 'For recruiting teams and agencies needing full power.',
        features: ['API Access', 'Dedicated Account Manager', 'Custom Data Reports', 'Team Collaboration', 'Custom Branding'],
        buttonText: 'Contact Sales',
        popular: false,
      },
    ],
  };

  const planIcons = [Target, Zap, Building2];
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      <PublicPageHeader />

      {/* PRICING SECTION */}
      <main className="pt-32 pb-20 px-6 md:px-12 w-full mx-auto">
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-xs font-black uppercase tracking-widest text-blue-600">
            <Target className="w-4 h-4" /> Transparent Pricing
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-slate-900">{pricingContent.tagline}</h1>
          <p className="text-xl text-slate-500 font-medium max-w-2xl mx-auto">
            {pricingContent.description}
          </p>
        </div>

        {/* PRICING GRID */}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-8 items-start">
          {pricingContent.plans.map((plan, index) => {
            const Icon = planIcons[index % planIcons.length];
            return (
            <div 
              key={plan.name} 
              className={`p-8 md:p-10 rounded-3xl border-2 transition-all duration-300 flex flex-col h-full ${
                plan.popular 
                  ? 'bg-slate-900 border-slate-900 shadow-2xl shadow-blue-600/20 scale-105' 
                  : 'bg-white border-slate-200 hover:border-blue-400'
              }`}
            >
              {plan.popular && (
                <div className="text-xs font-black uppercase tracking-widest text-blue-400 mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 fill-current" /> Most Popular
                </div>
              )}
              
              <Icon className={`w-10 h-10 mb-6 ${plan.popular ? 'text-blue-400' : 'text-blue-600'}`} />
              
              <h3 className={`text-2xl font-black mb-2 ${plan.popular ? 'text-white' : 'text-slate-900'}`}>{plan.name}</h3>
              <p className={`mb-6 font-medium ${plan.popular ? 'text-slate-400' : 'text-slate-500'}`}>{plan.description}</p>
              
              <div className="mb-8">
                <span className={`text-5xl font-black ${plan.popular ? 'text-white' : 'text-slate-900'}`}>{plan.price}</span>
                {plan.price !== 'Custom' && <span className={`text-sm font-bold ${plan.popular ? 'text-slate-400' : 'text-slate-500'}`}>/month</span>}
              </div>

              <ul className="space-y-4 mb-10 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className={`flex items-center gap-3 font-bold text-sm ${plan.popular ? 'text-slate-300' : 'text-slate-600'}`}>
                    <Check className={`w-5 h-5 ${plan.popular ? 'text-blue-400' : 'text-blue-600'}`} />
                    {feature}
                  </li>
                ))}
              </ul>

              <button className={`w-full py-4 rounded-xl font-black uppercase tracking-widest transition-all transform active:scale-95 ${
                plan.popular 
                  ? 'bg-blue-600 text-white hover:bg-blue-500' 
                  : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
              }`}>
                {plan.buttonText}
              </button>
            </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}