# Luxury Hotel – Hotel Management System (Supabase)

Files:
- `index.html` – the whole app (colourful dashboard + animated lamp login)
- `supabase_schema.sql` – database tables, roles and security rules

## Setup (about 10 minutes)

1. Create a free project at https://supabase.com
2. Open **SQL Editor > New query**, paste all of `supabase_schema.sql`, click **Run**.
3. Open **Authentication > Users > Add user > Create new user**. Enter an email and password and tick **Auto Confirm User**.
   - The **first** user you create becomes the **admin**.
   - Every later user becomes a **receptionist** (no access to Staff or Expenses).
   - To promote someone, change `role` to `admin` in **Table Editor > profiles**.
4. Open **Project Settings > API**. Copy the **Project URL** and the **anon public** key.
5. Open `index.html`, find the line starting `const SUPABASE_URL=` near the top of the script, and paste both values.
6. Run it. Either double-click `index.html`, or serve the folder:
   `python -m http.server 8000` then open http://localhost:8000
7. Pull the lamp cord, then sign in with the user from step 3.

## Sign in with Google
1. In Google Cloud Console (https://console.cloud.google.com) go to **APIs & Services > Credentials > Create credentials > OAuth client ID**, type **Web application**.
2. Under **Authorized redirect URIs** add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` (shown on Supabase's Google provider page).
3. In Supabase go to **Authentication > Providers > Google**, switch it on, and paste the Client ID and Client Secret.
4. In **Authentication > URL Configuration** set **Site URL** to where the app runs (for example `http://localhost:8000` or your hosted address) and add it to **Redirect URLs**.
5. Google sign-in does not work when `index.html` is opened as a file. Use `python -m http.server 8000` or host it online.

If you already ran the first version of the schema, run `upgrade_signup.sql` once in the SQL Editor.

## Putting it online
Drag the `luxury-hotel` folder onto Netlify Drop, or push it to GitHub Pages or Vercel. In Supabase, under **Authentication > URL Configuration**, add your site address.

## Security notes
- The anon key is safe to put in the page because Row Level Security in the SQL file blocks anyone who is not signed in.
- Never put the `service_role` key in `index.html`.
- Anyone can create an account on the login page, but a new account cannot see any hotel data until an admin approves it under **Accounts** in the sidebar. The very first account created becomes the admin and is approved automatically.

## M-PESA
Payments are recorded with the M-PESA transaction code. Automatic STK push needs a Supabase Edge Function that calls the Safaricom Daraja API with your own Daraja keys. It can be added as a next step.
