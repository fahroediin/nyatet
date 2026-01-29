# Nyatet - Collaborative Notes Application

Aplikasi notes kolaboratif berbasis web dengan fitur:
- 🔐 Login dengan Google
- 📁 Hierarki Division > Folder > Notes
- 👥 Role-based access (Head of Division, Staff)
- 📝 Rich text editor seperti Word
- 🔔 Notifikasi real-time
- 📄 Export ke PDF

## Setup

### 1. Install Dependencies

```bash
cd nyatet
npm install
```

### 2. Setup Supabase

1. Buat project di [supabase.com](https://supabase.com)
2. Ke **Settings > API** untuk mendapat URL dan anon key
3. Ke **Authentication > Providers** dan enable **Google**
4. Ke **SQL Editor** dan jalankan file `supabase/migrations/001_initial_schema.sql`

### 3. Configure Environment

Copy `.env.example` ke `.env.local`:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run Development Server

```bash
npm run dev
```

Akses `http://localhost:3000`

## Struktur Folder

```
src/
├── app/
│   ├── api/              # API routes
│   ├── auth/callback/    # OAuth callback
│   ├── dashboard/        # Dashboard page
│   ├── divisions/        # Divisions page
│   ├── folder/[id]/      # Folder detail
│   └── note/[id]/        # Note editor
├── components/
│   ├── editor/           # Rich text editor
│   ├── layout/           # Sidebar, etc.
│   ├── notifications/    # Notification bell
│   └── permissions/      # Permission modal
├── contexts/             # React contexts
├── lib/                  # Supabase clients
└── types/                # TypeScript types
```

## Roles & Permissions

| Action | Head of Division | Staff |
|--------|:----------------:|:-----:|
| Create Folder | ✅ | ❌ |
| Create Note | ✅ | ✅ (write access) |
| Edit Note | ✅ | ✅ (write access) |
| Delete Note | ✅ | ❌ |
| Grant Permission | ✅ | ❌ |

## Tech Stack

- **Frontend**: Next.js 15, React, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (Google OAuth)
- **Editor**: TipTap
- **PDF**: html2pdf.js
# nyatet
