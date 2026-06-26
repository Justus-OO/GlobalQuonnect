import React, { useState, useEffect, useRef } from 'react';
import { 
  X as CloseIcon, UploadCloud, Sparkles, ChevronRight, Send, Check, 
  FileText, AlertCircle, Save, CheckCircle2,
  Loader2, Building, PenTool, ExternalLink
} from 'lucide-react';
import { jobsService, type Job, type ApplyResponse } from '../../api/jobs.service';
import { notify } from '../../utils/ui';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

interface ApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
}

const STEPS = [
  { id: 1, title: 'Resume' },
  { id: 2, title: 'Cover Letter' },
  { id: 3, title: 'Screening' },
  { id: 4, title: 'Compliance' },
  { id: 5, title: 'Review' },
];

// ============================================================================
// 2. SLEEK CENTERED APPLY MODAL
// ============================================================================

export default function ApplyModal({ isOpen, onClose, job }: ApplyModalProps) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [applyResult, setApplyResult] = useState<ApplyResponse | null>(null);

  // Form & File State
  const [file, setFile] = useState<string | null>(null); // For UI string display
  const [actualFile, setActualFile] = useState<File | null>(null); // For real multipart backend upload
  
  const [isParsing, setIsParsing] = useState(false);
  const [isGeneratingCV, setIsGeneratingCV] = useState(false);
  const [isGeneratingCL, setIsGeneratingCL] = useState(false);
  
  const [formData, setFormData] = useState({
    cvText: '',
    coverLetter: '',
    clTone: 'Professional',
    linkedin: 'linkedin.com/in/justus-onyiego', 
    github: 'github.com/justus-dev', 
    portfolio: '', 
    salaryExpectation: '', 
    workModel: '', 
    interestReason: '',
    visa: '', 
    eeoGender: '', 
    eeoVeteran: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // The system remembers the last uploaded CV
  const recentCV = "Justus_CV_Tech_V3.pdf";
  const aiGeneratedCVName = "GlobalKonnect_AI_Generated_CV.md";

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      // Auto-select the recent CV to save the user a click
      setFile(recentCV);
      setActualFile(null); // Clear physical file mapping
      setIsDone(false);
      setApplyResult(null);
      setFormData(prev => ({ 
        ...prev,
        cvText: '', coverLetter: '', clTone: 'Professional',
        salaryExpectation: '', workModel: '', interestReason: '',
        visa: '', eeoGender: '', eeoVeteran: '' 
      }));
    }
  }, [isOpen]);

  if (!isOpen || !job) return null;

  // --- API Handlers ---

  const handleManualFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setIsParsing(true);
    // Simulate standard file upload & parsing delay for UX
    setTimeout(() => {
      setFile(uploadedFile.name); // Set UI name
      setActualFile(uploadedFile); // Set physical file for FormData upload
      setIsParsing(false);
    }, 1500);
  };

  const handleGenerateAICV = async () => {
    setIsGeneratingCV(true);
    setFile(null); 
    setActualFile(null); // Clear physical file
    
    try {
      const response = await jobsService.generateCV();
      if (response.success) {
        setFile(aiGeneratedCVName);
        setFormData(prev => ({ ...prev, cvText: response.cvText }));
      }
    } catch (error) {
      console.error("Failed to generate CV", error);
      notify({ type: 'error', title: 'AI CV failed', message: 'Failed to generate AI CV. Please try uploading manually.' });
      setFile(recentCV); // Revert to recent CV on failure
    } finally {
      setIsGeneratingCV(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    if (!job) return;
    setIsGeneratingCL(true);
    try {
      const response = await jobsService.draftCoverLetter(job.id, formData.clTone);
      setFormData(prev => ({ ...prev, coverLetter: response.coverLetter }));
    } catch (error) {
      console.error("Failed to draft cover letter", error);
      notify({ type: 'error', title: 'Cover letter failed', message: 'AI Engine offline. Please write your cover letter manually.' });
    } finally {
      setIsGeneratingCL(false);
    }
  };

  const handleSubmit = async () => {
    if (!job) return;
    setIsSubmitting(true);
    try {
      // The jobs.service expects a "file" property to trigger FormData upload logic
      const payload = {
        ...formData,
        submittedFileName: file,
        file: actualFile // Attach the physical file here!
      };
      
      const response = await jobsService.applyForJob(job.id, payload);
      setApplyResult(response);
      setIsDone(true);

      // If it's an external job, open the application portal in a new tab securely
      if (response.isExternal && response.applyTarget) {
        window.open(response.applyTarget, '_blank', 'noopener,noreferrer');
      }

      // Auto-close after a few seconds if internal
      if (!response.isExternal) {
        setTimeout(() => onClose(), 3000);
      }
    } catch (error: any) {
      console.error("Application failed", error);
      notify({ type: 'error', title: 'Application failed', message: error.response?.data?.error || 'Failed to submit application.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  // --- Step Content ---
  const renderStepContent = () => {
    if (isDone && applyResult) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center animate-in zoom-in duration-500">
          <div className="w-20 h-20 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded-full flex items-center justify-center mb-5 shadow-inner ring-4 ring-[var(--color-success-bg)]">
            <Check className="w-10 h-10" strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-extrabold theme-text tracking-tight">
            {applyResult.isExternal ? 'Redirecting...' : 'Application Sent!'}
          </h3>
          <p className="theme-muted mt-2 max-w-sm text-sm leading-relaxed">
            {applyResult.isExternal 
              ? `We are securely routing you to ${job.company}'s external portal to complete your application.` 
              : `Your profile is a ${job.matchScore}% match. Keep an eye on your inbox for next steps from ${job.company}.`}
          </p>
          
          {applyResult.isExternal && (
            <button onClick={() => window.open(applyResult.applyTarget, '_blank')} className="mt-6 px-6 py-2.5 theme-btn-primary font-bold rounded-xl shadow-md hover:bg-[var(--color-primary-strong)] flex items-center gap-2">
              Open Portal <ExternalLink className="w-4 h-4" />
            </button>
          )}
        </div>
      );
    }

    switch (step) {
      case 1:
        const isLocalUploadSelected = file && file !== recentCV && file !== aiGeneratedCVName;
        
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Resume Selection</h3>
              <p className="text-sm font-medium text-slate-500">Choose how you want to present your experience to {job.company}.</p>
            </div>

            <input type="file" className="hidden" ref={fileInputRef} onChange={handleManualFileUpload} accept=".pdf,.doc,.docx" />

            <div className="space-y-3">
              {/* Option 1: Recent CV */}
              <div 
                onClick={() => { setFile(recentCV); setActualFile(null); }}
                className={`p-4 border-2 rounded-2xl flex items-center justify-between cursor-pointer transition-all ${file === recentCV ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)]' : 'border theme-border hover:border-[var(--color-border)] bg-[var(--color-surface)]'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${file === recentCV ? 'theme-btn-primary' : 'bg-[var(--color-surface-alt)] text-[var(--color-muted)]'}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${file === recentCV ? 'text-[var(--color-primary-strong)]' : 'text-[var(--color-text)]'}`}>Use Recent CV</p>
                    <p className="text-xs font-medium theme-muted mt-0.5">{recentCV}</p>
                  </div>
                </div>
                {file === recentCV && <CheckCircle2 className="w-6 h-6 text-[var(--color-primary)] animate-in zoom-in" />}
              </div>

              {/* Option 2: Upload New Local File */}
              <div 
                onClick={() => !isParsing && fileInputRef.current?.click()}
                className={`p-4 border-2 rounded-2xl flex items-center justify-between cursor-pointer transition-all ${isParsing ? 'border theme-border bg-[var(--color-surface-alt)] opacity-70' : isLocalUploadSelected ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)]' : 'border theme-border hover:border-[var(--color-border)] bg-[var(--color-surface)]'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isLocalUploadSelected ? 'theme-btn-primary' : 'bg-[var(--color-surface-alt)] text-[var(--color-muted)]'}`}>
                    {isParsing ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${isLocalUploadSelected ? 'text-[var(--color-primary-strong)]' : 'text-[var(--color-text)]'}`}>
                      {isParsing ? 'Uploading File...' : 'Upload New File'}
                    </p>
                    <p className="text-xs font-medium theme-muted mt-0.5">
                      {isLocalUploadSelected ? file : 'PDF or DOCX (Max 5MB)'}
                    </p>
                  </div>
                </div>
                {isLocalUploadSelected && !isParsing && <CheckCircle2 className="w-6 h-6 text-[var(--color-primary)] animate-in zoom-in" />}
              </div>

              {/* Option 3: Auto-Generate AI CV */}
              <div 
                onClick={() => !isGeneratingCV && handleGenerateAICV()}
                className={`p-4 border-2 rounded-2xl flex items-center justify-between cursor-pointer transition-all ${isGeneratingCV ? 'border-[var(--color-primary-bg)] bg-[var(--color-primary-bg)]/80 opacity-70' : file === aiGeneratedCVName ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)]/80' : 'border-[var(--color-primary-bg)] hover:border-[var(--color-primary)] bg-gradient-to-r from-[var(--color-primary-bg)]/70 to-[var(--color-primary-strong)]/10'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${file === aiGeneratedCVName ? 'theme-btn-primary' : 'bg-[var(--color-primary-bg)] text-[var(--color-primary)]'}`}>
                    {isGeneratingCV ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--color-primary-strong)]">
                      {isGeneratingCV ? 'Drafting Custom CV...' : 'Auto-Generate AI CV'}
                    </p>
                    <p className="text-xs font-medium text-[var(--color-primary)]/70 mt-0.5">Built instantly from your profile data</p>
                  </div>
                </div>
                {file === aiGeneratedCVName && !isGeneratingCV && <CheckCircle2 className="w-6 h-6 text-[var(--color-primary)] animate-in zoom-in" />}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold theme-text mb-1">Cover Letter</h3>
              <p className="text-sm font-medium theme-muted">Stand out. Have our AI ghostwrite a highly-targeted letter for this specific role.</p>
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <select 
                  value={formData.clTone} 
                  onChange={(e) => setFormData({...formData, clTone: e.target.value})} 
                  className="p-2.5 bg-[var(--color-surface-alt)] border theme-border rounded-xl outline-none text-sm font-medium theme-text flex-1 focus:ring-2 focus:ring-[var(--color-primary)] focus:bg-[var(--color-surface)] transition-all"
                >
                  <option value="Professional">Professional Tone</option>
                  <option value="Confident & Aggressive">Confident & Aggressive</option>
                  <option value="Enthusiastic & Passionate">Enthusiastic</option>
                  <option value="Highly Technical">Highly Technical</option>
                </select>
                
                <button 
                  onClick={handleGenerateCoverLetter}
                  disabled={isGeneratingCL}
                  className="px-5 py-2.5 theme-btn-primary rounded-xl text-sm font-bold hover:bg-[var(--color-primary-strong)] transition-all flex items-center justify-center gap-2 disabled:opacity-70 shrink-0 shadow-md active:scale-95"
                >
                  {isGeneratingCL ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                  {isGeneratingCL ? 'Drafting...' : 'Generate with AI'}
                </button>
              </div>

              <textarea 
                rows={8} 
                placeholder="Your cover letter will appear here..."
                value={formData.coverLetter} 
                onChange={(e) => setFormData({...formData, coverLetter: e.target.value})} 
                className="w-full p-4 bg-[var(--color-surface-alt)] border theme-border rounded-xl focus:bg-[var(--color-surface)] focus:ring-2 focus:ring-[var(--color-primary)] outline-none transition-all text-sm font-medium theme-text resize-none custom-scrollbar leading-relaxed shadow-inner" 
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold theme-text mb-1">Screening Questions</h3>
              <p className="text-sm font-medium theme-muted">Requested by {job.company}.</p>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold theme-text mb-1.5">Target Salary Expectations</label>
                <input type="text" placeholder="e.g. $120,000 / year" value={formData.salaryExpectation} onChange={(e) => setFormData({...formData, salaryExpectation: e.target.value})} className="w-full p-3 bg-[var(--color-surface-alt)] border theme-border rounded-xl focus:bg-[var(--color-surface)] focus:ring-2 focus:ring-[var(--color-primary)] outline-none text-sm font-medium theme-text" />
              </div>
              <div>
                <label className="block text-xs font-bold theme-text mb-2">Preferred Work Model</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Remote', 'Hybrid', 'On-site'].map((model) => (
                    <div key={model} onClick={() => setFormData({...formData, workModel: model})} className={`p-2 rounded-lg border-2 cursor-pointer transition-all text-center ${formData.workModel === model ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)] text-[var(--color-primary-strong)] shadow-sm' : 'border theme-border hover:border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)]'}`}>
                      <span className="font-bold text-xs">{model}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold theme-text mb-1.5">Why this role? (Optional)</label>
                <textarea rows={2} value={formData.interestReason} onChange={(e) => setFormData({...formData, interestReason: e.target.value})} className="w-full p-3 bg-[var(--color-surface-alt)] border theme-border rounded-xl focus:bg-[var(--color-surface)] focus:ring-2 focus:ring-[var(--color-primary)] outline-none text-sm font-medium theme-text resize-none custom-scrollbar" />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold theme-text mb-1">Compliance & Logistics</h3>
              <p className="text-sm font-medium theme-muted">Legal working status and EEO.</p>
            </div>
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div onClick={() => setFormData({...formData, visa: 'yes'})} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.visa === 'yes' ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)] shadow-sm' : 'border theme-border hover:border-[var(--color-border)]'}`}>
                  <span className={`font-bold text-sm block mb-1 ${formData.visa === 'yes' ? 'text-[var(--color-primary-strong)]' : 'text-[var(--color-text)]'}`}>Need Visa</span>
                  <span className="text-[10px] theme-muted leading-tight block">Sponsorship required</span>
                </div>
                <div onClick={() => setFormData({...formData, visa: 'no'})} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.visa === 'no' ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)] shadow-sm' : 'border theme-border hover:border-[var(--color-border)]'}`}>
                  <span className={`font-bold text-sm block mb-1 ${formData.visa === 'no' ? 'text-[var(--color-primary-strong)]' : 'text-[var(--color-text)]'}`}>No Visa</span>
                  <span className="text-[10px] theme-muted leading-tight block">Legally authorized</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold theme-text mb-1.5">Gender (Optional)</label>
                  <select value={formData.eeoGender} onChange={(e) => setFormData({...formData, eeoGender: e.target.value})} className="w-full p-2.5 bg-[var(--color-surface-alt)] border theme-border rounded-xl outline-none text-xs font-medium focus:ring-2 focus:ring-[var(--color-primary)] focus:bg-[var(--color-surface)] transition-all">
                    <option value="">Select</option><option>Male</option><option>Female</option><option>Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold theme-text mb-1.5">Veteran (Optional)</label>
                  <select value={formData.eeoVeteran} onChange={(e) => setFormData({...formData, eeoVeteran: e.target.value})} className="w-full p-2.5 bg-[var(--color-surface-alt)] border theme-border rounded-xl outline-none text-xs font-medium focus:ring-2 focus:ring-[var(--color-primary)] focus:bg-[var(--color-surface)] transition-all">
                    <option value="">Select</option><option>Yes</option><option>No</option><option>Prefer not to say</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold theme-text mb-1">Review Application</h3>
              <p className="text-sm font-medium theme-muted">Please review your details before submitting.</p>
            </div>
            <div className="bg-[var(--color-surface-alt)] rounded-xl border theme-border overflow-hidden divide-y divide-[var(--color-border)]">
              <div className="p-3 flex items-center gap-3">
                <FileText className="w-4 h-4 theme-muted" />
                <div>
                  <p className="text-[10px] font-bold theme-muted uppercase tracking-wider">Resume Selection</p>
                  <p className="text-sm font-bold theme-text">{file || 'Not Attached'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3 theme-surface">
                <PenTool className="w-4 h-4 theme-muted" />
                <div>
                  <p className="text-[10px] font-bold theme-muted uppercase tracking-wider">Cover Letter</p>
                  <p className="text-sm font-bold theme-text">{formData.coverLetter ? `Attached (${formData.clTone})` : 'Not Attached'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3">
                <Building className="w-4 h-4 theme-muted" />
                <div>
                  <p className="text-[10px] font-bold theme-muted uppercase tracking-wider">Expectations</p>
                  <p className="text-sm font-bold theme-text">{formData.salaryExpectation || 'Any'} • {formData.workModel || 'Flexible'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3 theme-surface">
                <AlertCircle className="w-4 h-4 theme-muted" />
                <div>
                  <p className="text-[10px] font-bold theme-muted uppercase tracking-wider">Visa Required</p>
                  <p className="text-sm font-bold theme-text">{formData.visa === 'yes' ? 'Yes' : 'No'}</p>
                </div>
              </div>
            </div>
            
            {job.applicationMethod === 'EXTERNAL' && (
              <div className="theme-warning-bg p-3 rounded-lg border theme-warning flex gap-2">
                <ExternalLink className="w-4 h-4 text-[var(--color-warning)] shrink-0 mt-0.5" />
                <p className="text-xs font-semibold theme-warning">
                  Clicking submit will redirect you to {job.company}'s external application portal to finish the process.
                </p>
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-[var(--color-backdrop)] backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      {/* Sleek Centered Modal */}
      <div className="relative bg-[var(--color-surface)] text-[var(--color-text)] rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 border border-[var(--color-border)]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)] z-10 shrink-0">
          <div>
            <h2 className="text-base font-extrabold theme-text">{job.company}</h2>
            <p className="text-xs font-semibold theme-muted flex items-center gap-1.5">
              Applying for {job.title}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-[var(--color-muted)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)] rounded-full transition-colors">
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Sleek Horizontal Progress Bar */}
        {!isDone && (
          <div className="bg-[var(--color-surface-alt)] px-6 py-3 border-b border-[var(--color-border)] flex items-center gap-4 shrink-0">
            <div className="flex-1 flex gap-1.5">
              {STEPS.map(s => (
                <div key={s.id} className={`h-1.5 rounded-full flex-1 transition-all duration-300 ${step >= s.id ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />
              ))}
            </div>
            <span className="text-[10px] font-extrabold theme-muted uppercase tracking-wider whitespace-nowrap">
              Step {step} / {STEPS.length}
            </span>
          </div>
        )}

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:px-10 md:py-8 bg-[var(--color-surface)]">
          {renderStepContent()}
        </div>

        {/* Action Footer */}
        {!isDone && (
          <div className="p-5 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] flex justify-between items-center shrink-0">
            <button onClick={handleSaveDraft} className="text-xs font-bold theme-muted hover:text-[var(--color-text)] flex items-center gap-1.5 transition-colors">
              <Save className="w-4 h-4" /> 
              {isSaved ? <span className="text-[var(--color-success)]">Saved</span> : 'Save Draft'}
            </button>
            
            <div className="flex gap-3">
              {step > 1 && (
                <button onClick={() => setStep(step - 1)} className="px-5 py-2 border border-[var(--color-border)] text-[var(--color-text)] text-sm font-bold rounded-xl hover:bg-[var(--color-surface)] shadow-sm transition-colors active:scale-95">
                  Back
                </button>
              )}
              
              {step < 5 ? (
                <button onClick={() => setStep(step + 1)} disabled={step === 1 && !file} className="px-6 py-2 bg-[var(--color-primary)] text-[var(--color-surface)] text-sm font-bold rounded-xl shadow-md hover:bg-[var(--color-primary-strong)] disabled:opacity-50 transition-all flex items-center gap-1.5 active:scale-95">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleSubmit} disabled={isSubmitting} className="px-6 py-2 bg-[var(--color-primary)] text-[var(--color-surface)] text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] disabled:opacity-70 transition-all flex items-center gap-1.5 active:scale-95">
                  {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting</> : <><Send className="w-4 h-4" /> Submit</>}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}