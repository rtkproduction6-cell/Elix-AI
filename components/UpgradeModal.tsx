
import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';

interface UpgradeModalProps {
  user: UserProfile;
  onUpgradeSuccess: () => void;
  onClose: () => void;
}

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', icon: 'https://cdn.iconscout.com/icon/free/png-256/free-google-pay-2038779-1721670.png' },
  { id: 'phonepe', name: 'PhonePe', icon: 'https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/phonepe-logo-icon.png' },
  { id: 'paytm', name: 'Paytm', icon: 'https://static-00.iconduck.com/assets.00/paytm-icon-2048x2048-atp2h1p9.png' },
  { id: 'bhim', name: 'BHIM UPI', icon: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/BHIM_Logo.png/640px-BHIM_Logo.png' },
  { id: 'amazon', name: 'Amazon Pay', icon: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/1024px-Amazon_logo.svg.png' },
  { id: 'cred', name: 'CRED Pay', icon: 'https://upload.wikimedia.org/wikipedia/en/7/7c/Cred_logo.png' }
];

const UpgradeModal: React.FC<UpgradeModalProps> = ({ user, onUpgradeSuccess, onClose }) => {
  const [step, setStep] = useState<'plans' | 'payment' | 'processing' | 'success'>('plans');
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | null>(null);
  const [upiMethod, setUpiMethod] = useState<'app' | 'id' | 'qr'>('app');
  const [upiId, setUpiId] = useState('');
  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [timer, setTimer] = useState(300); // 5 minutes
  const [processingState, setProcessingState] = useState(0);

  const price = selectedPlan === 'monthly' ? '₹25' : '₹250';
  const numericPrice = selectedPlan === 'monthly' ? '25' : '250';

  useEffect(() => {
    let interval: any;
    if (step === 'payment' && upiMethod === 'qr') {
      interval = setInterval(() => {
        setTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, upiMethod]);

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePaymentSubmit = () => {
    setStep('processing');
    const steps = [
      "Initializing Secure Tunnel...",
      "Requesting Merchant Handshake...",
      "Waiting for Bank Confirmation...",
      "Verifying Neural Signature...",
      "Finalizing Pro Entitlements..."
    ];
    
    let current = 0;
    const interval = setInterval(() => {
      setProcessingState(current);
      current++;
      if (current >= steps.length) {
        clearInterval(interval);
        setTimeout(() => {
          setStep('success');
          setTimeout(onUpgradeSuccess, 2500);
        }, 800);
      }
    }, 1200);
  };

  const stepsText = [
    "Initializing Secure Tunnel...",
    "Requesting Merchant Handshake...",
    "Waiting for Bank Confirmation...",
    "Verifying Neural Signature...",
    "Finalizing Pro Entitlements..."
  ];

  return (
    <div className="fixed inset-0 z-[160] bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-4 fade-in font-sans">
      <div className="bg-slate-900 border border-white/5 w-full max-w-2xl max-h-[90vh] rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden relative scale-in">
        
        {/* Animated Background Mesh */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#3b82f6_0%,transparent_50%)] blur-[120px]"></div>
        </div>

        {step !== 'success' && (
          <button onClick={onClose} className="absolute top-8 right-8 w-12 h-12 rounded-2xl bg-slate-800/50 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all z-20 border border-white/5">
            <i className="fas fa-times text-lg"></i>
          </button>
        )}

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10 relative z-10">
          {step === 'plans' && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-500">
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-blue-500/20 rotate-3">
                  <i className="fas fa-crown text-white text-4xl"></i>
                </div>
                <h2 className="text-4xl font-black text-white tracking-tight mb-3">Elevate to Elix Pro</h2>
                <p className="text-slate-400 max-w-sm mx-auto text-base leading-relaxed">
                  Join the elite tier of creators using the world's most advanced reasoning engine.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button 
                  onClick={() => setSelectedPlan('monthly')}
                  className={`p-8 rounded-[2.5rem] border-2 text-left transition-all relative overflow-hidden group ${selectedPlan === 'monthly' ? 'bg-blue-600/10 border-blue-500 shadow-2xl' : 'bg-slate-800/30 border-white/5 hover:border-white/10'}`}
                >
                  <div className="mb-4">
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest bg-blue-500/10 px-4 py-1.5 rounded-full border border-blue-500/20">Monthly access</span>
                  </div>
                  <div className="flex items-baseline space-x-1 mb-2">
                    <span className="text-4xl font-black text-white">₹25</span>
                    <span className="text-slate-500 text-sm font-bold">/mo</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium leading-relaxed">Ultimate flexibility. Full features, no long-term commitment.</p>
                  {selectedPlan === 'monthly' && <div className="absolute top-6 right-6 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs shadow-lg"><i className="fas fa-check"></i></div>}
                </button>

                <button 
                  onClick={() => setSelectedPlan('yearly')}
                  className={`p-8 rounded-[2.5rem] border-2 text-left transition-all relative overflow-hidden group ${selectedPlan === 'yearly' ? 'bg-indigo-600/10 border-indigo-500 shadow-2xl' : 'bg-slate-800/30 border-white/5 hover:border-white/10'}`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-4 py-1.5 rounded-full border border-indigo-500/20">Annual pass</span>
                    <span className="text-[10px] font-black text-white bg-emerald-500 px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">Save ₹50</span>
                  </div>
                  <div className="flex items-baseline space-x-1 mb-2">
                    <span className="text-4xl font-black text-white">₹250</span>
                    <span className="text-slate-500 text-sm font-bold">/yr</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium leading-relaxed">The power-user's choice. Secure your creative future today.</p>
                  {selectedPlan === 'yearly' && <div className="absolute top-6 right-6 w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs shadow-lg"><i className="fas fa-check"></i></div>}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-white/5 p-8 rounded-[2rem] border border-white/5">
                {[
                  "Ultra-HD 4K Visuals", "Unlimited Video", "Custom AI Agents", "Web Architect Pro", "Google Search Pro", "Priority Support"
                ].map(feature => (
                  <div key={feature} className="flex items-center space-x-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 text-[8px] border border-emerald-500/20"><i className="fas fa-check"></i></div>
                    <span className="text-xs text-slate-300 font-semibold">{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setStep('payment')}
                className="w-full py-6 bg-white text-slate-950 rounded-3xl font-black uppercase tracking-[0.25em] hover:bg-slate-100 transition-all shadow-2xl active:scale-[0.98] transform"
              >
                Proceed to Checkout
              </button>
            </div>
          )}

          {step === 'payment' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-4">
                  <button onClick={() => setStep('plans')} className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-all"><i className="fas fa-arrow-left text-xs"></i></button>
                  <h2 className="text-3xl font-black text-white tracking-tight">Secure Payment</h2>
                </div>
                <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
                  <i className="fas fa-shield-check text-emerald-500 text-xs"></i>
                  <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">PCI DSS Verified</span>
                </div>
              </div>

              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-4 custom-scrollbar">
                <button 
                  onClick={() => setPaymentMethod('upi')}
                  className={`w-full p-8 rounded-[2.5rem] border-2 flex items-center justify-between transition-all ${paymentMethod === 'upi' ? 'bg-blue-600/10 border-blue-500 shadow-2xl' : 'bg-slate-800/30 border-white/5 hover:border-white/10'}`}
                >
                  <div className="flex items-center space-x-6">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center overflow-hidden p-3 shadow-xl">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/BHIM_Logo.png/640px-BHIM_Logo.png" alt="UPI" className="w-full h-full object-contain" />
                    </div>
                    <div className="text-left">
                      <p className="text-lg font-black text-white uppercase tracking-widest mb-1">UPI Payment</p>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Fast & Secure Neural Transfer</p>
                    </div>
                  </div>
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${paymentMethod === 'upi' ? 'border-blue-500 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'border-slate-700'}`}>
                    {paymentMethod === 'upi' && <i className="fas fa-check text-white text-xs"></i>}
                  </div>
                </button>

                <button disabled className="w-full p-8 rounded-[2.5rem] border border-white/5 bg-slate-900/50 flex items-center justify-between opacity-40 cursor-not-allowed grayscale">
                  <div className="flex items-center space-x-6">
                    <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center text-slate-600 shadow-inner">
                      <i className="fas fa-credit-card text-2xl"></i>
                    </div>
                    <div className="text-left">
                      <p className="text-lg font-black text-slate-400 uppercase tracking-widest mb-1">Credit / Debit Card</p>
                      <p className="text-xs text-slate-600 font-bold uppercase tracking-tighter">Maintenance in progress</p>
                    </div>
                  </div>
                </button>
              </div>

              {paymentMethod === 'upi' && (
                <div className="p-10 bg-slate-950/50 rounded-[3rem] border border-white/5 animate-in zoom-in-95 duration-500 shadow-inner shadow-black/40">
                  <div className="flex bg-slate-900/80 p-1.5 rounded-2xl border border-white/5 mb-10">
                    {(['app', 'id', 'qr'] as const).map(m => (
                      <button 
                        key={m}
                        onClick={() => setUpiMethod(m)}
                        className={`flex-1 py-3 rounded-xl text-[11px] font-black uppercase tracking-[0.15em] transition-all ${upiMethod === m ? 'bg-blue-600 text-white shadow-2xl' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        {m === 'app' ? 'Select App' : m === 'id' ? 'VPA Address' : 'QR Scan'}
                      </button>
                    ))}
                  </div>

                  {upiMethod === 'app' && (
                    <div className="grid grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar py-1">
                      {UPI_APPS.map(app => (
                        <button 
                          key={app.id}
                          onClick={() => setSelectedApp(app.id)}
                          className={`flex flex-col items-center p-8 rounded-[2rem] border transition-all ${selectedApp === app.id ? 'bg-blue-600/10 border-blue-500 shadow-xl' : 'bg-slate-800/40 border-white/5 hover:border-white/10'}`}
                        >
                          <img src={app.icon} alt={app.name} className="w-12 h-12 object-contain mb-4 transform group-hover:scale-110 transition-transform" />
                          <span className="text-[11px] font-black uppercase tracking-widest text-white/80">{app.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {upiMethod === 'id' && (
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest ml-4 flex items-center">
                          <i className="fas fa-at mr-2 opacity-50"></i>Virtual Payment Address
                        </label>
                        <input 
                          type="text" 
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@okaxis"
                          className="w-full bg-slate-900 border border-white/10 rounded-[1.5rem] px-8 py-5 text-white placeholder-slate-600 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all shadow-inner"
                        />
                      </div>
                      <div className="flex items-center space-x-3 bg-blue-500/5 px-6 py-4 rounded-2xl border border-blue-500/10">
                        <i className="fas fa-info-circle text-blue-500 text-xs"></i>
                        <p className="text-[10px] text-blue-400 font-bold uppercase leading-relaxed">A collect request will be sent to your UPI app.</p>
                      </div>
                    </div>
                  )}

                  {upiMethod === 'qr' && (
                    <div className="flex flex-col items-center py-6">
                      <div className="relative group">
                        <div className="absolute -inset-4 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-[3rem] blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                        <div className="w-56 h-56 bg-white rounded-[2.5rem] p-6 shadow-2xl relative z-10 border-8 border-slate-900 overflow-hidden">
                          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=elixai@icici&pn=ElixAI&am=${numericPrice}&cu=INR&tr=ELIX${Date.now()}`} alt="QR" className="w-full h-full" />
                        </div>
                      </div>
                      <div className="mt-8 flex flex-col items-center space-y-3">
                        <div className="flex items-center space-x-3 px-6 py-2 bg-slate-900 rounded-full border border-white/5">
                           <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                           <span className="text-[11px] font-mono text-white font-bold tracking-widest">{formatTimer(timer)} remaining</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">Scan with any UPI App</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-slate-800/40 p-10 rounded-[3rem] flex items-center justify-between border border-white/5 shadow-2xl mt-4">
                <div className="space-y-1">
                  <p className="text-[11px] text-slate-500 font-black uppercase tracking-widest">Billed Amount</p>
                  <p className="text-4xl font-black text-white tracking-tighter">{price}</p>
                </div>
                <button 
                  disabled={!paymentMethod || (paymentMethod === 'upi' && upiMethod === 'app' && !selectedApp) || (paymentMethod === 'upi' && upiMethod === 'id' && !upiId.includes('@'))}
                  onClick={handlePaymentSubmit}
                  className="px-12 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-[1.5rem] text-xs font-black uppercase tracking-widest transition-all shadow-[0_20px_40px_rgba(59,130,246,0.3)] active:scale-95 disabled:opacity-30 disabled:grayscale transform"
                >
                  Confirm & Pay
                </button>
              </div>
            </div>
          )}

          {step === 'processing' && (
            <div className="py-24 flex flex-col items-center justify-center space-y-12 animate-in zoom-in-95 duration-500">
              <div className="relative">
                <div className="w-40 h-40 border-2 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <i className="fas fa-shield-halved text-blue-500 text-4xl animate-pulse"></i>
                </div>
                <div className="absolute -top-4 -right-4 w-12 h-12 bg-slate-900 border border-white/5 rounded-full flex items-center justify-center text-blue-400 text-xs font-black shadow-2xl">
                   {Math.min(100, Math.floor((processingState + 1) * 20))}%
                </div>
              </div>
              <div className="text-center space-y-4">
                <h3 className="text-2xl font-black text-white tracking-tight uppercase tracking-[0.2em]">{stepsText[processingState]}</h3>
                <p className="text-slate-500 text-sm font-medium px-12 leading-relaxed italic">Synchronizing payment ledger with the Elix Neural Network. This usually takes 2-4 seconds.</p>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-24 flex flex-col items-center justify-center space-y-10 animate-in scale-in duration-700">
              <div className="w-40 h-40 bg-emerald-500 rounded-[3rem] flex items-center justify-center shadow-[0_0_60px_rgba(16,185,129,0.4)] relative transform rotate-12">
                <i className="fas fa-check text-white text-6xl"></i>
                <div className="absolute inset-0 bg-emerald-500 rounded-[3rem] animate-ping opacity-20"></div>
              </div>
              <div className="text-center space-y-4">
                <h3 className="text-4xl font-black text-white tracking-tight">Access Granted, {user.name}!</h3>
                <p className="text-slate-400 text-base font-medium px-12 leading-relaxed">
                   Neural handshake complete. Your account has been upgraded to **Elix Pro**. Redirecting to your high-performance dashboard...
                </p>
              </div>
              <div className="pt-4">
                 <div className="flex space-x-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce"></div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce delay-100"></div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce delay-200"></div>
                 </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`
        .scale-in { animation: scaleIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { 
          from { opacity: 0; transform: scale(0.9) translateY(40px); } 
          to { opacity: 1; transform: scale(1) translateY(0); } 
        }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default UpgradeModal;
