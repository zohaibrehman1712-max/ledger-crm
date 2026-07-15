-- Ledger CRM — PostgreSQL Schema (multi-tenant)

-- ===== Companies (tenants) =====

CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  trn VARCHAR(50),
  address TEXT,
  join_code VARCHAR(12) UNIQUE NOT NULL,
  invoice_counter INTEGER NOT NULL DEFAULT 0,
  quote_counter INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ===== Users =====

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'employee')),
  groq_api_key TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_company ON users (company_id);

-- ===== Clients =====

CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  company VARCHAR(150),
  email VARCHAR(150),
  phone VARCHAR(50),
  country VARCHAR(100),
  industry VARCHAR(100),
  notes TEXT,
  extra_fields JSONB DEFAULT '{}',
  status VARCHAR(30) NOT NULL DEFAULT 'New Lead' CHECK (
    status IN ('New Lead','Contacted','Meeting Scheduled','Meeting Completed','Proposal Sent','Negotiation','Sale Confirmed','Sale Declined')
  ),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  last_contact_date TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clients_company ON clients (company_id);
-- Duplicate emails are only disallowed within the same company, not globally.
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_company_email ON clients (company_id, LOWER(email)) WHERE email IS NOT NULL AND email <> '';
CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients (company_id, phone);

CREATE TABLE IF NOT EXISTS ai_analyses (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  summary TEXT,
  business_overview TEXT,
  pain_points TEXT,
  opportunities TEXT,
  recommended_strategy TEXT,
  conversion_probability INTEGER,
  raw_response JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_scripts (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  introduction TEXT,
  icebreaker TEXT,
  discovery_questions TEXT,
  objection_handling TEXT,
  product_pitch TEXT,
  closing_statement TEXT,
  follow_up TEXT,
  raw_response JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meetings (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  scheduled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  meeting_date DATE NOT NULL,
  meeting_time TIME NOT NULL,
  notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled','Completed','Rescheduled','Cancelled','Missed')),
  reminder_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('Confirmed','Declined')),
  contract_value NUMERIC(14,2),
  monthly_deposit NUMERIC(14,2),
  currency VARCHAR(10) DEFAULT 'AED',
  contract_start_date DATE,
  decline_reason TEXT,
  competitor VARCHAR(150),
  follow_up_date DATE,
  notes TEXT,
  document_url TEXT,
  confirmed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS monthly_deposits (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  sale_id INTEGER REFERENCES sales(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'AED',
  status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Paused','Closed')),
  start_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS import_logs (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  file_name VARCHAR(255),
  total_rows INTEGER,
  imported INTEGER,
  duplicates INTEGER,
  errors INTEGER,
  error_details JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  details JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ===== Admin-only: employee & company compliance documents =====
-- entity_type 'company' covers things like Trade License (entity_id is NULL).
-- entity_type 'employee' covers per-employee documents like Visa / Labour Card (entity_id = users.id).

CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('company','employee')),
  entity_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  document_type VARCHAR(100) NOT NULL,
  document_number VARCHAR(100),
  issue_date DATE,
  expiry_date DATE,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_company ON documents (company_id);
CREATE INDEX IF NOT EXISTS idx_documents_expiry ON documents (expiry_date);

-- ===== Admin-only: invoices & quotes =====

CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  number VARCHAR(30) NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft','Sent','Paid','Overdue','Cancelled')),
  line_items JSONB NOT NULL DEFAULT '[]',
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency VARCHAR(10) NOT NULL DEFAULT 'AED',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, number)
);

CREATE TABLE IF NOT EXISTS quotes (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  number VARCHAR(30) NOT NULL,
  issue_date DATE NOT NULL,
  expiry_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft','Sent','Accepted','Declined','Expired')),
  line_items JSONB NOT NULL DEFAULT '[]',
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency VARCHAR(10) NOT NULL DEFAULT 'AED',
  notes TEXT,
  converted_invoice_id INTEGER REFERENCES invoices(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, number)
);
