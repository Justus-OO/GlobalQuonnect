import React, { useEffect, useState } from 'react';
import { Mail, MapPin, Phone, MessageSquare, Send, Globe } from 'lucide-react';
import PublicPageHeader from '../../../components/PublicPageHeader';
import { publicContentService, type ContactContent } from '../../../api/publicContent.service';

export default function Contact() {
  const [content, setContent] = useState<ContactContent | null>(null);

  useEffect(() => {
    let active = true;
    publicContentService.getContact()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((error) => {
        console.error('Failed to load contact page content:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const contactContent = content ?? {
    name: 'GlobalKonnect',
    tagline: 'Let’s build the next chapter of global hiring together.',
    description: 'Whether you have questions about our platform or need a custom hiring solution, our team is here to help. Reach out and we will respond within 24 hours.',
    supportEmail: 'support@globalkonnect.com',
    supportPhone: '+1 (555) 000-1234',
    headquarters: 'San Francisco, CA',
    offices: ['London, UK', 'Berlin, Germany', 'Toronto, Canada'],
    contactMethods: [
      { title: 'Email Us', value: 'support@globalkonnect.com' },
      { title: 'Call Support', value: '+1 (555) 000-1234' },
      { title: 'Headquarters', value: 'San Francisco, CA' },
      { title: 'Global Offices', value: 'London, Berlin, Toronto' },
    ],
    formTitle: 'Send us a message',
    formSubtitle: 'We typically reply within one business day.',
  };
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      <PublicPageHeader />

      {/* CONTACT SECTION - Stretched Layout */}
      <main className="pt-32 pb-20 px-6 md:px-12 w-full mx-auto">
        
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          
          {/* LEFT: Copy & Details */}
          <div className="space-y-10">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-xs font-black uppercase tracking-widest text-blue-600 mb-6">
                <MessageSquare className="w-4 h-4" /> Let's Connect
              </div>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6 leading-tight">
                {contactContent.tagline}
              </h1>
              <p className="text-xl text-slate-500 font-medium leading-relaxed max-w-lg">
                {contactContent.description}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              {contactContent.contactMethods.map((item, i) => {
                const icons = [Mail, Phone, MapPin, Globe];
                const Icon = icons[i % icons.length];
                return (
                  <div key={item.title} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
                    <div className="p-3 bg-slate-50 text-blue-600 rounded-xl">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest mb-1">{item.title}</h4>
                      <p className="text-sm font-bold text-slate-500">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Contact Form */}
          <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/20">
            <h3 className="text-xl font-black text-slate-900 mb-8">{contactContent.formTitle}</h3>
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