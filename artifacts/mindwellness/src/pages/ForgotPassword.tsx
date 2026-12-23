import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { OTPInput } from "input-otp";
import { Leaf, Eye, EyeOff, Mail, Lock, AlertCircle, Loader2, CheckCircle2, KeyRound, ArrowRight, ShieldCheck, Check } from "lucide-react";
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [accountLocked, setAccountLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState(0); // 0: Email, 1: OTP & Password
  const [resendTimer, setResendTimer] = useState(0);
  const [, setLocation] = useLocation();

  // Handle countdown for resend OTP
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const hasRequiredLength = newPassword.length >= 9;
  const hasLetterAndNumber = /(?=.*[A-Za-z])(?=.*\d)/.test(newPassword);
  const hasSpecialCharacter = /[^A-Za-z0-9\s]/.test(newPassword);
  const passwordValid = hasRequiredLength && hasLetterAndNumber && hasSpecialCharacter;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!emailRegex.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      const developmentNote = typeof data.developmentCode === "string"
        ? ` Reset code: ${data.developmentCode}. This code is shown only on your local development server.`
        : "";
      setInfo(`${data.message}${developmentNote}`);
      setStep(1);
      setResendTimer(60);
      setIsSubmitting(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not send reset code. Please try again.";
      setError(message);
      setIsSubmitting(false);
    }
  };


  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (otp.length !== 4) {
      setError("Please enter the 4-digit code sent to your email.");
      return;
    }
    if (!passwordValid) {
      setError("Password must be at least 9 characters and include a letter, a number, and a special character.");
      return;
    }
    if (!passwordsMatch) {
      setError("Passwords don't match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const locked = typeof data.lockedUntil === "number" && data.lockedUntil > Date.now();
      setSuccessMessage("Password updated successfully. Sign in with your new password.");
      setAccountLocked(locked);
      setSuccess(true);
      if (!locked) setTimeout(() => setLocation("/login?passwordReset=1"), 1800);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid code or request. Please try again.";
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-background to-sky-50 flex flex-col items-center justify-center p-4">
      <Link href="/" className="flex items-center gap-2 mb-6 group hover:opacity-80 transition-opacity">
        <div className="bg-primary/10 p-2 rounded-full">
          <Leaf className="w-5 h-5 text-primary" />
        </div>
        <span className="font-display font-medium text-2xl tracking-wide">
          MindWellness <sup className="text-sm text-primary font-sans ml-1">(MW)</sup>
        </span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-black/5"
      >
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
            {step === 0 ? <KeyRound className="w-6 h-6 text-white" strokeWidth={2.3} /> : <ShieldCheck className="w-6 h-6 text-white" strokeWidth={2.3} />}
          </div>
        </div>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-display font-medium text-foreground mb-1.5">Reset Password</h1>
          <p className="text-muted-foreground text-sm">Enter your email and choose a new password.</p>
        </div>

        <div role="note" className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p><strong>Security notice:</strong> Three successful password resets within 24 hours will lock sign-in and further resets for 24 hours.</p>
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-100 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-blue-600" />
              </div>
              <p className="font-semibold text-foreground mb-1">{successMessage || "Password updated!"}</p>
              <p className="text-sm text-muted-foreground">
                {accountLocked ? "You can sign in again after the 24-hour lock expires." : "Redirecting you to sign in…"}
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={step === 0 ? handleSendOtp : handleResetPassword}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-rose-50 text-rose-700 text-sm p-3.5 rounded-xl flex items-start gap-2 border border-rose-200"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </motion.div>
              )}

              {info && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-blue-50 text-blue-700 text-sm p-3.5 rounded-xl flex items-start gap-2 border border-blue-200"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed break-words">{info}</p>
                </motion.div>
              )}

              {step === 0 ? (
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-foreground text-sm font-medium">Account email</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="bg-background/60 rounded-xl pl-10 pr-4 h-12 text-base"
                    />
                  </div>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-foreground text-sm font-medium text-center block">Enter 4-digit code</Label>
                    <div className="flex justify-center">
                      <OTPInput
                        maxLength={4}
                        value={otp}
                        onChange={setOtp}
                        render={({ slots }) => (
                          <div className="flex gap-2">
                            {slots.map((slot, idx) => (
                              <div 
                                key={idx} 
                                className={`w-12 h-14 border-2 rounded-xl flex items-center justify-center text-xl font-bold transition-all ${
                                  slot.isActive ? "border-primary ring-2 ring-primary/20" : "border-slate-200"
                                }`}
                              >
                                {slot.char}
                                {slot.hasFakeCaret && (
                                  <div className="w-0.5 h-6 bg-primary animate-pulse" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={handleSendOtp}
                      className="text-xs font-medium text-primary hover:text-primary/80 disabled:text-muted-foreground transition-colors"
                    >
                      {resendTimer > 0 
                        ? `Resend code in ${resendTimer}s` 
                        : "Didn't receive a code? Resend"}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="newPassword" className="text-foreground text-sm font-medium">New password</Label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <Input
                        id="newPassword"
                        type={showPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="9+ characters with letters, numbers, and a symbol"
                        required
                        className="bg-background/60 rounded-xl pl-10 pr-11 h-12 text-base"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword" className="text-foreground text-sm font-medium">Confirm new password</Label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        required
                        className="bg-background/60 rounded-xl pl-10 pr-4 h-12 text-base"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  
                  {/* Strength indicators */}
                  {(newPassword.length > 0) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[10px] font-bold uppercase tracking-wider">
                      <span className={`flex items-center gap-1 ${hasRequiredLength ? "text-blue-600" : "text-muted-foreground"}`}>
                        <Check className="h-3 w-3" /> 9+ characters
                      </span>
                      <span className={`flex items-center gap-1 ${hasLetterAndNumber ? "text-blue-600" : "text-muted-foreground"}`}>
                        <Check className="h-3 w-3" /> Letter and number
                      </span>
                      <span className={`flex items-center gap-1 ${hasSpecialCharacter ? "text-blue-600" : "text-muted-foreground"}`}>
                        <Check className="h-3 w-3" /> Special character
                      </span>
                      <span className={`flex items-center gap-1 ${passwordsMatch ? "text-blue-600" : "text-muted-foreground"}`}>
                        <Check className="w-3 h-3" /> Matches
                      </span>
                    </div>
                  )}
                </motion.div>
              )}

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold rounded-xl shadow-md hover:shadow-lg transition-all mt-2"
                disabled={isSubmitting}
              >
                {step === 0 ? (
                  isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Sending…
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Send Reset Code <ArrowRight className="w-4 h-4" />
                    </span>
                  )
                ) : (
                  isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Updating…
                    </span>
                  ) : "Update Password"
                )}
              </Button>
              
              {step === 1 && (
                <button 
                  type="button" 
                  onClick={() => {
                    setStep(0);
                    setOtp("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setShowPassword(false);
                    setShowConfirmPassword(false);
                    setError("");
                    setInfo("");
                  }}
                  className="w-full text-center text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  Use a different email
                </button>
              )}
            </motion.form>
          )}
        </AnimatePresence>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Remembered it?{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Back to sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
