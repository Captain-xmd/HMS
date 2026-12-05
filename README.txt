THE LUMIÈRE HOTEL — UPDATED WEBSITE
===================================

FILES
-----
index.html   Public hotel website, staff login and protected staff dashboard.
style.css    Shared responsive styling and guest portal styling.
app.js       Existing hotel management system with updated guest/staff routing.
guest.html   Dedicated guest portal page.
guest.js     Guest portal: availability, booking, reservations, cancellation and M-PESA instructions.

SUPABASE
--------
Project URL: https://eepumxaqesvxgidhabwo.supabase.co
The publishable key is configured in app.js and guest.js.
Never put a Supabase service_role key in browser code.

HOTEL
-----
Name: THE LUMIÈRE HOTEL
Phone: +254 115 261 263
M-PESA Paybill: 44500
Account number: guest's booking reference

DEPLOY
------
Upload all five files to the same public web folder (for example, the root of your hosting site).
Open index.html. Guests sign in/register there; after successful login they are redirected to guest.html.
Staff accounts with approved admin/receptionist roles remain on index.html and enter the staff dashboard.

IMPORTANT DATABASE ASSUMPTIONS
------------------------------
This build preserves the existing project schema and RPC signatures:
- profiles: id, full_name, role, approved
- guests: user_id, name, phone, id
- bookings: guest_id, room_id, check_in, check_out, total, status
- rooms: id, room_no, type, price, description, image_url
- RPC available_rooms(p_in, p_out)
- RPC book_room(p_room, p_in, p_out, p_phone)
- RPC cancel_my_booking(p_id)

The guest portal expects a guest row to be created for each guest account (as the existing booking workflow did).
If your database uses different column names, adjust the relevant query in guest.js to match your actual schema.

SECURITY
--------
RLS must remain enabled. Public users should not be allowed to insert/update/delete rooms.
Guest booking access should be granted only through secure RPCs that verify auth.uid() and booking ownership.
Staff table permissions must be enforced by RLS, not only by hiding UI controls.
