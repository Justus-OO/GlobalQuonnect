export default function Pricing() {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center text-center px-6 selection:bg-blue-100 selection:text-blue-900">
      <div className="max-w-4xl space-y-8 mt-[-10vh]">
        <div className="inline-block px-4 py-1.5 rounded-full bg-slate-100 text-sm font-semibold text-slate-800 mb-4">
          GlobalKonnect Public Pages
        </div>
        
        <h1 className="text-6xl md:text-8xl font-extrabold tracking-tighter text-slate-900">
          Pricing
        </h1>
        
        <p className="text-xl md:text-2xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-medium">
          This is the public-facing pricing page. Build out your premium marketing copy and features here to drive conversions.
        </p>
        
        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-8">
          <button className="px-8 py-4 bg-black text-white rounded-full font-semibold text-lg hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl">
            Get Started
          </button>
          <button className="px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-full font-semibold text-lg hover:bg-slate-50 transition-all">
            Contact Sales
          </button>
        </div>
      </div>
    </div>
  );
}
