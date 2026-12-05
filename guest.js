
/* THE LUMIÈRE HOTEL — Guest Portal */
const SUPABASE_URL='https://eepumxaqesvxgidhabwo.supabase.co';
const SUPABASE_KEY='sb_publishable_mTCORybbtYwwVtSohKtQng_UbmLy7dl';
const HOTEL={name:'THE LUMIÈRE HOTEL',phone:'+254 115 261 263',paybill:'44500'};
const sb=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
document.body.classList.add('guest-page');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kes=n=>'KES '+Number(n||0).toLocaleString('en-KE');
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const plusDay=d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return x.toISOString().slice(0,10)};
const nightsBetween=(a,b)=>Math.max(1,Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5));
let user=null,profile=null,guest=null,rooms=[],bookings=[],checkIn=today(),checkOut=plusDay(today());
function toast(message,ok=false){const el=$('#toast');el.textContent=message;el.style.background=ok?'#166534':'#b42318';el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',4500)}
function shell(content){$('#guest-app').innerHTML=`<div class="guest-shell">
<header class="guest-nav"><a class="wordmark" href="index.html"><span class="brandmark">L</span><span><b>THE LUMIÈRE</b><small>HOTEL & RETREAT</small></span></a>
<nav><a href="#find-room">Find a room</a><a href="#my-reservations">My reservations</a><button class="btn g" onclick="guestLogout()">Sign out</button></nav></header>
<main class="guest-main">${content}</main>
<footer class="guest-footer"><b>THE LUMIÈRE HOTEL</b><p>Reservations: ${HOTEL.phone}</p><small>© ${new Date().getFullYear()} The Lumière Hotel</small></footer></div>`}
function showError(message){$('#guest-app').innerHTML=`<main class="guest-error"><h1>We couldn't open your guest portal</h1><p>${esc(message)}</p><a class="btn" href="index.html">Return to hotel website</a></main>`}
async function init(){
 if(!sb)return showError('Supabase is not configured.');
 const {data:{session},error}=await sb.auth.getSession();
 if(error)return showError(error.message);
 if(!session){location.replace('index.html?login=1');return}
 user=session.user;
 const {data:p,error:pe}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();
 if(pe)return showError('Unable to verify your account: '+pe.message);
 profile=p||{};
 if(profile.role && profile.role!=='guest'){
   location.replace('index.html');return;
 }
 const {data:g,error:ge}=await sb.from('guests').select('*').eq('user_id',user.id).maybeSingle();
 if(ge && !/row-level security/i.test(ge.message))return showError(ge.message);
 guest=g||null;
 await loadBookings();
 render();
}
async function loadBookings(){
 const {data:g,error:ge}=await sb.from('guests').select('*').eq('user_id',user.id).maybeSingle();
 if(!ge)guest=g||guest;
 if(!guest){bookings=[];return}
 const {data,error}=await sb.from('bookings').select('*').eq('guest_id',guest.id).order('check_in',{ascending:false});
 if(error){toast('Could not load reservations: '+error.message);bookings=[]}else bookings=data||[];
}
async function findRooms(){
 checkIn=$('#guest-in').value;checkOut=$('#guest-out').value;
 if(!checkIn||!checkOut||checkOut<=checkIn)return toast('Choose a check-out date after check-in.');
 const status=$('#guest-room-status');status.textContent='Checking availability…';
 const {data,error}=await sb.rpc('available_rooms',{p_in:checkIn,p_out:checkOut});
 if(error){status.textContent='';return toast(error.message)}
 rooms=data||[];status.textContent=rooms.length?`${rooms.length} room(s) available for ${checkIn} to ${checkOut}.`:'No rooms are available for those dates.';
 $('#guest-room-list').innerHTML=rooms.map(r=>`<article class="guest-room">
 <div class="guest-room-photo">${r.image_url&&/^https?:\/\//i.test(r.image_url)?`<img src="${esc(r.image_url)}" alt="${esc(r.type)} room">`:'✦'}</div>
 <div class="guest-room-info"><span class="eyebrow">AVAILABLE ACCOMMODATION</span><h3>${esc(r.type)} · Room ${esc(r.room_no)}</h3>
 <p>${esc(r.description||'A comfortable room prepared for a restful stay.')}</p><strong>${kes(r.price)} <small>/ night</small></strong><small class="stay-total">${kes(r.price*nightsBetween(checkIn,checkOut))} for ${nightsBetween(checkIn,checkOut)} night(s)</small>
 <button class="btn" onclick="reserveRoom('${esc(r.id)}')">Reserve this room</button></div></article>`).join('');
}
async function reserveRoom(roomId){
 if(!user)return location.assign('index.html?login=1');
 const room=rooms.find(r=>r.id===roomId);if(!room)return;
 const phone=guest?.phone||profile.phone||'';
 $('#mb').innerHTML=`<h2>Confirm your reservation</h2><p>${esc(room.type)} · Room ${esc(room.room_no)}</p><p>${checkIn} to ${checkOut}</p><p><b>${kes(room.price)} per night</b></p><label>Contact phone<input id="reserve-phone" value="${esc(phone)}" placeholder="07xx xxx xxx"></label><p class="err" id="reserve-error"></p><div class="row"><button class="btn" id="reserve-submit" onclick="submitReservation('${esc(roomId)}')">Confirm booking</button><button class="btn g" onclick="closeGuestModal()">Close</button></div>`;
 $('#modal').classList.add('on');
}
async function submitReservation(roomId){
 const btn=$('#reserve-submit'),err=$('#reserve-error');btn.disabled=true;err.textContent='';
 const {data,error}=await sb.rpc('book_room',{p_room:roomId,p_in:checkIn,p_out:checkOut,p_phone:$('#reserve-phone').value.trim()});
 btn.disabled=false;
 if(error){err.textContent=error.message;return}
 closeGuestModal();
 await loadBookings();render();
 const ref=data?.reference||data?.booking_reference||'See My Reservations';
 $('#mb').innerHTML=`<h2>Reservation received</h2><p>Your booking reference</p><div class="ref">${esc(ref)}</div><p>${esc(data?.type||'Room')} · ${esc(data?.room_no||'')}</p><p>Stay: ${checkIn} to ${checkOut}</p><p><b>Total: ${kes(data?.total)}</b></p><div class="note">M-PESA Paybill: <b>${HOTEL.paybill}</b><br>Account number: <b>${esc(ref)}</b><br>Keep your booking reference and present it at reception.</div><button class="btn" onclick="closeGuestModal();document.querySelector('#my-reservations').scrollIntoView()">View my reservations</button>`;
 $('#modal').classList.add('on');
}
function closeGuestModal(){$('#modal').classList.remove('on')}
async function cancelReservation(id){
 if(!confirm('Cancel this reservation?'))return;
 const {error}=await sb.rpc('cancel_my_booking',{p_id:id});
 if(error)return toast(error.message);
 await loadBookings();render();toast('Reservation cancellation submitted.',true);
}
function render(){
 const name=profile.full_name||user.user_metadata?.full_name||user.email;
 const roomMap={}; // only room details returned by availability search are shown in the booking search
 shell(`<section class="guest-welcome"><span class="eyebrow">YOUR PRIVATE STAY SPACE</span><h1>Welcome back, ${esc(name)}.</h1><p>Manage your reservations and discover your next stay at The Lumière.</p><div class="welcome-stats"><div><b>${bookings.filter(b=>b.status==='Reserved').length}</b><small>UPCOMING</small></div><div><b>${bookings.filter(b=>b.status==='Checked-out').length}</b><small>PAST STAYS</small></div><div><b>${bookings.length}</b><small>TOTAL BOOKINGS</small></div></div></section>
 <section class="guest-booking" id="find-room"><div><span class="eyebrow">MAKE A RESERVATION</span><h2>Find your room</h2><p>Choose your dates to see available accommodation.</p></div>
 <div class="guest-date-form"><label>CHECK IN<input type="date" id="guest-in" min="${today()}" value="${checkIn}"></label><label>CHECK OUT<input type="date" id="guest-out" min="${plusDay(checkIn)}" value="${checkOut}"></label><button class="btn" onclick="findRooms()">CHECK AVAILABILITY</button></div>
 <p id="guest-room-status" class="guest-status"></p><div id="guest-room-list" class="guest-room-list"></div></section>
 <section class="guest-reservations" id="my-reservations"><span class="eyebrow">YOUR ACCOUNT</span><h2>My reservations</h2>
 ${bookings.length?`<div class="guest-booking-list">${bookings.map(b=>`<article class="booking-card"><div><small>BOOKING REFERENCE</small><b>${esc(b.reference||b.booking_reference||String(b.id).slice(0,8).toUpperCase())}</b></div><div><small>CHECK IN</small><b>${esc(b.check_in)}</b></div><div><small>CHECK OUT</small><b>${esc(b.check_out)}</b></div><div><small>NIGHTS</small><b>${nightsBetween(b.check_in,b.check_out)}</b></div><div><small>TOTAL</small><b>${kes(b.total)}</b></div><div><small>STATUS</small><b class="status st-${esc(String(b.status||"").toLowerCase().replace(/[^a-z]+/g,"-"))}">${esc(b.status)}</b></div>${b.status==='Reserved'?`<button class="btn g" onclick="cancelReservation('${esc(b.id)}')">Cancel reservation</button>`:''}</article>`).join('')}</div>`:'<div class="guest-empty"><h3>No reservations yet</h3><p>Your confirmed reservations will appear here.</p><a href="#find-room" class="btn">Find a room</a></div>'}
 </section>
 <section class="guest-help"><div><span class="eyebrow">NEED ASSISTANCE?</span><h2>We're here to help.</h2></div><p>Call <a href="tel:${HOTEL.phone.replace(/\s/g,'')}">${HOTEL.phone}</a> for booking support or questions about your stay.</p><div class="note">M-PESA Paybill: <b>${HOTEL.paybill}</b><br>Use your booking reference as the account number.</div></section>`);
}
async function guestLogout(){await sb.auth.signOut();location.replace('index.html')}
Object.assign(window,{findRooms,reserveRoom,submitReservation,closeGuestModal,cancelReservation,guestLogout});
init();
