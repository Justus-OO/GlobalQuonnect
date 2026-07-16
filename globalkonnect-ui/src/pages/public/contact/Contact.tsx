import React, { useEffect, useState } from 'react';
import { Mail, MapPin, Phone, MessageSquare, Send, Globe, Loader2, CheckCircle2 } from 'lucide-react';
import PublicPageHeader from '../../../components/PublicPageHeader';
import { publicContentService, type ContactContent } from '../../../api/publicContent.service';

export default function Contact() {
  const [content, setContent] = useState<ContactContent | null>(null);

  // Form State Management
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

  // Form Submission Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      await publicContentService.sendContactMessage(formData);
      setIsSuccess(true);
      setFormData({ firstName: '', lastName: '', email: '', message: '' });
    } catch (error: any) {
      console.error('Contact submission error:', error);
      setErrorMessage(
        error.response?.data?.error || 
        'Failed to send your message. Please verify your details and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
            
            {isSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-2xl text-center space-y-4 animate-in fade-in duration-300">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-black text-slate-900 text-lg">Message Sent Successfully!</h4>
                <p className="text-sm font-medium text-slate-600 leading-relaxed">
                  Thank you for reaching out. We have received your inquiry and our support team will get back to you within 24 hours.
                </p>
                <button 
                  onClick={() => setIsSuccess(false)} 
                  className="mt-4 text-xs font-black uppercase tracking-widest text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {errorMessage && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-xs font-bold leading-relaxed animate-in fade-in">
                    {errorMessage}
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">First Name</label>
                    <input 
                      required
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" 
                      placeholder="Jane" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Last Name</label>
                    <input 
                      required
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" 
                      placeholder="Doe" 
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Email Address</label>
                  <input 
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" 
                    placeholder="you@company.com" 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Message</label>
                  <textarea 
                    required
                    rows={4} 
                    minLength={10}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-900 outline-none focus:border-blue-500 transition-all" 
                    placeholder="How can we help you today?" 
                  />
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Message...
                    </>
                  ) : (
                    <>
                      Send Message <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}