// Supabase Edge Function: create-staff
// Lets a signed-in ADMIN create staff accounts (or reset a staff password) from the website.
// It runs on Supabase's servers, where the service-role key is available safely.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // 1. Who is calling? Must be a signed-in admin.
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '')
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return json({ error: 'Please sign in.' }, 401)
    const { data: me } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle()
    if (me?.role !== 'admin') return json({ error: 'Only an admin can do this.' }, 403)

    const b = await req.json()
    const password = String(b.password || '')
    if (password.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400)

    // 2a. Reset a staff member's password
    if (b.action === 'password') {
      const { error } = await admin.auth.admin.updateUserById(String(b.user_id), { password })
      return error ? json({ error: error.message }, 400) : json({ ok: true })
    }

    // 2b. Create a staff account
    const name = String(b.name || '').trim()
    const email = String(b.email || '').trim().toLowerCase()
    const role = b.role === 'admin' ? 'admin' : 'receptionist'
    if (name.length < 2 || !email.includes('@')) return json({ error: 'Enter a name and a valid email.' }, 400)

    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: name, phone: String(b.phone || '').trim() },
    })
    if (error) return json({ error: error.message }, 400)

    // The sign-up trigger made them a guest; promote them and remove the guest record.
    const id = data.user.id
    await admin.from('profiles').update({ role, full_name: name }).eq('id', id)
    await admin.from('guests').delete().eq('user_id', id)
    return json({ ok: true, id })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})