export type Role = "admin" | "employee";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  company_id: number;
  companyName: string;
  hasGroqKey?: boolean;
}

export interface Company {
  id: number;
  name: string;
  trn: string | null;
  address: string | null;
  join_code: string;
  invoice_counter: number;
  quote_counter: number;
  created_at: string;
}

export type PipelineStatus =
  | "New Lead"
  | "Contacted"
  | "Meeting Scheduled"
  | "Meeting Completed"
  | "Proposal Sent"
  | "Negotiation"
  | "Sale Confirmed"
  | "Sale Declined";

export const PIPELINE_STAGES: PipelineStatus[] = [
  "New Lead",
  "Contacted",
  "Meeting Scheduled",
  "Meeting Completed",
  "Proposal Sent",
  "Negotiation",
  "Sale Confirmed",
  "Sale Declined",
];

export interface Client {
  id: number;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  industry: string | null;
  notes: string | null;
  extra_fields: Record<string, unknown>;
  status: PipelineStatus;
  assigned_to: number | null;
  assigned_to_name?: string | null;
  last_contact_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientDetail extends Client {
  meetings: Meeting[];
  sales: Sale[];
  deposits: Deposit[];
  latestAnalysis: AIAnalysis | null;
  latestScript: AIScript | null;
  invoices: { id: number; number: string; status: string; total: number; currency: string; issue_date: string }[];
  quotes: { id: number; number: string; status: string; total: number; currency: string; issue_date: string }[];
}

export interface Meeting {
  id: number;
  client_id: number;
  client_name?: string;
  client_company?: string;
  meeting_date: string;
  meeting_time: string;
  notes: string | null;
  status: "Scheduled" | "Completed" | "Rescheduled" | "Cancelled" | "Missed";
  reminder_sent: boolean;
}

export interface Sale {
  id: number;
  client_id: number;
  outcome: "Confirmed" | "Declined";
  contract_value: number | null;
  monthly_deposit: number | null;
  currency: string;
  contract_start_date: string | null;
  decline_reason: string | null;
  competitor: string | null;
  follow_up_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface Deposit {
  id: number;
  client_id: number;
  amount: number;
  currency: string;
  status: "Active" | "Paused" | "Closed";
  start_date: string;
}

export interface AIAnalysis {
  id: number;
  client_id: number;
  summary: string;
  business_overview: string;
  pain_points: string;
  opportunities: string;
  recommended_strategy: string;
  conversion_probability: number;
  created_at: string;
}

export interface AIScript {
  id: number;
  client_id: number;
  introduction: string;
  icebreaker: string;
  discovery_questions: string;
  objection_handling: string;
  product_pitch: string;
  closing_statement: string;
  follow_up: string;
  created_at: string;
}

export interface DashboardStats {
  totalClients: number;
  activeClients: number;
  meetingsScheduled: number;
  meetingsCompleted: number;
  meetingsMissed: number;
  salesConfirmed: number;
  salesDeclined: number;
  conversionRate: number;
  monthlyRevenue: number;
  annualRevenue: number;
  avgDeposit: number;
  maxDeposit: number;
  minDeposit: number;
  monthlyTrend: { month: string; total: number }[];
  funnel: { status: string; count: number }[];
}

// ===== Admin-only: documents, invoices, quotes =====

export type DocumentEntityType = "company" | "employee";
export type ExpiryStatus = "valid" | "expiring_soon" | "expired" | "none";

export interface CompanyDocument {
  id: number;
  company_id: number;
  entity_type: DocumentEntityType;
  entity_id: number | null;
  employee_name?: string | null;
  document_type: string;
  document_number: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  notes: string | null;
  expiryStatus: ExpiryStatus;
  daysUntilExpiry: number | null;
  created_at: string;
}

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled";
export type QuoteStatus = "Draft" | "Sent" | "Accepted" | "Declined" | "Expired";

export interface Invoice {
  id: number;
  company_id: number;
  client_id: number;
  client_name?: string;
  client_email?: string;
  client_company?: string;
  client_phone?: string;
  number: string;
  issue_date: string;
  due_date: string | null;
  status: InvoiceStatus;
  line_items: LineItem[];
  tax_rate: number;
  subtotal: number;
  tax_amount: number;
  total: number;
  currency: string;
  notes: string | null;
  businessProfile?: { name: string; trn: string | null; address: string | null };
  created_at: string;
}

export interface Quote {
  id: number;
  company_id: number;
  client_id: number;
  client_name?: string;
  client_email?: string;
  client_company?: string;
  client_phone?: string;
  number: string;
  issue_date: string;
  expiry_date: string | null;
  status: QuoteStatus;
  line_items: LineItem[];
  tax_rate: number;
  subtotal: number;
  tax_amount: number;
  total: number;
  currency: string;
  notes: string | null;
  converted_invoice_id: number | null;
  businessProfile?: { name: string; trn: string | null; address: string | null };
  created_at: string;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}
