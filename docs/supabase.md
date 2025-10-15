## Supabase Integration

Queen City now ships with a Supabase client that is ready to talk to your backend as soon as the necessary environment variables are available.

### 1. Configure environment variables

Expo automatically exposes any variables that start with `EXPO_PUBLIC_`. Create a `.env.local` (or extend the existing `.env`) at the project root and add:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://ietdympuorcgyspylixl.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...<redacted>...
```

> ⚠️ Keep the anon key private. Do not commit your `.env.local` file.

### 2. Reference the values in `app.json` (optional)

If you prefer centralised configuration you can also surface the values through `app.json`:

```json
"expo": {
  "extra": {
    "supabaseUrl": "${EXPO_PUBLIC_SUPABASE_URL}",
    "supabaseAnonKey": "${EXPO_PUBLIC_SUPABASE_ANON_KEY}"
  }
}
```

### 3. Supabase client helper

The project exports a singleton client from `lib/supabase.ts`:

```ts
import { supabase, hasSupabaseConfig } from "../lib/supabase";

if (supabase) {
  const { data, error } = await supabase.from("posts").select("*");
}
```

When no credentials are present the helper stays `undefined` and logs a friendly warning in development. Use `hasSupabaseConfig` before performing network calls, or `getSupabaseClient()` to throw if the configuration is missing.

### 4. Suggested database shape

To mirror the current local data model create the following tables:

- `profiles`
  - `id` (`uuid`, primary key)
  - `username`, `display_name`, `avatar_url`, `bio`
- `posts`
  - `id` (`uuid`, primary key)
  - `user_id` (foreign key to `profiles.id`)
  - `content` (`text`)
  - `image_url`, `video_url`
  - `likes` (`integer`, default `0`)
  - `timestamp` (`timestamptz`, default `now()`)
  - `comments` (`jsonb`, optional). Store an array of comment objects `{ id, userId, userName, text, createdAt }`.

### 5. Roadmap

- `PostsContext` exposes `refreshFromSupabase()` and will auto-sync if the backend is configured.
- `AuthContext` pushes profile updates to the `profiles` table when credentials are present.
- Future work: hydrate the authenticated session from Supabase auth, move likes/comments into dedicated tables, and replace the local mock data.

### 6. Invite codes & magic-link signup

To let members enter a code and receive a Supabase email link, add a lightweight table plus an RPC helper:

```sql
create table if not exists public.invite_codes (
  code text primary key,
  email text not null,
  issued_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  last_requested_at timestamptz,
  request_count integer default 0,
  used_at timestamptz,
  disabled boolean default false,
  notes text
);

alter table public.invite_codes enable row level security;

create policy "Invite owners can view their invites"
  on public.invite_codes
  for select
  using (auth.uid() = issued_by);

create policy "Invite owners can issue invites"
  on public.invite_codes
  for insert
  with check (auth.uid() = issued_by);

create or replace function public.redeem_invite_code(code_input text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text := upper(trim(code_input));
  invite_record public.invite_codes%rowtype;
begin
  select * into invite_record
  from public.invite_codes
  where code = cleaned;

  if invite_record.code is null then
    raise exception 'Invite code not found.' using errcode = 'P0001';
  end if;

  if coalesce(invite_record.disabled, false) then
    raise exception 'Invite code has been disabled.' using errcode = 'P0001';
  end if;

  if invite_record.used_at is not null then
    raise exception 'Invite code has already been used.' using errcode = 'P0001';
  end if;

  update public.invite_codes
  set last_requested_at = now(),
      request_count = coalesce(request_count, 0) + 1
  where code = invite_record.code;

  return invite_record.email;
end;
$$;

grant execute on function public.redeem_invite_code(text) to anon, authenticated;
```

Populate `invite_codes` with the codes + email addresses you want to allow. The app uppercases the code automatically. When someone redeems a code we send the Supabase OTP email (`auth.signInWithOtp`); you can optionally mark `used_at` once the account is confirmed.

Members can mint at most three invites from the profile screen; leave historic rows in place so you can audit who vouched for each new account.

Refer back here as we continue fleshing out the backend story.
