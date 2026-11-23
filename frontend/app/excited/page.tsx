"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ExcitedPage() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wantUpdates, setWantUpdates] = useState(false);
  
  // Dynamic form state
  const [formData, setFormData] = useState({
    college: "",
    name: "",
    district: "",
    contact: "",
  });

  // Dynamic counter state
  const [interestCount, setInterestCount] = useState(0);
  const [isLoadingCount, setIsLoadingCount] = useState(true);

  // Fetch initial count from backend / Google Sheets on mount
  useEffect(() => {
    const fetchInterestCount = async () => {
      try {
        // TODO: Replace with your actual API endpoint
        // const response = await fetch('/api/get-interest-count');
        // const data = await response.json();
        // setInterestCount(data.count);
        
        // Mock fetch delay
        setTimeout(() => {
          setInterestCount(1248);
          setIsLoadingCount(false);
        }, 600);
      } catch (error) {
        console.error("Failed to fetch interest count:", error);
        setIsLoadingCount(false);
      }
    };

    fetchInterestCount();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // TODO: Replace with your actual submission API / Google Form POST URL
      // await fetch('/api/submit-interest', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ ...formData, wantUpdates })
      // });
      
      // Mock submission delay
      await new Promise((resolve) => setTimeout(resolve, 1200));
      
      setIsSubmitting(false);
      setIsSubmitted(true);
      setInterestCount((prev) => prev + 1); // Optimistic UI update
    } catch (error) {
      console.error("Submission failed:", error);
      setIsSubmitting(false);
      alert("Something went wrong. Please try again.");
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: "TechXetra 2026",
      text: "I'm excited for TechXetra. Are you? Count yourself in!",
      url: "https://techxetra.in/excited", // Replace with your actual production URL
    };
    
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      alert("Link copied to clipboard!");
    }
  };

  return (
    // Added pt-28 sm:pt-32 to push content below the navbar
    <div className="min-h-screen bg-[#050a1c] text-[#EAF4FF] selection:bg-[#55DFFF] selection:text-[#050a1c] relative overflow-hidden flex flex-col items-center justify-center p-6 sm:p-12 pt-28 sm:pt-32 pb-20">
      {/* Background ambient glow */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#B3A4FF]/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#55DFFF]/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10 flex flex-col gap-8">
        
        {/* Header Section */}
        <header className="text-center space-y-4">
          <h1 className="font-roboto text-4xl sm:text-5xl font-extrabold uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#EAF4FF] to-[#8BEAFF]">
            Your Excitement. Our Reach.
          </h1>
          <p className="text-[#8FD8FF] text-sm sm:text-base max-w-lg mx-auto opacity-80">
            TechXetra is built by students, for students. Let us know you're excited and help us show the scale of student interest to the brands making this experience bigger.
          </p>
        </header>

        {/* Live Counter Card */}
        <div className="bg-[#0f172a]/60 backdrop-blur-md border border-[#55DFFF]/20 rounded-2xl p-6 text-center shadow-[0_0_30px_rgba(85,223,255,0.05)]">
          <div className="text-sm font-semibold uppercase tracking-widest text-[#B3A4FF] mb-2">
            Live Interest Tracker
          </div>
          <div className="h-[60px] sm:h-[72px] flex items-center justify-center">
            {isLoadingCount ? (
              <svg className="animate-spin h-8 w-8 text-[#55DFFF]/50" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <div className="text-5xl sm:text-6xl font-black text-[#55DFFF] drop-shadow-[0_0_15px_rgba(85,223,255,0.4)] font-pixel">
                {interestCount.toLocaleString()}
              </div>
            )}
          </div>
          <div className="text-xs text-[#8FD8FF]/60 mt-3 flex items-center justify-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#55DFFF] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#55DFFF]"></span>
            </span>
            Responses received (Unique student registrations)
          </div>
        </div>

        {/* Form or Success State */}
        {!isSubmitted ? (
          <form 
            onSubmit={handleSubmit}
            className="bg-[#0a1128]/80 backdrop-blur-xl border border-[#B3A4FF]/20 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-4">
              <div>
                <label htmlFor="college" className="block text-xs font-bold uppercase tracking-wider text-[#8BEAFF] mb-2">
                  College / Institution <span className="text-red-400">*</span>
                </label>
                <input
                  id="college"
                  type="text"
                  required
                  value={formData.college}
                  onChange={handleChange}
                  placeholder="e.g. Jorhat Institute of Science and Technology"
                  className="w-full bg-[#050a1c] border border-[#55DFFF]/30 rounded-lg px-4 py-3 text-[#EAF4FF] placeholder:text-[#EAF4FF]/30 focus:outline-none focus:border-[#55DFFF] focus:ring-1 focus:ring-[#55DFFF] transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-[#8BEAFF] mb-2">
                    Name <span className="text-[#EAF4FF]/40 text-[10px]">(Optional)</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="w-full bg-[#050a1c] border border-[#55DFFF]/30 rounded-lg px-4 py-3 text-[#EAF4FF] placeholder:text-[#EAF4FF]/30 focus:outline-none focus:border-[#55DFFF] focus:ring-1 focus:ring-[#55DFFF] transition-all"
                  />
                </div>
                <div>
                  <label htmlFor="district" className="block text-xs font-bold uppercase tracking-wider text-[#8BEAFF] mb-2">
                    District <span className="text-[#EAF4FF]/40 text-[10px]">(Optional)</span>
                  </label>
                  <input
                    id="district"
                    type="text"
                    value={formData.district}
                    onChange={handleChange}
                    placeholder="e.g. Jorhat, Sonitpur"
                    className="w-full bg-[#050a1c] border border-[#55DFFF]/30 rounded-lg px-4 py-3 text-[#EAF4FF] placeholder:text-[#EAF4FF]/30 focus:outline-none focus:border-[#55DFFF] focus:ring-1 focus:ring-[#55DFFF] transition-all"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer group mt-4">
                <div className="relative flex items-center justify-center mt-0.5">
                  <input
                    type="checkbox"
                    checked={wantUpdates}
                    onChange={(e) => setWantUpdates(e.target.checked)}
                    className="peer appearance-none w-5 h-5 border-2 border-[#55DFFF]/50 rounded bg-[#050a1c] checked:bg-[#55DFFF] checked:border-[#55DFFF] focus:outline-none transition-all cursor-pointer"
                  />
                  <svg className="absolute w-3 h-3 text-[#050a1c] pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-sm text-[#EAF4FF]/80 group-hover:text-[#EAF4FF] transition-colors">
                  Send me event updates and announcements
                </span>
              </label>

              {wantUpdates && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <label htmlFor="contact" className="block text-xs font-bold uppercase tracking-wider text-[#8BEAFF] mb-2">
                    Email or Phone Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="contact"
                    type="text"
                    required={wantUpdates}
                    value={formData.contact}
                    onChange={handleChange}
                    placeholder="contact@example.com or +91 9876543210"
                    className="w-full bg-[#050a1c] border border-[#B3A4FF]/50 rounded-lg px-4 py-3 text-[#EAF4FF] placeholder:text-[#EAF4FF]/30 focus:outline-none focus:border-[#B3A4FF] focus:ring-1 focus:ring-[#B3A4FF] transition-all"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full relative group overflow-hidden rounded-lg bg-[#55DFFF] text-[#050a1c] font-extrabold uppercase tracking-widest py-4 transition-all hover:bg-[#8BEAFF] active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-[#050a1c]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                "Count Me In"
              )}
              {/* Button Glint Effect */}
              <div className="absolute inset-0 -translate-x-[150%] bg-gradient-to-r from-transparent via-white/40 to-transparent group-hover:animate-[xb-glint_1.5s_ease-in-out_infinite]" style={{ transform: 'skewX(-20deg)' }} />
            </button>
            <p className="text-center text-[10px] text-[#8FD8FF]/50 uppercase tracking-widest">
              Data privacy secured • No public display of personal info
            </p>
          </form>
        ) : (
          <div className="bg-[#0a1128]/80 backdrop-blur-xl border border-[#55DFFF] rounded-2xl p-8 sm:p-12 text-center space-y-6 animate-in zoom-in-95 duration-500 shadow-[0_0_40px_rgba(85,223,255,0.15)]">
            <div className="mx-auto w-16 h-16 bg-[#55DFFF]/10 rounded-full flex items-center justify-center border border-[#55DFFF]/30 mb-4">
              <svg className="w-8 h-8 text-[#55DFFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            <h2 className="text-3xl font-black uppercase tracking-wide text-white">
              You're officially in!
            </h2>
            <p className="text-[#8FD8FF] max-w-md mx-auto">
              Your interest has been recorded. Help us multiply our impact by sharing this with your network.
            </p>
            
            <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={handleShare}
                className="flex items-center justify-center gap-2 bg-[#B3A4FF] text-[#050a1c] font-bold uppercase tracking-wider py-3 px-6 rounded-lg hover:bg-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Share the Hype
              </button>
              
              <Link 
                href="/" 
                className="flex items-center justify-center gap-2 bg-transparent border border-[#55DFFF]/30 text-[#EAF4FF] font-bold uppercase tracking-wider py-3 px-6 rounded-lg hover:bg-[#55DFFF]/10 hover:border-[#55DFFF] transition-colors"
              >
                Back to Home
              </Link>
            </div>

            <div className="mt-8 p-4 border border-dashed border-[#B3A4FF]/30 rounded-lg bg-[#050a1c]/50">
              <p className="text-xs text-[#B3A4FF] uppercase tracking-widest font-semibold mb-2">Ready-made Story Graphic</p>
              <div className="aspect-[9/16] max-w-[200px] mx-auto bg-gradient-to-br from-[#050a1c] to-[#0a1128] border border-[#55DFFF]/20 rounded-md flex flex-col items-center justify-center p-4 relative overflow-hidden group">
                <div className="absolute inset-0 bg-[#55DFFF]/5 group-hover:bg-[#55DFFF]/10 transition-colors cursor-pointer flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 font-bold text-xs uppercase tracking-wider transition-opacity text-[#55DFFF]">Download</span>
                </div>
                <span className="font-pixel text-4xl text-[#55DFFF] mb-2">{interestCount.toLocaleString()}</span>
                <span className="text-[10px] font-bold uppercase text-center text-[#EAF4FF] leading-tight">Students are excited for TechXetra</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}