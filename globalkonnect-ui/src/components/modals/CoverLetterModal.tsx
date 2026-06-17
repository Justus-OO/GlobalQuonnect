import React, { useState, useEffect } from 'react';
import { 
  X, Sparkles, Copy, CheckCircle2, RefreshCcw, 
  Settings2, Wand2, Check
} from 'lucide-react';
import { jobsService } from '../../api/jobs.service'; // Adjust path if necessary

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

interface JobData {
  id: string; // Added ID to fetch from backend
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

  // Function to call the backend and run the loading animation
  const generateLetter = async (currentTone: string) => {
    if (!job) return;
    
    setIsGenerating(true);
    setLoadingStep(0);
    setContent('');

    // Start a visual progression through the AI steps (maxes out at the last step)
    let step = 0;
    const progressInterval = setInterval(() => {
      step++;
      if (step < AI_STEPS.length) {
        setLoadingStep(step);
      }
    }, 800);

    try {
      // Hit the Go backend -> Gemini API
      const response = await jobsService.draftCoverLetter(job.id, currentTone);
      setContent(response.coverLetter);
    } catch (error) {
      console.error("Failed to generate cover letter:", error);
      setContent("An error occurred while communicating with the AI engine. Please verify your connection and try again.");
    } finally {
      clearInterval(progressInterval);
      setLoadingStep(AI_STEPS.length - 1); // Jump to final step visually
      // Brief pause to let user see it finished
      setTimeout(() => {
        setIsGenerating(false);
      }, 400);
    }
  };

  // Trigger generation on initial mount if opened
  useEffect(() => {
    if (isOpen && job && !content) {
      generateLetter(tone);
    }
    
    // Reset state if modal closes
    if (!isOpen) {
      setContent('');
      setTone('Professional');
    }
  }, [isOpen, job]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleRegenerate = () => {
    generateLetter(tone);
  };

  if (!isOpen || !job) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      {/* Invisible Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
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
                  <option value="Professional">Professional</option>
                  <option value="Enthusiastic & Passionate">Enthusiastic</option>
                  <option value="Confident & Aggressive">Direct & Confident</option>
                  <option value="Highly Technical">Highly Technical</option>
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
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Draft v1.0 • {tone}</span>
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
                  className="w-full h-[55vh] bg-transparent outline-none resize-none text-[15px] leading-loose text-slate-700 font-medium custom-scrollbar"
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
              className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm active:scale-95"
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