// Tipos del esquema (supabase/schema.sql). Se pueden regenerar con `supabase gen types`.
export type Role = 'parent' | 'therapist';
export type AgeBand = 'child' | 'teen';
export type PlanInterval = 'monthly' | 'quarterly' | 'annual';
export type Provider = 'mercadopago' | 'stripe';

export type Profile = { id: string; role: Role; role_confirmed: boolean; full_name: string; email: string; created_at: string; updated_at: string };
export type Student = {
  id: string; parent_id: string; display_name: string; age_band: AgeBand; avatar_style: string; active_phase: number;
  enabled_modules: string[]; enabled_consonants: string[]; therapist_invite_code: string; created_at: string; updated_at: string;
};
export type Link = { id: string; therapist_id: string; student_id: string; status: 'active' | 'revoked'; created_at: string };
export type ProgressEvent = {
  id: string; student_id: string; module_key: string; step_key: string; attempts: number; completed: boolean;
  last_score: number | null; metadata: Record<string, string | number | boolean>; created_at: string; updated_at: string;
};
export type RoutineLog = { id: string; student_id: string; recorded_by: string; activity_note: string; completed_at: string };
export type Subscription = {
  id: string; parent_id: string; provider: Provider; external_subscription_id: string | null; plan_interval: PlanInterval;
  status: 'pending' | 'active' | 'past_due' | 'canceled'; current_period_end: string | null; created_at: string; updated_at: string;
};
export type MediaAsset = {
  id: string; student_id: string | null; category: 'word' | 'emotion' | 'articuleme' | 'portrait'; label: string;
  image_url: string | null; audio_url: string | null; age_band: AgeBand | null; is_real_photo: boolean;
};
export type StepSummary = { student_id: string; module_key: string; step_key: string; tries: number; successes: number; last_at: string };

type Table<Row, Required extends keyof Row> = {
  Row: Row; Insert: Pick<Row, Required> & Partial<Row>; Update: Partial<Row>; Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, 'id'>;
      students: Table<Student, 'parent_id' | 'display_name'>;
      therapist_student_links: Table<Link, 'therapist_id' | 'student_id'>;
      progress_events: Table<ProgressEvent, 'student_id' | 'module_key' | 'step_key'>;
      home_routine_logs: Table<RoutineLog, 'student_id' | 'activity_note'>;
      subscriptions: Table<Subscription, 'parent_id' | 'provider' | 'plan_interval'>;
      media_assets: Table<MediaAsset, 'category' | 'label'>;
    };
    Views: { student_step_summary: { Row: StepSummary; Relationships: [] } };
    Functions: {
      choose_role: { Args: { p_role: Role }; Returns: undefined };
      redeem_invite_code: { Args: { p_code: string }; Returns: string };
      revoke_therapist: { Args: { p_link: string }; Returns: undefined };
      request_subscription: { Args: { p_interval: PlanInterval; p_provider: Provider }; Returns: string };
    };
  };
};
