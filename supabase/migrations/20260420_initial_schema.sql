-- VitalMind — начальная схема БД.
-- Все таблицы защищены Row Level Security: пользователь видит только свои данные.

-- 1. Профили
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  date_of_birth DATE,
  height_cm SMALLINT,
  weight_kg DECIMAL(5,1),
  occupation TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Метрики здоровья
CREATE TABLE IF NOT EXISTS health_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  metric_type TEXT NOT NULL,
  value DECIMAL(10,3) NOT NULL,
  unit TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  source TEXT DEFAULT 'manual',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS health_metrics_user_type_recorded_idx
  ON health_metrics(user_id, metric_type, recorded_at DESC);

-- 3. Сон
CREATE TABLE IF NOT EXISTS sleep_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  total_minutes SMALLINT,
  deep_minutes SMALLINT,
  rem_minutes SMALLINT,
  sleep_score SMALLINT,
  source TEXT DEFAULT 'manual',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, date)
);
CREATE INDEX IF NOT EXISTS sleep_records_user_date_idx
  ON sleep_records(user_id, date DESC);

-- 4. Медикаменты
CREATE TABLE IF NOT EXISTS medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  dosage TEXT,
  frequency TEXT,
  time_of_day TEXT[],
  start_date DATE,
  end_date DATE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Календарь
CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  event_type TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  stress_level_after SMALLINT CHECK (stress_level_after BETWEEN 1 AND 10),
  external_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS calendar_events_user_time_idx
  ON calendar_events(user_id, start_time);

-- 6. Лабораторные документы
CREATE TABLE IF NOT EXISTS lab_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  document_type TEXT,
  test_date DATE,
  analyzed BOOLEAN DEFAULT FALSE,
  analysis_result JSONB,
  raw_text TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Психологические тесты
CREATE TABLE IF NOT EXISTS test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  test_type TEXT NOT NULL,
  answers JSONB NOT NULL,
  score SMALLINT NOT NULL,
  severity TEXT,
  taken_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);
CREATE INDEX IF NOT EXISTS test_results_user_taken_idx
  ON test_results(user_id, taken_at DESC);

-- 8. История чата
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  context_snapshot JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Инсайты
CREATE TABLE IF NOT EXISTS ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  insight_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT DEFAULT 'info',
  related_metrics TEXT[],
  action_taken BOOLEAN DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ai_insights_user_created_idx
  ON ai_insights(user_id, created_at DESC);

-- ─── Триггер: создавать профиль автоматически при регистрации ───
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Row Level Security ───
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

-- profiles: особая политика — id вместо user_id
CREATE POLICY "own profile select" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile update" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Остальные таблицы имеют user_id — универсальная политика
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'health_metrics',
    'sleep_records',
    'medications',
    'calendar_events',
    'lab_documents',
    'test_results',
    'ai_conversations',
    'ai_insights'
  ])
  LOOP
    EXECUTE format(
      'CREATE POLICY "own rows all" ON %I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      t
    );
  END LOOP;
END $$;

-- ─── Storage bucket для лабораторных документов ───
INSERT INTO storage.buckets (id, name, public)
  VALUES ('lab-documents', 'lab-documents', false)
  ON CONFLICT DO NOTHING;

CREATE POLICY "own lab uploads" ON storage.objects
  FOR ALL USING (
    bucket_id = 'lab-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'lab-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
