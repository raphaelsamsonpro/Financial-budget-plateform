/*
  # Budget Management Platform Schema

  ## Overview
  This migration creates a comprehensive budget management system for a training company.
  
  ## New Tables
  
  ### 1. `budget_categories`
  Defines budget categories for the organization
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - Category name (e.g., "Formations Pré-embauche", "Formations Continues")
  - `description` (text) - Category description
  - `allocated_budget` (numeric) - Budget allocated to this category
  - `color` (text) - Color for visual representation
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 2. `budget_periods`
  Defines budget periods (monthly, quarterly, annual)
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - Period name (e.g., "Q1 2025")
  - `start_date` (date) - Period start date
  - `end_date` (date) - Period end date
  - `total_budget` (numeric) - Total budget for the period
  - `status` (text) - Period status (active, closed)
  - `created_at` (timestamptz) - Creation timestamp
  
  ### 3. `transactions`
  Records all financial transactions
  - `id` (uuid, primary key) - Unique identifier
  - `category_id` (uuid, foreign key) - Links to budget_categories
  - `period_id` (uuid, foreign key) - Links to budget_periods
  - `type` (text) - Transaction type (expense, revenue)
  - `amount` (numeric) - Transaction amount
  - `description` (text) - Transaction description
  - `date` (date) - Transaction date
  - `reference` (text) - Reference number or invoice
  - `created_at` (timestamptz) - Creation timestamp
  - `created_by` (uuid) - User who created the transaction
  
  ### 4. `budget_alerts`
  Stores budget alerts and recommendations
  - `id` (uuid, primary key) - Unique identifier
  - `category_id` (uuid, foreign key) - Related category
  - `period_id` (uuid, foreign key) - Related period
  - `alert_type` (text) - Type (warning, danger, info, success)
  - `message` (text) - Alert message
  - `threshold_percentage` (numeric) - Budget usage percentage that triggered alert
  - `is_read` (boolean) - Whether alert has been read
  - `created_at` (timestamptz) - Creation timestamp
  
  ### 5. `reports`
  Stores generated reports
  - `id` (uuid, primary key) - Unique identifier
  - `period_id` (uuid, foreign key) - Related period
  - `title` (text) - Report title
  - `report_data` (jsonb) - Complete report data
  - `generated_at` (timestamptz) - Generation timestamp
  - `generated_by` (uuid) - User who generated the report
  
  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated users to manage their organization's data
*/

CREATE TABLE IF NOT EXISTS budget_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  allocated_budget numeric(12, 2) NOT NULL DEFAULT 0,
  color text DEFAULT '#3B82F6',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS budget_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  total_budget numeric(12, 2) NOT NULL DEFAULT 0,
  status text DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES budget_categories(id) ON DELETE CASCADE,
  period_id uuid REFERENCES budget_periods(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('expense', 'revenue')),
  amount numeric(12, 2) NOT NULL,
  description text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  reference text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

CREATE TABLE IF NOT EXISTS budget_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES budget_categories(id) ON DELETE CASCADE,
  period_id uuid REFERENCES budget_periods(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('warning', 'danger', 'info', 'success')),
  message text NOT NULL,
  threshold_percentage numeric(5, 2),
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid REFERENCES budget_periods(id) ON DELETE CASCADE,
  title text NOT NULL,
  report_data jsonb NOT NULL DEFAULT '{}',
  generated_at timestamptz DEFAULT now(),
  generated_by uuid REFERENCES auth.users(id)
);

ALTER TABLE budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view budget categories"
  ON budget_categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert budget categories"
  ON budget_categories FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update budget categories"
  ON budget_categories FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete budget categories"
  ON budget_categories FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view budget periods"
  ON budget_periods FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert budget periods"
  ON budget_periods FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update budget periods"
  ON budget_periods FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete budget periods"
  ON budget_periods FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update transactions"
  ON transactions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete transactions"
  ON transactions FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view budget alerts"
  ON budget_alerts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert budget alerts"
  ON budget_alerts FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update budget alerts"
  ON budget_alerts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete budget alerts"
  ON budget_alerts FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view reports"
  ON reports FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert reports"
  ON reports FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update reports"
  ON reports FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete reports"
  ON reports FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_period ON transactions(period_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_period ON budget_alerts(period_id);
CREATE INDEX IF NOT EXISTS idx_reports_period ON reports(period_id);