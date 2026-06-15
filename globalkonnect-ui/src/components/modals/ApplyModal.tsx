import React, { useState, useEffect } from 'react';
import { 
  X, UploadCloud, Sparkles, ChevronRight, Send, Check, 
  Briefcase, FileText, Globe, AlertCircle, Save, CheckCircle2,
  FileCheck2, Loader2, Link, Code, Building, ShieldCheck
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

interface JobData {
  company: string;
  title: string;
  location?: string;
  salary?: string;
  [key: string]: any;
}

interface ApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: JobData | null;
}

const STEPS = [
  { id: 1, title: 'Resume' },
  { id: 2, title: 'Experience' },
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

  // Simulated Form State
  const [file, setFile] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [formData, setFormData] = useState({
    linkedin: '', github: '', portfolio: '', 
    salaryExpectation: '', workModel: '', interestReason: '',
    visa: '', notice: '', eeoGender: '', eeoVeteran: ''
  });

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setFile(null);
      setIsDone(false);
      setFormData({ 
        linkedin: '', github: '', portfolio: '', 
        salaryExpectation: '', workModel: '', interestReason: '',
        visa: '', notice: '', eeoGender: '', eeoVeteran: '' 
      });
    }
  }, [isOpen]);

  if (!isOpen || !job) return null;

  // --- Handlers ---
  const handleFileUpload = () => {
    setIsParsing(true);
    setTimeout(() => {
      setFile('Justus_Onyiego_CV_2026.pdf');
      setIsParsing(false);
      setFormData(prev => ({
        ...prev,
        linkedin: 'linkedin.com/in/justus-onyiego',
        github: 'github.com/justus-dev'
      }));
    }, 1500);
  };

  const handleSaveDraft = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsDone(true);
      setTimeout(() => onClose(), 2000);
    }, 1500);
  };

  // --- Step Content ---
  const renderStepContent = () => {
    if (isDone) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center animate-in zoom-in duration-500">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-5 shadow-inner ring-4 ring-emerald-50">
            <Check className="w-10 h-10" strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">Application Sent!</h3>
          <p className="text-slate-500 mt-2 max-w-xs text-sm">
            Your profile is a 98% match. Keep an eye on your inbox for next steps.
          </p>
        </div>
      );
    }

    switch (step) {
      case 1:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Upload your Resume</h3>
              <p className="text-sm font-medium text-slate-500">We'll auto-fill the rest of your application.</p>
            </div>

            {!file ? (
              <div 
                onClick={!isParsing ? handleFileUpload : undefined}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all ${isParsing ? 'border-indigo-300 bg-indigo-50 cursor-wait' : 'border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-400 cursor-pointer group'}`}
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-3" />
                    <p className="text-sm font-bold text-indigo-900">Parsing document...</p>
                  </>
                ) : (
                  <>
                    <div className="w-14 h-14 bg-white shadow-sm rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <UploadCloud className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="text-sm font-bold text-slate-700">Click or drag & drop</p>
                    <p className="text-xs font-medium text-slate-500 mt-1">PDF, DOCX up to 10MB</p>
                  </>
                )}
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex justify-between items-center animate-in zoom-in-95">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center">
                    <FileCheck2 className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-900">{file}</p>
                    <p className="text-xs font-semibold text-emerald-700/70 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Parsed successfully
                    </p>
                  </div>
                </div>
                <button onClick={() => setFile(null)} className="text-xs font-bold text-emerald-700 hover:text-emerald-900">Replace</button>
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Professional Links</h3>
              <p className="text-sm font-medium text-slate-500">Extracted from your resume. Please verify.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Link className="w-3.5 h-3.5 text-blue-600" /> LinkedIn</label>
                <input type="text" value={formData.linkedin} onChange={(e) => setFormData({...formData, linkedin: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Code className="w-3.5 h-3.5 text-slate-900" /> GitHub</label>
                <input type="text" value={formData.github} onChange={(e) => setFormData({...formData, github: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-emerald-600" /> Portfolio</label>
                <input type="text" placeholder="https://" value={formData.portfolio} onChange={(e) => setFormData({...formData, portfolio: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Screening Questions</h3>
              <p className="text-sm font-medium text-slate-500">Requested by {job.company}.</p>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Salary Expectations</label>
                <input type="text" placeholder="e.g. £90,000 / year" value={formData.salaryExpectation} onChange={(e) => setFormData({...formData, salaryExpectation: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-900" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Preferred Work Model</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Remote', 'Hybrid', 'On-site'].map((model) => (
                    <div key={model} onClick={() => setFormData({...formData, workModel: model})} className={`p-2 rounded-lg border-2 cursor-pointer transition-all text-center ${formData.workModel === model ? 'border-blue-600 bg-blue-50 text-blue-900' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-600'}`}>
                      <span className="font-bold text-xs">{model}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Why this role? (Optional)</label>
                <textarea rows={2} value={formData.interestReason} onChange={(e) => setFormData({...formData, interestReason: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-900 resize-none custom-scrollbar" />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Compliance & Logistics</h3>
              <p className="text-sm font-medium text-slate-500">Legal working status and EEO.</p>
            </div>
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div onClick={() => setFormData({...formData, visa: 'yes'})} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.visa === 'yes' ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}>
                  <span className={`font-bold text-sm block mb-1 ${formData.visa === 'yes' ? 'text-blue-900' : 'text-slate-700'}`}>Need Visa</span>
                  <span className="text-[10px] text-slate-500 leading-tight block">Sponsorship required</span>
                </div>
                <div onClick={() => setFormData({...formData, visa: 'no'})} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.visa === 'no' ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}>
                  <span className={`font-bold text-sm block mb-1 ${formData.visa === 'no' ? 'text-blue-900' : 'text-slate-700'}`}>No Visa</span>
                  <span className="text-[10px] text-slate-500 leading-tight block">Legally authorized</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Gender (Optional)</label>
                  <select value={formData.eeoGender} onChange={(e) => setFormData({...formData, eeoGender: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-medium">
                    <option value="">Select</option><option>Male</option><option>Female</option><option>Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Veteran (Optional)</label>
                  <select value={formData.eeoVeteran} onChange={(e) => setFormData({...formData, eeoVeteran: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-medium">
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
              <h3 className="text-lg font-extrabold text-slate-900 mb-1">Review Application</h3>
              <p className="text-sm font-medium text-slate-500">Please review your details.</p>
            </div>
            <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              <div className="p-3 flex items-center gap-3">
                <FileText className="w-4 h-4 text-slate-400" />
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Resume</p>
                  <p className="text-sm font-bold text-slate-900">{file || 'Missing'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3 bg-white">
                <Globe className="w-4 h-4 text-slate-400" />
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Links</p>
                  <p className="text-sm font-bold text-slate-900">{formData.linkedin || 'None'} • {formData.github || 'None'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3">
                <Building className="w-4 h-4 text-slate-400" />
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Expectations</p>
                  <p className="text-sm font-bold text-slate-900">{formData.salaryExpectation || 'Any'} • {formData.workModel || 'Flexible'}</p>
                </div>
              </div>
              <div className="p-3 flex items-center gap-3 bg-white">
                <AlertCircle className="w-4 h-4 text-slate-400" />
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Visa Required</p>
                  <p className="text-sm font-bold text-slate-900">{formData.visa === 'yes' ? 'Yes' : 'No'}</p>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      {/* Sleek Centered Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white z-10 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">{job.company}</h2>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              Applying for {job.title}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sleek Horizontal Progress Bar */}
        {!isDone && (
          <div className="bg-slate-50/50 px-6 py-3 border-b border-slate-100 flex items-center gap-4 shrink-0">
            <div className="flex-1 flex gap-1.5">
              {STEPS.map(s => (
                <div key={s.id} className={`h-1.5 rounded-full flex-1 transition-all duration-300 ${step >= s.id ? 'bg-blue-600' : 'bg-slate-200'}`} />
              ))}
            </div>
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider whitespace-nowrap">
              Step {step} / {STEPS.length}
            </span>
          </div>
        )}

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:px-10 md:py-8">
          {renderStepContent()}
        </div>

        {/* Action Footer */}
        {!isDone && (
          <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
            <button onClick={handleSaveDraft} className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 transition-colors">
              <Save className="w-4 h-4" /> 
              {isSaved ? <span className="text-emerald-600">Saved</span> : 'Save Draft'}
            </button>
            
            <div className="flex gap-3">
              {step > 1 && (
                <button onClick={() => setStep(step - 1)} className="px-5 py-2 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-white shadow-sm transition-colors">
                  Back
                </button>
              )}
              
              {step < 5 ? (
                <button onClick={() => setStep(step + 1)} disabled={step === 1 && !file} className="px-6 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center gap-1.5">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleSubmit} disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] disabled:opacity-70 transition-all flex items-center gap-1.5 active:scale-95">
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