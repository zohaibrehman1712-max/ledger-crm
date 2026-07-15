import { FormEvent, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.put("/users/groq-key", { apiKey });
      setApiKey("");
      setMessage("Groq API key saved. AI features are ready to use.");
      await refreshUser();
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't save the API key.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!confirm("Remove your saved Groq API key?")) return;
    await api.delete("/users/groq-key");
    setMessage("Groq API key removed.");
    await refreshUser();
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Settings</h1>
        <p className="text-sm text-muted mt-1">Manage your profile and AI integration.</p>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="font-display text-sm font-semibold text-ink mb-3">Profile</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between">
            <dt className="text-muted">Name</dt>
            <dd className="text-ink">{user?.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Email</dt>
            <dd className="text-ink">{user?.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Business</dt>
            <dd className="text-ink">{user?.companyName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Role</dt>
            <dd className="text-ink capitalize">{user?.role}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="font-display text-sm font-semibold text-ink mb-1">Groq API key</h2>
        <p className="text-sm text-muted mb-4">
          Required for AI client analysis and meeting script generation. Get a free key at{" "}
          <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="text-accent hover:underline">
            console.groq.com/keys
          </a>
          . Your key is stored securely on the server and used only for your requests.
        </p>

        <div className="mb-4 flex items-center gap-2 text-sm">
          <span className={`inline-block h-2 w-2 rounded-full ${user?.hasGroqKey ? "bg-accent" : "bg-danger"}`} />
          {user?.hasGroqKey ? "A Groq API key is on file." : "No Groq API key saved yet."}
        </div>

        {message && <div className="mb-3 rounded-card bg-accent-light px-3 py-2 text-sm text-accent-dark">{message}</div>}
        {error && <div className="mb-3 rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

        <form onSubmit={handleSave} className="flex gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="gsk_..."
            className="flex-1 rounded-card border border-hairline px-3 py-2 text-sm"
          />
          <button type="submit" disabled={busy || !apiKey} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {busy ? "Saving..." : "Save"}
          </button>
        </form>

        {user?.hasGroqKey && (
          <button onClick={handleRemove} className="mt-3 text-xs text-danger hover:underline">
            Remove saved key
          </button>
        )}
      </div>
    </div>
  );
}
