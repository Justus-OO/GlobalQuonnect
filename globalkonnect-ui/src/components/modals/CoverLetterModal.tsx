import React, { useState, useEffect } from 'react';
import { 
  X, Sparkles, Copy, CheckCircle2, RefreshCcw, 
  Settings2, Wand2, Check
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

interface JobData {
  company: string;
  title: string;
  [key: string]: any;
}

interface CoverLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: JobData | null;
}

const AI_STEPS = [
  "Analyzing job description...",
  "Cross-referencing your resume...",
  "Highlighting key technical matches...",
  "Drafting final personalized letter..."
];

// ============================================================================
// 2. PREMIUM AI COVER LETTER MODAL
// ============================================================================

export default function CoverLetterModal({ isOpen, onClose, job }: CoverLetterModalProps) {
  const [isGenerating, setIsGenerating] = useState(true);
  const [loadingStep, setLoadingStep] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [tone, setTone] = useState('Professional');
  
  // Manage the text state so it feels like a real editor
  const [content, setContent] = useState('');

  useEffect(() => {
    if (isOpen && job) {
      setIsGenerating(true);
      setLoadingStep(0);
      setIsCopied(false);
      
      // Default content to inject after loading
      const draft = `Dear Hiring Manager at ${job.company},\n\nI am writing to express my strong interest in the ${job.title} position. With over 5 years of experience specializing in React.js and scalable backend architectures using Node.js and NestJS, I am confident in my ability to contribute to your engineering team.\n\nAt my previous role, I successfully architected distributed systems that handled high-frequency transactions, aligning perfectly with the core challenges you face. Furthermore, my deep understanding of database optimization ensures that I can build resilient systems with zero downtime.\n\nI am drawn to your Engineering Driven culture and am fully prepared to relocate, utilizing the Tier 2 Visa sponsorship and relocation package offered.\n\nThank you for considering my application. I look forward to discussing how my technical background and passion for scalable systems can benefit ${job.company}.\n\nSincerely,\nJustus Onyiego`;

      // Simulate a sophisticated multi-step AI reasoning process
      const intervals = [
        setTimeout(() => setLoadingStep(1), 800),
        setTimeout(() => setLoadingStep(2), 1600),
        setTimeout(() => setLoadingStep(3), 2400),
        setTimeout(() => {
          setContent(draft);
          setIsGenerating(false);
        }, 3200)
      ];

      return () => intervals.forEach(clearTimeout);
    }
  }, [isOpen, job]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleRegenerate = () => {
    setIsGenerating(true);
    setLoadingStep(0);
    setTimeout(() => {
      setIsGenerating(false);
    }, 2500);
  };

  if (!isOpen || !job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Invisible Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      {/* Sleek Modal Container */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in zoom-in-95 duration-200 h-[85vh] flex flex-col border border-slate-100">
        
        {/* Premium Header */}
        <div className="px-6 py-4 flex justify-between items-center bg-white border-b border-slate-100 shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-indigo-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">AI Drafting Assistant</h3>
              <p className="text-xs font-semibold text-slate-500">Tailoring for {job.company}</p>
            </div>
          </div>
          
          {!isGenerating && (
            <div className="flex items-center gap-2">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2">
                <Settings2 className="w-3.5 h-3.5 text-slate-400" />
                <select 
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option>Professional</option>
                  <option>Enthusiastic</option>
                  <option>Direct & Concise</option>
                </select>
              </div>
              <div className="w-px h-6 bg-slate-200 mx-1"></div>
              <button 
                onClick={onClose} 
                className="text-slate-400 hover:bg-slate-100 hover:text-slate-900 p-2 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Body Area */}
        <div className="flex-1 bg-slate-50/50 relative overflow-hidden flex flex-col">
          {isGenerating ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm z-20 animate-in fade-in">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center shadow-inner relative z-10 border border-indigo-100">
                  <Wand2 className="w-8 h-8 text-indigo-600 animate-pulse" />
                </div>
                {/* Expanding ping rings */}
                <div className="absolute inset-0 bg-indigo-400 rounded-2xl animate-ping opacity-20"></div>
                <div className="absolute -inset-4 bg-purple-300 rounded-3xl animate-pulse opacity-10"></div>
              </div>
              
              <div className="h-6 overflow-hidden mb-4">
                <p 
                  key={loadingStep} 
                  className="text-sm font-bold text-indigo-900 animate-in slide-in-from-bottom-4 fade-in"
                >
                  {AI_STEPS[loadingStep]}
                </p>
              </div>

              <div className="w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full animate-[progress_3.2s_ease-in-out_forwards]"></div>
              </div>
            </div>
          ) : (
            <div className="flex-1 p-6 md:p-8 overflow-y-auto custom-scrollbar flex justify-center">
              {/* Distraction-Free "Paper" Editor */}
              <div className="w-full max-w-2xl bg-white shadow-sm border border-slate-200 rounded-2xl p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Draft v1.0</span>
                  <button 
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200"
                  >
                    {isCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Copied' : 'Copy Text'}
                  </button>
                </div>
                
                <textarea 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-[45vh] bg-transparent outline-none resize-none text-[15px] leading-loose text-slate-700 font-medium custom-scrollbar"
                  spellCheck="false"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!isGenerating && (
          <div className="p-5 border-t border-slate-100 bg-white shrink-0 flex justify-between items-center">
            <button 
              onClick={handleRegenerate}
              className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
            >
              <RefreshCcw className="w-4 h-4 text-slate-400" /> Regenerate
            </button>
            <div className="flex gap-3">
              <button 
                onClick={onClose} 
                className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
              >
                Cancel
              </button>
              <button 
                onClick={onClose} 
                className="px-8 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(79,70,229,0.39)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.23)] transition-all flex items-center gap-2 active:scale-95"
              >
                <Check className="w-4 h-4" /> Save & Attach
              </button>
            </div>
          </div>
        )}

        {/* Animation Keyframes */}
        <style>{`
          @keyframes progress {
            0% { width: 0%; }
            20% { width: 30%; }
            50% { width: 60%; }
            80% { width: 90%; }
            100% { width: 100%; }
          }
        `}</style>
      </div>
    </div>
  );
}