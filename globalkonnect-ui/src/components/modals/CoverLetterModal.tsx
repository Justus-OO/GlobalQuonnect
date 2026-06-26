import { useState, useEffect } from 'react';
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
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-[var(--color-backdrop)]/70 backdrop-blur-xl transition-opacity" 
        onClick={onClose}
      ></div>
      
      {/* Modal Container */}
      <div className="relative theme-surface rounded-[28px] shadow-[0_24px_90px_rgba(15,23,42,0.24)] w-full max-w-3xl overflow-hidden animate-in zoom-in-95 duration-300 h-[85vh] flex flex-col border theme-border ring-1 ring-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.14),transparent_40%),linear-gradient(135deg,rgba(255,255,255,0.04),transparent_70%)] pointer-events-none" />
        
        {/* Premium Header */}
        <div className="relative px-6 py-4 flex justify-between items-center theme-surface border-b theme-border shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 theme-primary-gradient text-[var(--color-surface)] rounded-2xl flex items-center justify-center shadow-lg shadow-[rgba(0,0,0,0.16)]">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-[var(--color-success)] ring-2 ring-[var(--color-surface)] animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-extrabold theme-text leading-tight">AI Drafting Assistant</h3>
              <p className="text-xs font-semibold theme-muted">Tailoring for {job.company}</p>
            </div>
          </div>
          
          {!isGenerating && (
            <div className="flex items-center gap-2">
              <div className="theme-surface-alt border theme-border rounded-xl px-3 py-2 flex items-center gap-2 shadow-sm">
                <Settings2 className="w-3.5 h-3.5 theme-muted" />
                <select 
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="bg-transparent text-xs font-bold theme-text outline-none cursor-pointer"
                >
                  <option value="Professional">Professional</option>
                  <option value="Enthusiastic & Passionate">Enthusiastic</option>
                  <option value="Confident & Aggressive">Direct & Confident</option>
                  <option value="Highly Technical">Highly Technical</option>
                </select>
              </div>
              <div className="w-px h-6 bg-[var(--color-border)] mx-1"></div>
              <button 
                onClick={onClose} 
                className="theme-muted hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)] p-2 rounded-full transition-all duration-200 hover:-translate-y-0.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Body Area */}
        <div className="flex-1 theme-backdrop-alt relative overflow-hidden flex flex-col">
          {isGenerating ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--color-surface)]/80 backdrop-blur-sm z-20 animate-in fade-in">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.12),transparent_55%)]" />
              <div className="relative mb-8 z-10">
                <div className="w-24 h-24 rounded-[26px] bg-[var(--color-primary-bg)]/80 border border-[var(--color-primary)]/20 flex items-center justify-center shadow-[0_18px_40px_rgba(0,0,0,0.14)] relative z-10">
                  <Wand2 className="w-9 h-9 theme-primary animate-pulse" />
                </div>
                <div className="absolute inset-0 rounded-[26px] bg-[var(--color-primary)]/20 animate-ping"></div>
                <div className="absolute -inset-3 rounded-[32px] border border-[var(--color-primary)]/15 animate-pulse"></div>
              </div>
              
              <div className="h-6 overflow-hidden mb-4 z-10">
                <p 
                  key={loadingStep} 
                  className="text-sm font-bold text-[var(--color-primary-strong)] animate-in slide-in-from-bottom-4 fade-in"
                >
                  {AI_STEPS[loadingStep]}
                </p>
              </div>

              <div className="w-72 h-1.5 bg-[var(--color-border)] rounded-full overflow-hidden shadow-inner z-10">
                <div className="h-full theme-primary-gradient rounded-full animate-[progress_3.2s_ease-in-out_forwards]"></div>
              </div>
            </div>
          ) : (
            <div className="flex-1 p-6 md:p-8 overflow-y-auto custom-scrollbar flex justify-center">
              <div className="w-full max-w-2xl theme-surface shadow-[0_16px_45px_rgba(15,23,42,0.08)] border theme-border rounded-[24px] p-7 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500 bg-[linear-gradient(135deg,rgba(255,255,255,0.04),transparent_60%)]">
                <div className="flex justify-between items-center mb-6 border-b theme-border pb-4">
                  <div>
                    <span className="text-[11px] font-black theme-muted uppercase tracking-[0.3em]">Draft v1.0 • {tone}</span>
                    <p className="text-xs theme-muted mt-1">Polished for a strong first impression</p>
                  </div>
                  <button 
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs font-bold theme-muted hover:text-[var(--color-text)] transition-all duration-200 bg-[var(--color-surface-alt)] hover:bg-[var(--color-surface)] px-3 py-1.5 rounded-lg border theme-border hover:-translate-y-0.5"
                  >
                    {isCopied ? <CheckCircle2 className="w-3.5 h-3.5 theme-success" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Copied' : 'Copy Text'}
                  </button>
                </div>
                
                <textarea 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-[55vh] bg-transparent outline-none resize-none text-[15px] leading-loose theme-text font-medium custom-scrollbar placeholder:text-[var(--color-muted)]"
                  spellCheck="false"
                  placeholder="Your personalized cover letter will appear here..."
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!isGenerating && (
          <div className="relative p-5 border-t theme-border theme-surface shrink-0 flex justify-between items-center">
            <button 
              onClick={handleRegenerate}
              className="px-5 py-2.5 theme-surface border theme-border theme-text text-sm font-bold rounded-xl hover:bg-[var(--color-surface-alt)] transition-all duration-200 flex items-center gap-2 shadow-sm hover:-translate-y-0.5 active:scale-95"
            >
              <RefreshCcw className="w-4 h-4 theme-muted" /> Regenerate
            </button>
            <div className="flex gap-3">
              <button 
                onClick={onClose} 
                className="px-6 py-2.5 theme-surface border theme-border theme-text text-sm font-bold rounded-xl hover:bg-[var(--color-surface-alt)] transition-all duration-200 shadow-sm hover:-translate-y-0.5"
              >
                Cancel
              </button>
              <button 
                onClick={onClose} 
                className="px-8 py-2.5 theme-btn-primary text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2 active:scale-95 hover:-translate-y-0.5"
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
