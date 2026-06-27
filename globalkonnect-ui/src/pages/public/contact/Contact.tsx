import React from 'react';
import { Mail, MapPin, Phone, MessageSquare, Send, Globe } from 'lucide-react';

export default function Contact() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      {/* HEADER - Consistent with Home */}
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

      {/* CONTACT SECTION - Stretched Layout */}
      <main className="pt-32 pb-20 px-6 md:px-12 w-full max-w-[1800px] mx-auto">
        
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          
          {/* LEFT: Copy & Details */}
          <div className="space-y-10">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-xs font-black uppercase tracking-widest text-blue-600 mb-6">
                <MessageSquare className="w-4 h-4" /> Let's Connect
              </div>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6 leading-tight">
                Get in touch with our team.
              </h1>
              <p className="text-xl text-slate-500 font-medium leading-relaxed max-w-lg">
                Whether you have questions about our platform or need a custom solution, we're here to help. Reach out and we'll respond within 24 hours.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              {[
                { icon: Mail, title: 'Email Us', desc: 'support@globalkonnect.com' },
                { icon: Phone, title: 'Call Support', desc: '+1 (555) 000-1234' },
                { icon: MapPin, title: 'Headquarters', desc: 'San Francisco, CA' },
                { icon: Globe, title: 'Global Offices', desc: 'London, Berlin, Toronto' }
              ].map((item, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
                  <div className="p-3 bg-slate-50 text-blue-600 rounded-xl">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest mb-1">{item.title}</h4>
                    <p className="text-sm font-bold text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Contact Form */}
          <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/20">
            <h3 className="text-xl font-black text-slate-900 mb-8">Send us a message</h3>
            <form className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">First Name</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" placeholder="Justus" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Last Name</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" placeholder="Onyiego" />
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Email Address</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" placeholder="you@company.com" />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Message</label>
                <textarea rows={4} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" placeholder="How can we help you today?" />
              </div>

              <button className="w-full py-4 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 transform active:scale-95">
                Send Message <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>
      </main>
    </div>
  );
}