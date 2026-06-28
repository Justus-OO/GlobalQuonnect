import React, { useEffect, useState } from 'react';
import { Target, ShieldCheck, Users, Zap, Globe, Coffee } from 'lucide-react';
import PublicPageHeader from '../../../components/PublicPageHeader';
import { publicContentService, type AboutContent } from '../../../api/publicContent.service';

export default function About() {
  const [content, setContent] = useState<AboutContent | null>(null);

  useEffect(() => {
    let active = true;
    publicContentService.getAbout()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((error) => {
        console.error('Failed to load about page content:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const aboutContent = content ?? {
    name: 'GlobalKonnect',
    tagline: 'Connecting global talent to borderless opportunities',
    story: 'GlobalKonnect was founded on a simple premise: your location should not limit your potential. We combine AI-driven matching, vetted company discovery, and a human-centric application experience to help exceptional professionals reach international roles with confidence.',
    mission: 'To make global hiring frictionless for ambitious professionals and the teams that need them.',
    values: [
      { title: 'Mission-Driven', description: 'We are committed to bridging the global talent gap with intelligent technology.' },
      { title: 'Transparent', description: 'Trust is our foundation. We believe in open, fair hiring practices for everyone.' },
      { title: 'Human-Centric', description: 'Technology should empower people, not replace them. We focus on the candidate journey.' },
      { title: 'Innovation', description: 'We constantly push the boundaries of AI to make the job market more efficient.' },
    ],
    stats: [
      { label: 'Engineers supported', value: '50k+' },
      { label: 'Global hiring partners', value: '1,200+' },
      { label: 'Visa-assisted placements', value: '8k+' },
    ],
    cta: 'Join our mission and help shape the next generation of global hiring.',
    ctaButton: 'View Open Roles',
  };

  const VALUE_ICONS = [Target, ShieldCheck, Users, Zap];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      <PublicPageHeader />

      {/* ABOUT CONTENT */}
      <main className="pt-32 pb-20 px-6 md:px-12 w-full mx-auto">
        
        {/* STORY SECTION */}
        <div className="grid lg:grid-cols-2 gap-16 items-center mb-24">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-xs font-black uppercase tracking-widest text-blue-600">
              <Globe className="w-4 h-4" /> Our Story
            </div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 leading-tight">
              {aboutContent.tagline}
            </h1>
            <p className="text-xl text-slate-500 font-medium leading-relaxed">
              {aboutContent.story}
            </p>
          </div>
          <div className="bg-slate-900 h-96 rounded-3xl flex items-center justify-center relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2000')] opacity-30 bg-cover bg-center"></div>
            <div className="text-white text-center p-8 relative z-10">
              <p className="text-5xl font-black mb-2">{aboutContent.stats[0]?.value ?? '50k+'}</p>
              <p className="text-blue-400 font-bold uppercase tracking-widest text-sm">{aboutContent.stats[0]?.label ?? 'Engineers Supported'}</p>
            </div>
          </div>
        </div>

        {/* VALUES SECTION */}
        <div className="space-y-12">
          <div className="text-center">
            <h2 className="text-4xl font-black tracking-tighter text-slate-900 mb-4">Core Principles</h2>
            <p className="text-lg text-slate-500 font-medium max-w-xl mx-auto">
              These are the pillars that guide our product development and team culture.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {aboutContent.values.map((val, i) => {
              const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <div key={val.title} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-blue-400 transition-all">
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-6">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h4 className="font-black text-slate-900 uppercase tracking-widest text-sm mb-3">{val.title}</h4>
                  <p className="text-slate-500 font-medium text-sm leading-relaxed">{val.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* TEAM CTA */}
        <div className="mt-24 bg-slate-900 rounded-3xl p-12 md:p-20 text-center text-white flex flex-col items-center">
          <h2 className="text-4xl md:text-5xl font-black tracking-tighter mb-6">Join our mission.</h2>
          <p className="text-xl text-slate-400 font-medium max-w-xl mb-10">
            {aboutContent.cta}
          </p>
          <button className="px-8 py-4 bg-white text-slate-900 rounded-xl font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-lg transform active:scale-95 flex items-center gap-2">
            {aboutContent.ctaButton} <Coffee className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  );
}