# BlueBerry

Personal AI assistant for mental and physical well-being.
A native iOS and Android app built with React Native + Expo, using Supabase
as the backend and Claude (Anthropic) as the AI engine.

## What is already implemented (MVP skeleton)

- **Architecture** — strict TypeScript typing, Expo Router (file-based routing),
  React Query for server state, Zustand for global state.
- **Design system** — colors, radii, spacing, typography with dark mode support.
- **Authentication** — sign up/login via Supabase Auth, SecureStore for tokens.
- **Home Dashboard** — greeting, circular health index,
  2x2 metrics grid with trends, daily schedule, AI insight banner, quick actions.
- **AI Chat** — streaming responses, health data context, quick prompts.
- **Medical document analysis** — photo/PDF upload, Edge Function with
  Claude Vision, structured JSON output, automatic metric creation.
- **Psychological tests** — PHQ-9, GAD-7, PSS-10, PSQI, WHO-5 with interpretation.
- **Data screen** — trend charts on Victory Native with normal range zones.
- **Manual metric input modal** with quick type selection.
- **Profile** — GDPR JSON export, full data deletion (via Edge Function).
- **Supabase** — full schema migration, RLS on every table, Storage bucket,
  auto profile creation trigger.
- **Edge Functions** (Deno): `ai-chat`, `analyze-labs`, `detect-patterns`,
  `ai-insights`, `delete-account`.

## What to add next

- Apple Health / Google Fit integration — import HR, HRV, steps, sleep
  (`expo-health` + native modules or a third-party adapter).
- Import events from the system calendar via `expo-calendar`.
- Local notifications (medication reminders, morning check-in,
  stress-day alerts) via `expo-notifications`.
- Apple Sign In and Google OAuth (natively supported by Supabase).
- Weekly heatmap and correlation scatter plots on the "Data" tab.
- Expanded onboarding modal — steps with baseline info and medications
  (currently only greeting + registration form).
- `pg_cron` for daily runs of `detect-patterns` and `ai-insights`.

## Stack

| Layer | Technology |
|---|---|
| Mobile client | React Native 0.73, Expo SDK 50, Expo Router |
| State and data | TanStack Query, Zustand |
| Forms | React Hook Form + Zod |
| Charts | Victory Native |
| DB + Auth + Storage | Supabase (PostgreSQL) |
| Server logic | Supabase Edge Functions (Deno) |
| AI | Anthropic Claude (claude-sonnet-4-5), stream + vision |
| Security | Expo SecureStore, client-side AES-GCM encryption |

## Run

### Prerequisites

1. Install Node 18+, npm, [Supabase CLI](https://supabase.com/docs/guides/cli),
   [EAS CLI](https://expo.dev/eas) (for builds), Xcode (iOS), and Android Studio.
2. Create a project on [supabase.com](https://supabase.com) and get URL + anon key.
3. Get an API key at [console.anthropic.com](https://console.anthropic.com).

### Setup

```bash
# 1. Dependencies
npm install

# 2. Env
cp .env.example .env
#   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
#   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# 3. Apply migrations to remote project
supabase link --project-ref <your-project-ref>
supabase db push

# 4. Deploy Edge Functions (set secrets first)
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy ai-chat
supabase functions deploy analyze-labs
supabase functions deploy detect-patterns
supabase functions deploy ai-insights
supabase functions deploy delete-account
```

### Development

```bash
# Metro server
npm start

# iOS simulator
npm run ios

# Android emulator
npm run android
```

### Build

```bash
eas build --platform ios --profile preview
eas build --platform android --profile preview
```

## Project structure

```
vitalmind/
├── app/                    # Screens (Expo Router)
│   ├── (auth)/             # Onboarding + login + register
│   ├── (tabs)/             # 5 tabs
│   ├── modals/             # Modals
│   └── _layout.tsx         # Root layout with React Query, auth sync
├── components/
│   ├── ui/                 # Base design-system components
│   ├── charts/             # Victory wrappers
│   ├── health/             # Domain components (score ring, schedule)
│   └── ai/                 # Chat (bubble, typing indicator, insight banner)
├── lib/
│   ├── supabase.ts         # Client with chunked SecureStore
│   ├── anthropic.ts        # Edge Functions proxy
│   ├── crypto.ts           # AES-GCM over master key
│   ├── health-score.ts     # Health index algorithm 0-100
│   ├── metric-aggregation.ts
│   └── date.ts
├── stores/                 # Zustand: user, metrics, chat
├── hooks/                  # React Query hooks + useAuth
├── types/                  # Domain types
├── constants/              # theme.ts, tests.ts, metrics.ts
└── supabase/
    ├── migrations/         # SQL: schema + RLS + triggers
    └── functions/          # Edge Functions (Deno)
        ├── _shared/        # Shared code: CORS, supabase clients, Claude
        ├── ai-chat/
        ├── analyze-labs/
        ├── detect-patterns/
        ├── ai-insights/
        └── delete-account/
```

## Security

- `ANTHROPIC_API_KEY` is stored only in Edge Functions secrets. Never on client.
- JWT sessions are stored in Expo SecureStore (Keychain / EncryptedSharedPreferences),
  with automatic chunking to <2 KB.
- Client-side AES-256-GCM encryption for sensitive fields via `lib/crypto.ts`.
  The master key is generated once and never leaves the device.
- Row Level Security on every table — users physically cannot
  read someone else's data even if the anon key is compromised.
- Storage bucket `lab-documents` is private; access is restricted by RLS
  on the first path segment (`<user_id>/...`).
- GDPR: JSON data export + one-click account deletion via Edge Function.

## License

Private project. All rights reserved.
# BlueBerry
