// Доменные типы VitalMind — единый источник правды

export type MetricType =
  | 'blood_pressure_systolic'
  | 'blood_pressure_diastolic'
  | 'cortisol'
  | 'hrv'
  | 'heart_rate'
  | 'weight'
  | 'glucose'
  | 'temperature'
  | 'spo2'
  | 'steps';

export type MetricSource = 'manual' | 'apple_health' | 'google_fit' | 'lab_upload';

export interface Profile {
  id: string;
  full_name: string | null;
  date_of_birth: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  occupation: string | null;
  created_at: string;
  updated_at: string;
}

export interface HealthMetric {
  id: string;
  user_id: string;
  metric_type: MetricType;
  value: number;
  unit: string;
  recorded_at: string;
  source: MetricSource;
  notes: string | null;
  created_at: string;
}

export interface SleepRecord {
  id: string;
  user_id: string;
  date: string;
  total_minutes: number | null;
  deep_minutes: number | null;
  rem_minutes: number | null;
  sleep_score: number | null;
  source: MetricSource;
  created_at: string;
}

export type MedicationFrequency = 'daily' | 'twice_daily' | 'weekly' | 'as_needed';

export interface Medication {
  id: string;
  user_id: string;
  name: string;
  dosage: string | null;
  frequency: MedicationFrequency | null;
  time_of_day: string[] | null;
  start_date: string | null;
  end_date: string | null;
  active: boolean;
  created_at: string;
}

export type CalendarEventType = 'meeting' | 'exercise' | 'medical' | 'personal' | 'other';

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  event_type: CalendarEventType | null;
  start_time: string;
  end_time: string;
  stress_level_after: number | null;
  external_id: string | null;
  created_at: string;
}

export type LabDocumentType = 'blood_test' | 'hormone_panel' | 'urine' | 'ecg' | 'other';

export type BiomarkerStatus = 'normal' | 'low' | 'high' | 'critical';

export interface AnalyzedBiomarker {
  name: string;
  value: number;
  unit: string;
  reference_min: number | null;
  reference_max: number | null;
  status: BiomarkerStatus;
  metric_type: MetricType | null;
}

export interface LabAnalysisResult {
  document_type: LabDocumentType;
  test_date: string | null;
  lab_name: string | null;
  biomarkers: AnalyzedBiomarker[];
  summary: string;
  flags: string[];
  recommendations: string[];
}

export interface LabDocument {
  id: string;
  user_id: string;
  filename: string;
  storage_path: string;
  document_type: LabDocumentType | null;
  test_date: string | null;
  analyzed: boolean;
  analysis_result: LabAnalysisResult | null;
  raw_text: string | null;
  created_at: string;
}

export type PsychTestType = 'PHQ9' | 'GAD7' | 'PSS' | 'PSQI' | 'WHO5';
export type TestSeverity = 'minimal' | 'mild' | 'moderate' | 'severe';

export interface TestResult {
  id: string;
  user_id: string;
  test_type: PsychTestType;
  answers: Record<string, number>;
  score: number;
  severity: TestSeverity;
  taken_at: string;
  notes: string | null;
}

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface AIConversation {
  id: string;
  user_id: string;
  messages: ChatMessage[];
  context_snapshot: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export type InsightType = 'pattern' | 'recommendation' | 'anomaly' | 'milestone';
export type InsightSeverity = 'info' | 'warning' | 'critical';

export interface AIInsight {
  id: string;
  user_id: string;
  insight_type: InsightType;
  title: string;
  body: string;
  severity: InsightSeverity;
  related_metrics: MetricType[];
  action_taken: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface HealthScoreBreakdown {
  total: number;
  sleep: number;
  hrv: number;
  bloodPressure: number;
  stress: number;
}

export interface TrendPoint {
  date: string;
  value: number;
}
