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
        className="fixed inset-0 theme-backdrop backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      {/* Sleek Modal Container */}
      <div className="relative theme-surface rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in zoom-in-95 duration-200 h-[85vh] flex flex-col border theme-border">
        
        {/* Premium Header */}
        <div className="px-6 py-4 flex justify-between items-center theme-surface border-b theme-border shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 theme-primary-gradient text-[var(--color-surface)] rounded-xl flex items-center justify-center shadow-md shadow-[rgba(0,0,0,0.08)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold theme-text leading-tight">AI Drafting Assistant</h3>
              <p className="text-xs font-semibold theme-muted">Tailoring for {job.company}</p>
            </div>
          </div>
          
          {!isGenerating && (
            <div className="flex items-center gap-2">
              <div className="theme-surface-alt border theme-border rounded-lg px-3 py-1.5 flex items-center gap-2">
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
                className="theme-muted hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)] p-2 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Body Area */}
        <div className="flex-1 theme-backdrop-alt relative overflow-hidden flex flex-col">
          {isGenerating ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--color-surface)]/70 backdrop-blur-sm z-20 animate-in fade-in">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-[var(--color-primary-bg)] rounded-2xl flex items-center justify-center shadow-inner relative z-10 border border-[var(--color-primary-bg)]">
                  <Wand2 className="w-8 h-8 theme-primary animate-pulse" />
                </div>
                {/* Expanding ping rings */}
                <div className="absolute inset-0 bg-[var(--color-primary)] rounded-2xl animate-ping opacity-20"></div>
                <div className="absolute -inset-4 bg-[var(--color-primary-strong)] rounded-3xl animate-pulse opacity-10"></div>
              </div>
              
              <div className="h-6 overflow-hidden mb-4">
                <p 
                  key={loadingStep} 
                  className="text-sm font-bold text-[var(--color-primary-strong)] animate-in slide-in-from-bottom-4 fade-in"
                >
                  {AI_STEPS[loadingStep]}
                </p>
              </div>

              <div className="w-64 h-1.5 bg-[var(--color-border)] rounded-full overflow-hidden">
                <div className="h-full theme-primary-gradient rounded-full animate-[progress_3.2s_ease-in-out_forwards]"></div>
              </div>
            </div>
          ) : (
            <div className="flex-1 p-6 md:p-8 overflow-y-auto custom-scrollbar flex justify-center">
              {/* Distraction-Free "Paper" Editor */}
              <div className="w-full max-w-2xl theme-surface shadow-sm border theme-border rounded-2xl p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center mb-6 border-b theme-border pb-4">
                  <span className="text-xs font-bold theme-muted uppercase tracking-wider">Draft v1.0 • {tone}</span>
                  <button 
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs font-bold theme-muted hover:text-[var(--color-text)] transition-colors bg-[var(--color-surface-alt)] hover:bg-[var(--color-surface)] px-3 py-1.5 rounded-lg border theme-border"
                  >
                    {isCopied ? <CheckCircle2 className="w-3.5 h-3.5 theme-success" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Copied' : 'Copy Text'}
                  </button>
                </div>
                
                <textarea 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-[55vh] bg-transparent outline-none resize-none text-[15px] leading-loose theme-text font-medium custom-scrollbar"
                  spellCheck="false"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!isGenerating && (
          <div className="p-5 border-t theme-border theme-surface shrink-0 flex justify-between items-center">
            <button 
              onClick={handleRegenerate}
              className="px-5 py-2.5 theme-surface border theme-border theme-text text-sm font-bold rounded-xl hover:bg-[var(--color-surface-alt)] transition-colors flex items-center gap-2 shadow-sm active:scale-95"
            >
              <RefreshCcw className="w-4 h-4 theme-muted" /> Regenerate
            </button>
            <div className="flex gap-3">
              <button 
                onClick={onClose} 
                className="px-6 py-2.5 theme-surface border theme-border theme-text text-sm font-bold rounded-xl hover:bg-[var(--color-surface-alt)] transition-colors shadow-sm"
              >
                Cancel
              </button>
              <button 
                onClick={onClose} 
                className="px-8 py-2.5 theme-btn-primary text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95"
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
