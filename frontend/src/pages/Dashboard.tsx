import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../api/client";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import type { DashboardStats } from "../types";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value || 0);
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [docAlerts, setDocAlerts] = useState<{ expiringSoon: number; expired: number } | null>(null);

  useEffect(() => {
    api
      .get<DashboardStats>("/reports/dashboard")
      .then((res) => setStats(res.data))
      .catch(() => setError("Couldn't load dashboard data. Is the backend running and connected to Postgres?"))
      .finally(() => setLoading(false));

    if (user?.role === "admin") {
      api.get("/documents/summary").then((res) => setDocAlerts(res.data));
    }
  }, [user]);

  if (loading) return <div className="text-muted text-sm">Loading dashboard...</div>;
  if (error) return <div className="rounded-card bg-danger-light px-4 py-3 text-sm text-danger">{error}</div>;
  if (!stats) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Dashboard</h1>
        <p className="text-sm text-muted mt-1">Real-time view of your pipeline and recurring revenue.</p>
      </div>

      {user?.role === "admin" && docAlerts && (docAlerts.expiringSoon > 0 || docAlerts.expired > 0) && (
        <Link
          to="/documents"
          className="block rounded-card border border-gold bg-gold-light px-4 py-3 text-sm text-gold hover:opacity-90"
        >
          {docAlerts.expired > 0 && <span className="font-medium">{docAlerts.expired} document{docAlerts.expired === 1 ? "" : "s"} expired. </span>}
          {docAlerts.expiringSoon > 0 && <span>{docAlerts.expiringSoon} document{docAlerts.expiringSoon === 1 ? "" : "s"} expiring within 3 months.</span>}
          {" "}View documents →
        </Link>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard label="Total clients" value={stats.totalClients} />
        <StatCard label="Active clients" value={stats.activeClients} />
        <StatCard label="Meetings scheduled" value={stats.meetingsScheduled} />
        <StatCard label="Meetings completed" value={stats.meetingsCompleted} />
        <StatCard label="Sales confirmed" value={stats.salesConfirmed} accent="gold" />
        <StatCard label="Sales declined" value={stats.salesDeclined} accent="danger" />
        <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} />
        <StatCard label="Monthly revenue" value={formatCurrency(stats.monthlyRevenue)} accent="gold" sublabel="MRR, active deposits" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatCard label="Annual revenue (ARR)" value={formatCurrency(stats.annualRevenue)} accent="gold" />
        <StatCard label="Average deposit" value={formatCurrency(stats.avgDeposit)} />
        <StatCard label="Highest deposit" value={formatCurrency(stats.maxDeposit)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-card border border-hairline bg-surface p-5">
          <h2 className="font-display text-sm font-semibold text-ink mb-4">Monthly recurring revenue trend</h2>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={stats.monthlyTrend}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1F5F5B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#1F5F5B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E4E6EB" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#5B6472" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#5B6472" }} axisLine={false} tickLine={false} width={40} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Area type="monotone" dataKey="total" stroke="#1F5F5B" strokeWidth={2} fill="url(#revenueFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-card border border-hairline bg-surface p-5">
          <h2 className="font-display text-sm font-semibold text-ink mb-4">Pipeline funnel</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.funnel} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid stroke="#E4E6EB" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#5B6472" }} axisLine={false} tickLine={false} />
              <YAxis dataKey="status" type="category" tick={{ fontSize: 11, fill: "#5B6472" }} axisLine={false} tickLine={false} width={110} />
              <Tooltip />
              <Bar dataKey="count" fill="#B8862B" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
