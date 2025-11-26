export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      budget_categories: {
        Row: {
          id: string
          name: string
          description: string
          allocated_budget: number
          color: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string
          allocated_budget?: number
          color?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          allocated_budget?: number
          color?: string
          created_at?: string
          updated_at?: string
        }
      }
      budget_periods: {
        Row: {
          id: string
          name: string
          start_date: string
          end_date: string
          total_budget: number
          status: 'active' | 'closed'
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          start_date: string
          end_date: string
          total_budget?: number
          status?: 'active' | 'closed'
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          start_date?: string
          end_date?: string
          total_budget?: number
          status?: 'active' | 'closed'
          created_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          category_id: string | null
          period_id: string | null
          type: 'expense' | 'revenue'
          amount: number
          description: string
          date: string
          reference: string
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          category_id?: string | null
          period_id?: string | null
          type: 'expense' | 'revenue'
          amount: number
          description: string
          date?: string
          reference?: string
          created_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          category_id?: string | null
          period_id?: string | null
          type?: 'expense' | 'revenue'
          amount?: number
          description?: string
          date?: string
          reference?: string
          created_at?: string
          created_by?: string | null
        }
      }
      budget_alerts: {
        Row: {
          id: string
          category_id: string | null
          period_id: string | null
          alert_type: 'warning' | 'danger' | 'info' | 'success'
          message: string
          threshold_percentage: number | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          category_id?: string | null
          period_id?: string | null
          alert_type: 'warning' | 'danger' | 'info' | 'success'
          message: string
          threshold_percentage?: number | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          category_id?: string | null
          period_id?: string | null
          alert_type?: 'warning' | 'danger' | 'info' | 'success'
          message?: string
          threshold_percentage?: number | null
          is_read?: boolean
          created_at?: string
        }
      }
      reports: {
        Row: {
          id: string
          period_id: string | null
          title: string
          report_data: Json
          generated_at: string
          generated_by: string | null
        }
        Insert: {
          id?: string
          period_id?: string | null
          title: string
          report_data?: Json
          generated_at?: string
          generated_by?: string | null
        }
        Update: {
          id?: string
          period_id?: string | null
          title?: string
          report_data?: Json
          generated_at?: string
          generated_by?: string | null
        }
      }
    }
  }
}
