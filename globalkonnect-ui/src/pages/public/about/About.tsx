import React from 'react';
import { Target, ShieldCheck, Users, Zap, Globe, Coffee } from 'lucide-react';

export default function About() {
  const VALUES = [
    { icon: Target, title: 'Mission-Driven', desc: 'We are committed to bridging the global talent gap with intelligent technology.' },
    { icon: ShieldCheck, title: 'Transparent', desc: 'Trust is our foundation. We believe in open, fair hiring practices for everyone.' },
    { icon: Users, title: 'Human-Centric', desc: 'Technology should empower people, not replace them. We focus on the candidate journey.' },
    { icon: Zap, title: 'Innovation', desc: 'We constantly push the boundaries of AI to make the job market more efficient.' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      {/* HEADER */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="w-full px-6 md:px-12 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-600/20">
              G
            </div>
            <span className="font-black text-2xl tracking-tight text-slate-900">GlobalKonnect</span>
          </div>
          <a href="/" className="text-sm font-black text-slate-500 hover:text-blue-600 uppercase tracking-widest transition-colors">
            Back to Home
          </a>
        </div>
      </header>

      {/* ABOUT CONTENT */}
      <main className="pt-32 pb-20 px-6 md:px-12 w-full max-w-[1800px] mx-auto">
        
        {/* STORY SECTION */}
        <div className="grid lg:grid-cols-2 gap-16 items-center mb-24">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-xs font-black uppercase tracking-widest text-blue-600">
              <Globe className="w-4 h-4" /> Our Story
            </div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 leading-tight">
              Bridging the gap between talent and opportunity.
            </h1>
            <p className="text-xl text-slate-500 font-medium leading-relaxed">
              GlobalKonnect was founded on a simple premise: your location shouldn't limit your potential. We've built an AI-powered ecosystem that connects exceptional developers with world-class companies, regardless of borders.
            </p>
          </div>
          <div className="bg-slate-900 h-96 rounded-3xl flex items-center justify-center relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2000')] opacity-30 bg-cover bg-center"></div>
            <div className="text-white text-center p-8 relative z-10">
              <p className="text-5xl font-black mb-2">50k+</p>
              <p className="text-blue-400 font-bold uppercase tracking-widest text-sm">Engineers Placed</p>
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
            {VALUES.map((val, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-blue-400 transition-all">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-6">
                  <val.icon className="w-6 h-6" />
                </div>
                <h4 className="font-black text-slate-900 uppercase tracking-widest text-sm mb-3">{val.title}</h4>
                <p className="text-slate-500 font-medium text-sm leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* TEAM CTA */}
        <div className="mt-24 bg-slate-900 rounded-3xl p-12 md:p-20 text-center text-white flex flex-col items-center">
          <h2 className="text-4xl md:text-5xl font-black tracking-tighter mb-6">Join our mission.</h2>
          <p className="text-xl text-slate-400 font-medium max-w-xl mb-10">
            We're a team of engineers, dreamers, and builders looking for the next generation of talent.
          </p>
          <button className="px-8 py-4 bg-white text-slate-900 rounded-xl font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-lg transform active:scale-95 flex items-center gap-2">
            View Open Roles <Coffee className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  );
}