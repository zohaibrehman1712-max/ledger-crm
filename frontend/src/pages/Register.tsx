import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type Mode = "business" | "employee";

export default function Register() {
  const { registerBusiness, registerEmployee } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("business");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [trn, setTrn] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "business") {
        await registerBusiness(name, email, password, companyName, trn || undefined);
      } else {
        await registerEmployee(name, email, password, joinCode);
      }
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't create your account. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="font-display text-2xl font-semibold text-ink">Ledger</span>
          <span className="font-display text-2xl font-semibold text-accent">CRM</span>
          <p className="mt-1 text-sm text-muted">Create your account</p>
        </div>

        <div className="mb-4 flex rounded-card border border-hairline bg-surface p-1">
          <button
            type="button"
            onClick={() => setMode("business")}
            className={`flex-1 rounded-card py-2 text-xs font-medium transition-colors ${mode === "business" ? "bg-accent text-white" : "text-muted hover:text-ink"}`}
          >
            I'm setting up a business
          </button>
          <button
            type="button"
            onClick={() => setMode("employee")}
            className={`flex-1 rounded-card py-2 text-xs font-medium transition-colors ${mode === "employee" ? "bg-accent text-white" : "text-muted hover:text-ink"}`}
          >
            I'm joining a business
          </button>
        </div>

        <form onSubmit={handleSubmit} className="rounded-card border border-hairline bg-surface p-6 space-y-4">
          {error && <div className="rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Your full name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm focus:border-accent" placeholder="Jordan Lee" />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm focus:border-accent" placeholder="you@company.com" />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Password</label>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm focus:border-accent" placeholder="At least 8 characters" />
          </div>

          {mode === "business" ? (
            <>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Business name</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm focus:border-accent" placeholder="Acme Trading LLC" />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">TRN (optional, can add later)</label>
                <input value={trn} onChange={(e) => setTrn(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm focus:border-accent" placeholder="100123456700003" />
              </div>
              <p className="text-xs text-muted">
                You'll become the <strong>Administrator</strong> for this business and get a code to invite your team.
              </p>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Business code</label>
                <input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full rounded-card border border-hairline px-3 py-2 text-sm font-mono focus:border-accent"
                  placeholder="XXXX-XXXX"
                />
              </div>
              <p className="text-xs text-muted">Ask your company's administrator for this code — it's shown on their Settings page.</p>
            </>
          )}

          <button type="submit" disabled={busy} className="w-full rounded-card bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-dark transition-colors disabled:opacity-60">
            {busy ? "Creating account..." : mode === "business" ? "Create business" : "Join business"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-accent">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
