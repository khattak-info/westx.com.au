# westx.com.au

WestX is a facilities management portal for Western Sydney, with a public
services site, contractor onboarding and a role-based operations dashboard.

## Requirements

- Node.js 20.9 or newer
- npm
- A Supabase project

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the project URL, anon key and
   service-role key from Supabase. Keep the service-role key private; it is only
   used by server-side application registration and must never use a
   `NEXT_PUBLIC_` prefix.
3. Apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor
   or with the Supabase CLI. It creates the tables, role/status enums, private
   storage buckets, auth profile trigger and row-level security policies.
4. In Supabase Auth, set the site URL to your application URL and configure the
   email confirmation redirect to the application. Applicants must confirm
   their email before signing in.
5. Start the app with `npm run dev`.

The first administrator must be promoted by an existing trusted Supabase
project owner in the SQL editor after creating and confirming that account:

```sql
update public.profiles
set role = 'admin'
where email = 'admin@example.com';
```

Verify the affected account before running this statement. Administrators can
then promote other profiles to `manager` or `business_developer` from a
privileged administrative workflow.

## Portal roles

- Applicants can view their own application and jobs assigned specifically to
  them.
- Managers can view their assigned applicants and the related jobs.
- Business developers can create jobs, assign approved applicants and track
  jobs they created.
- Administrators can review applications, open private onboarding documents
  using short-lived signed URLs, assign managers and oversee all jobs.

The Supabase policies are the authorization boundary for database and storage
access. The browser only receives the anon key; the service-role key is used
only in server routes and is not exposed to the client.

## Checks

- `npm run lint`
- `npm run typecheck`
- `npm run build`
