import { useState, useRef } from "react";
import api from "../utils/axios";
import { useNavigate } from "react-router-dom";
 
export default function VerifyEmail() {
  const navigate = useNavigate();
  const email = localStorage.getItem("verify_email") || "";
  const onVerified = () => navigate("/home");

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);
  const inputs = useRef([]);
 
  // Handle each digit box
  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...code];
    next[i] = val;
    setCode(next);
    setError("");
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };
 
  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !code[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };
 
  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setCode(pasted.split(""));
      inputs.current[5]?.focus();
    }
  };
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    const fullCode = code.join("");
    if (fullCode.length < 6) {
      setError("Please enter the full 6-digit code.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/api/v1/auth/email/verify", {
        code: fullCode,
      });
      onVerified?.(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Invalid or expired code. Try again."
      );
    } finally {
      setLoading(false);
    }
  };
 
  const handleResend = async () => {
    try {
      await api.post("/api/v1/auth/email/request-verification");
      setResent(true);
      setTimeout(() => setResent(false), 4000);
    } catch {
      setError("Could not resend code. Please try again.");
    }
  };
 
  const filled = code.join("").length === 6;
 
  return (
    <div className="min-h-screen bg-[#17212b] flex items-center justify-center p-4">
      {/* Background dot grid */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }}
      />
 
      <div className="relative w-full max-w-sm">
        {/* Card glow border */}
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-b from-violet-500/10 to-transparent pointer-events-none" />
 
        <div className="relative bg-[#1c1c2e] border border-white/5 rounded-2xl p-8 shadow-2xl shadow-black/50 flex flex-col items-center gap-6">
 
          {/* Icon */}
          <div className="relative flex items-center justify-center w-20 h-20">
            <div className="absolute inset-0 rounded-full bg-violet-600/20 blur-xl animate-pulse" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-violet-600 to-violet-800 flex items-center justify-center shadow-2xl shadow-violet-900/60">
              {/* Envelope icon */}
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <rect x="4" y="8" width="28" height="20" rx="3" fill="white" fillOpacity="0.95"/>
                <path d="M4 11l14 9 14-9" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
 
          {/* Title */}
          <div className="text-center">
            <h1 className="text-white text-2xl font-bold tracking-tight">Check your email</h1>
            <p className="text-gray-400 text-sm mt-2 leading-relaxed">
              We sent a 6-digit code to
              {email && (
                <span className="text-violet-400 font-medium"> {email}</span>
              )}
              . Enter it below to verify your account.
            </p>
          </div>
 
          {/* 6-digit input */}
          <form onSubmit={handleSubmit} className="w-full flex flex-col items-center gap-5">
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {code.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (inputs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className={`w-11 h-14 text-center text-xl font-bold bg-transparent border rounded-xl text-white outline-none transition-all duration-200
                    ${digit
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-gray-600 focus:border-violet-500"
                    }`}
                />
              ))}
            </div>
 
            {/* Error */}
            {error && (
              <p className="text-red-400 text-xs text-center bg-red-500/10 border border-red-500/20 rounded-lg py-2 px-3 w-full">
                {error}
              </p>
            )}
 
            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !filled}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all duration-200 text-sm tracking-wide shadow-lg shadow-violet-900/30"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Verifying…
                </span>
              ) : (
                "Verify Email"
              )}
            </button>
 
            {/* Resend */}
            <p className="text-center text-gray-500 text-xs">
              Didn't receive it?{" "}
              {resent ? (
                <span className="text-green-400 font-medium">Code sent!</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
                >
                  Resend code
                </button>
              )}
            </p>
          </form>
 
        </div>
 
        <p className="text-center text-gray-600 text-xs mt-4">
          TextMe © {new Date().getFullYear()} — Secure Messaging
        </p>
      </div>
    </div>
  );
}