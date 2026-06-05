import { useState, useRef } from "react";
import api from "../utils/axios";
import { useNavigate } from "react-router-dom";

function useTheme() {
  const dark = (localStorage.getItem("tm_theme") ?? "light") === "dark";
  return dark;
}

function getTheme(dark) {
  return {
    dark,
    bg:           dark ? "#061E29"               : "#f0f4f5",
    card:         dark ? "#0b2a38"               : "#ffffff",
    border:       dark ? "rgba(95,149,152,0.18)" : "rgba(29,84,109,0.14)",
    text:         dark ? "#e8f4f5"               : "#061E29",
    textMuted:    dark ? "rgba(180,215,218,0.5)" : "rgba(6,30,41,0.4)",
    accent:       dark ? "#5F9598"               : "#1D546D",
    accentLight:  dark ? "#8dcdd0"               : "#2a7a7d",
    accentSoft:   dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.07)",
    accentBorder: dark ? "rgba(95,149,152,0.28)" : "rgba(29,84,109,0.18)",
    cta:          "#1D546D",
    ctaHover:     "#5F9598",
    inputBorder:  dark ? "rgba(95,149,152,0.3)"  : "rgba(29,84,109,0.22)",
    inputFocus:   dark ? "#5F9598"               : "#1D546D",
    inputActiveBg:dark ? "rgba(95,149,152,0.1)"  : "rgba(29,84,109,0.07)",
    labelBg:      dark ? "#0b2a38"               : "#ffffff",
    shadow:       dark ? "0 32px 80px rgba(6,30,41,0.6)" : "0 32px 80px rgba(29,84,109,0.1)",
    divider:      dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.07)",
  };
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

function LogoMark({ dark }) {
  const accent = dark ? "#5F9598" : "#1D546D";
  const bg     = dark ? "#1D546D" : "#5F9598";
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="13" fill={bg} />
      <path d="M10 14C10 12.343 11.343 11 13 11H35C36.657 11 38 12.343 38 14V28C38 29.657 36.657 31 35 31H27L20 37V31H13C11.343 31 10 29.657 10 28V14Z"
        fill="white" fillOpacity="0.92"/>
      <circle cx="18" cy="21" r="2.2" fill={accent}/>
      <circle cx="24" cy="21" r="2.2" fill={accent}/>
      <circle cx="30" cy="21" r="2.2" fill={accent}/>
    </svg>
  );
}

export default function VerifyEmail() {
  const navigate  = useNavigate();
  const dark      = useTheme();
  const [isDark, setIsDark] = useState(dark);
  const t         = getTheme(isDark);

  const toggleTheme = () => {
    setIsDark((d) => {
      localStorage.setItem("tm_theme", d ? "light" : "dark");
      return !d;
    });
  };

  const email     = localStorage.getItem("verify_email") || "";
  const onVerified = () => navigate("/chats");

  const [code, setCode]       = useState(["", "", "", "", "", ""]);
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);
  const [resent, setResent]   = useState(false);
  const inputs = useRef([]);

  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...code];
    next[i] = val;
    setCode(next);
    setError("");
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !code[i] && i > 0) inputs.current[i - 1]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) { setCode(pasted.split("")); inputs.current[5]?.focus(); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fullCode = code.join("");
    if (fullCode.length < 6) { setError("Please enter the full 6-digit code."); return; }
    setLoading(true); setError("");
    try {
      const { data } = await api.post("/api/v1/auth/email/verify", { code: fullCode });
      onVerified?.(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || "Invalid or expired code. Try again.");
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    try {
      await api.post("/api/v1/auth/email/request-verification");
      setResent(true);
      setTimeout(() => setResent(false), 4000);
    } catch { setError("Could not resend. Please try again."); }
  };

  const filled = code.join("").length === 6;

  return (
    <div style={{
      minHeight: "100vh",
      background: t.bg,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px",
      fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
      transition: "background 0.3s ease",
      position: "relative", overflow: "hidden",
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Ambient blobs */}
      <div style={{ position: "fixed", top: "-20%", right: "-10%", width: "500px", height: "500px", borderRadius: "50%", background: isDark ? "radial-gradient(circle, rgba(95,149,152,0.07) 0%, transparent 70%)" : "radial-gradient(circle, rgba(29,84,109,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: "-15%", left: "-8%",  width: "400px", height: "400px", borderRadius: "50%", background: isDark ? "radial-gradient(circle, rgba(29,84,109,0.1) 0%, transparent 70%)"  : "radial-gradient(circle, rgba(95,149,152,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        title={isDark ? "Switch to light" : "Switch to dark"}
        style={{
          position: "fixed", top: "20px", right: "20px",
          width: "38px", height: "38px", borderRadius: "50%",
          background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
          color: t.accent, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.2s", zIndex: 100,
        }}
        onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
        onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
      >
        {isDark ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* Card */}
      <div style={{
        width: "100%", maxWidth: "380px",
        background: t.card,
        border: `1px solid ${t.border}`,
        borderRadius: "24px",
        padding: "40px 36px",
        boxShadow: t.shadow,
        display: "flex", flexDirection: "column", alignItems: "center", gap: "28px",
        transition: "background 0.3s, box-shadow 0.3s",
      }}>

        {/* Logo + heading */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
          <LogoMark dark={isDark} />
          <div style={{ textAlign: "center" }}>
            <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, letterSpacing: "-0.4px", color: t.text }}>
              Check your email
            </h1>
            <p style={{ margin: "8px 0 0", fontSize: "13px", color: t.textMuted, lineHeight: 1.55, maxWidth: "260px" }}>
              We sent a 6-digit code
              {email && <> to <span style={{ color: t.accent, fontWeight: 600 }}>{email}</span></>}.
              Enter it below to verify.
            </p>
          </div>
        </div>

        {/* Code input */}
        <div style={{ width: "100%" }} onPaste={handlePaste}>
          <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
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
                style={{
                  width: "44px", height: "54px",
                  textAlign: "center", fontSize: "20px", fontWeight: 700,
                  background: digit ? t.inputActiveBg : "transparent",
                  border: `1.5px solid ${digit ? t.inputFocus : t.inputBorder}`,
                  borderRadius: "13px", color: t.text,
                  outline: "none",
                  transition: "all 0.15s ease",
                  fontFamily: "inherit",
                  caretColor: t.accent,
                }}
                onFocus={e => { e.currentTarget.style.borderColor = t.inputFocus; e.currentTarget.style.boxShadow = `0 0 0 3px ${t.accentSoft}`; }}
                onBlur={e => { e.currentTarget.style.borderColor = digit ? t.inputFocus : t.inputBorder; e.currentTarget.style.boxShadow = "none"; }}
              />
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            width: "100%", padding: "9px 14px", borderRadius: "11px",
            background: "rgba(229,115,115,0.08)", border: "1px solid rgba(229,115,115,0.2)",
            color: "#e57373", fontSize: "12px", textAlign: "center",
          }}>
            {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "12px" }}>
          <button
            onClick={handleSubmit}
            disabled={loading || !filled}
            style={{
              width: "100%", padding: "13px",
              background: loading || !filled ? `${t.cta}55` : t.cta,
              border: "none", borderRadius: "13px",
              color: "#F3F4F4", fontSize: "14px", fontWeight: 600,
              letterSpacing: "0.02em",
              cursor: loading || !filled ? "not-allowed" : "pointer",
              transition: "all 0.2s", fontFamily: "inherit",
              display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
            }}
            onMouseEnter={e => { if (!loading && filled) e.currentTarget.style.background = t.ctaHover; }}
            onMouseLeave={e => { if (!loading && filled) e.currentTarget.style.background = t.cta; }}
          >
            {loading ? (
              <>
                <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite" }} />
                Verifying…
              </>
            ) : "Verify Email"}
          </button>

          <p style={{ textAlign: "center", color: t.textMuted, fontSize: "12px", margin: 0 }}>
            Didn't receive it?{" "}
            {resent ? (
              <span style={{ color: "#4caf7d", fontWeight: 600 }}>Code sent!</span>
            ) : (
              <button
                onClick={handleResend}
                style={{
                  background: "none", border: "none",
                  color: t.accent, fontSize: "12px", fontWeight: 600,
                  cursor: "pointer", padding: 0, fontFamily: "inherit",
                  transition: "color 0.2s",
                }}
                onMouseEnter={e => e.currentTarget.style.color = t.accentLight}
                onMouseLeave={e => e.currentTarget.style.color = t.accent}
              >
                Resend code
              </button>
            )}
          </p>
        </div>

      </div>


    </div>
  );
}