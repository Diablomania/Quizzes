# Quizzes

Quizzes that tell you your level at the end: from A1 to C1 in a language, or from junior to senior in IT.

**Live site: [quizzes.mysticvillage.org](https://quizzes.mysticvillage.org)**

![List of quizzes with category filters and sorting](docs/quizzes.png)

![A question in the dark theme](docs/question.png)

## Features

- 40 ready-made quizzes with 490 questions: languages, IT, science, world and history, hobbies
- A result with a level and an explanation, not just a percentage
- Four languages: English, German, Ukrainian, Russian
- Light and dark theme
- Filter by category, sorting, and a "Not taken yet" switch
- Sign-up, password reset, and a history of your own results
- Quiz editor and user management for admins
- Keyboard control: number keys mark answers, arrow keys change the question

## Built with

Next.js 16 (App Router), React 19, TypeScript, Supabase (Postgres, Auth), Tailwind CSS 4, hosted on Vercel.
There is no separate backend. The first version from 2023 ran on Laravel and React.

## How it works

- **A quiz takes two requests.** The start returns all questions, the finish takes the answers. Everything in between happens in the browser.
- **The database counts points and time.** Players never see how many points an answer is worth and cannot submit a score of their own.
- **The database checks permissions**, not only the interface: row level security policies and functions in the migrations.
- **The editor saves a whole quiz in one request**, so it is either saved completely or not at all.
- **The language is stored in a cookie.** On the first visit it comes from the browser settings. Quiz texts are stored as `{"en": "…", "uk": "…"}`. If a translation is missing, the player sees the English text, and if that is missing too, any text there is.
- **Categories come from the quizzes.** A new category in the editor adds a new filter button.
- **The level depends on the percentage of points.** Its limits and names are set in the quiz editor.

## Project structure

| Path | What is there |
| --- | --- |
| `app/(app)/` | Pages after sign-in: quizzes, results, users, account |
| `app/(auth)/` | Animated welcome screen, login, sign-up, forgotten password |
| `actions/` | All data changes |
| `lib/data.ts` | All data reading |
| `lib/i18n/` | List of languages and interface translations |
| `components/quiz-player.tsx` | Taking a quiz |
| `components/quiz-editor.tsx` | Quiz editor |
| `content/` | Ready-made quizzes, one file per quiz |
| `supabase/migrations/` | Tables, permissions, scoring |
| `proxy.ts` | Session refresh and redirect to sign-in |

## Run it locally

You need Node.js 22 or newer and a Supabase project (see [the database step](#1-database-in-supabase) below).

```bash
npm install
cp .env.example .env.local   # fill in the project URL and key
npm run dev                  # http://localhost:3000
```

### Add another language

1. Copy `lib/i18n/en.ts`, for example to `pl.ts`, and translate the lines.
2. Add the language to `lib/i18n/config.ts` and `lib/i18n/dictionaries.ts`. TypeScript points out any missing line.
3. Add quiz translations in the editor, where a tab for the new language appears.

## Deployment

### 1. Database in Supabase

1. Create a project on [supabase.com](https://supabase.com). Region: **West EU (Ireland)**, next to where the site's functions run.
2. In the **SQL Editor**, run both files from `supabase/migrations/`, the one with the earlier date first.
3. Turn off **Confirm email** in **Authentication → Sign In / Providers → Email**.

About step 3: the built-in Supabase mail only writes to members of your Supabase team, so with confirmation on, nobody else could sign up.
Once you connect your own SMTP server (**Authentication → Emails → SMTP Settings**), you can turn confirmation back on: the site supports it.
Password reset also needs SMTP.

### 2. Site on Vercel

1. Import the repository on [vercel.com/new](https://vercel.com/new).
2. Add two variables. In Supabase you find them behind the **Connect** button.

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://….supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` |

3. Press **Deploy**. If you change the variables later, deploy again.

The functions run in Dublin (`vercel.json`). For another Supabase region, change `dub1`.

### 3. Right after deployment

1. **Be the first to sign up: the first account becomes the admin.** You appoint other admins on the **Users** page.
2. On the quizzes page, press **Add 40 ready-made quizzes**. Only admins see this button, and it disappears once there is nothing left to add.
3. In Supabase, open **Authentication → URL Configuration**. Put the site address into **Site URL** and add `https://your-site.vercel.app/**` to **Redirect URLs**. The links in emails need this.

If someone else signed up first, run this in the SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

On the free plan, Supabase pauses a project after a week with almost no activity. The data stays, and a button in the dashboard resumes the project.
