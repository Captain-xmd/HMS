/* ====== 1. PASTE YOUR SUPABASE DETAILS HERE (Project Settings > API) ====== */
const SUPABASE_URL='https://eepumxaqesvxgidhabwo.supabase.co', SUPABASE_KEY='sb_publishable_mTCORybbtYwwVtSohKtQng_UbmLy7dl';
/* ====== YOUR HOTEL DETAILS ====== */
const HOTEL={name:'THE LUMIÈRE HOTEL',phone:'+254 115 261 263',pay:'M-PESA Paybill: 44500. Use your booking reference as the account number. You may also pay at reception.'};
/* ========================================================================== */
const sb=(typeof supabase!=='undefined'&&!SUPABASE_URL.startsWith('YOUR_'))?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
const $=s=>document.querySelector(s);
const T=['rooms','guests','bookings','payments','orders','housekeeping','staff','expenses','profiles'];
let D={},U=null,P='site',RP=1,LAMP=false,AUTH='in';T.forEach(t=>D[t]=[]);
const ds=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>ds(new Date());
let I=today(),O=ds(new Date(Date.now()+864e5)),N=1,R=[],PENDING=null,MSG='';
const kes=n=>'KES '+Number(n||0).toLocaleString();
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const GR=[['#1f2d25','#3b5243'],['#8a6f3a','#c2a56b'],['#2f4a3c','#5a7d68'],['#6b5530','#a98d55'],['#26352d','#4a6354'],['#7a4b2a','#b57a4a'],['#3a4a3f','#6d8574'],['#9a8153','#d8c69b'],['#2a3b31','#556b5c']];
function toast(m,ok){const t=$('#toast');t.textContent=m;t.style.background=ok?'#059669':'#e11d48';t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',4500)}
async function db(op){
  const{error}=await op;
  if(error){
    let message=error.message||'Database request failed';
    if(error.code==='42501' || /row-level security/i.test(message))
      message+=" — Supabase RLS denied this action. Check the authenticated user role and the table policy.";
    toast(message);return false
  }
  return true
}
async function reload(t){
  let q=sb.from(t).select('*');
  let result=await q.order('created_at',{ascending:false});
  // Some tables use another date field or have no created_at column.
  if(result.error && /created_at|column/i.test(result.error.message)) result=await sb.from(t).select('*');
  if(result.error){toast('Could not load '+t+': '+result.error.message);return false}
  D[t]=result.data||[];return true
}
async function loadAll(){await Promise.all((U.role=='admin'?T:T.slice(0,6)).map(reload))}
async function start(){
  if(!sb){draw();return}
  const{data:{session},error:sessionError}=await sb.auth.getSession();
  if(sessionError){toast(sessionError.message);draw();return}
  if(!session){U=null;if(P!=='login')P='site';draw();return}
  const{data:p,error:profileError}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
  if(profileError){toast('Could not verify your account role: '+profileError.message);return}
  U={id:session.user.id,name:p?.full_name||session.user.user_metadata?.full_name||session.user.email,role:p?.role||'guest',email:session.user.email};
  MSG='';
  if(U.role==='guest'){
    window.location.replace('guest.html');
    return;
  }
  if(!p || !p.approved && U.role!=='admin'){
    await sb.auth.signOut();
    U=null;P='site';draw();
    toast('Your staff account is not approved. Please contact the hotel administrator.');
    return;
  }
  P='dash';
  await loadAll();
  draw();
}
async function login(){
  if(!sb)return $('#le').textContent='Supabase is not configured.';
  $('#le').textContent='Signing in…';
  const{error}=await sb.auth.signInWithPassword({email:$('#lu').value.trim(),password:$('#lp').value});
  if(error)return $('#le').textContent=error.message;
  await start();
}
function setMode(m){AUTH=m;draw()}
function auth(){AUTH=='up'?signup():login()}
async function signup(){const e=$('#le'),name=$('#ln').value.trim(),ph=$('#lh').value.trim(),em=$('#lu').value.trim(),pw=$('#lp').value;
if(!sb)return e.textContent='Add your Supabase URL and anon key in index.html first.';
if(!name||!em)return e.textContent='Enter your name and email.';if(pw.length<6)return e.textContent='Password must be at least 6 characters.';
e.textContent='Creating account…';
const{data,error}=await sb.auth.signUp({email:em,password:pw,options:{data:{full_name:name,phone:ph},emailRedirectTo:location.href.split(/[?#]/)[0]}});
if(error)return e.textContent=error.message;
if(data.session)return start();
AUTH='in';draw();const m=$('#le');m.style.color='#6ee7b7';m.textContent='Account created. Check your email to confirm it, then sign in.'}
async function google(){if(!sb)return $('#le').textContent='Add your Supabase URL and anon key in index.html first.';
const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.href.split(/[?#]/)[0]}});if(error)$('#le').textContent=error.message}
async function acc(id,o){if(await db(sb.from('profiles').update(o).eq('id',id))){await reload('profiles');draw()}}
async function logout(){if(sb)await sb.auth.signOut();U=null;P='site';T.forEach(t=>D[t]=[]);draw()}
const M={
rooms:{t:'Rooms',f:[['room_no','Room no.'],['type','Category','select',['Single','Double','Deluxe','Suite']],['price','Price / night','number'],['status','Status','select',['Available','Occupied','Maintenance']],['description','Description (shown to customers)'],['image_url','Photo link (https://…)']]},
guests:{t:'Customers',f:[['name','Full name'],['phone','Phone'],['id_no','ID / Passport'],['email','Email']]},
staff:{t:'Staff',f:[['name','Name'],['role','Role','select',['Manager','Receptionist','Housekeeper','Chef','Waiter','Security']],['phone','Phone'],['salary','Salary','number']]},
orders:{t:'Restaurant orders',f:[['room','Room / Table'],['item','Items'],['amount','Amount','number'],['status','Status','select',['Pending','Served','Paid']]]},
housekeeping:{t:'Housekeeping',f:[['room','Room'],['task','Task'],['assigned','Assigned to'],['status','Status','select',['Pending','In progress','Done']]]},
expenses:{t:'Expenses',f:[['expense_date','Date','date'],['category','Category','select',['Utilities','Supplies','Salaries','Maintenance','Food','Other']],['description','Description'],['amount','Amount','number']]}};
const room=id=>D.rooms.find(r=>r.id==id)||{},guest=id=>D.guests.find(g=>g.id==id)||{};
const paid=b=>D.payments.filter(p=>p.booking_id==b.id).reduce((s,p)=>s+Number(p.amount),0),bal=b=>b.status=='Cancelled'?0:b.total-paid(b);
const nights=(i,o)=>Math.max(1,Math.round((new Date(o)-new Date(i))/864e5));
const cls=s=>({Available:'ok',Approved:'ok',Done:'ok',Paid:'ok','Checked-out':'ok',Served:'ok',Occupied:'wn',Reserved:'wn','In progress':'wn','Checked-in':'wn',Pending:'wn',Maintenance:'er',Cancelled:'er'}[s]||'');
const badge=s=>`<span class="bd ${cls(s)}">${esc(s)}</span>`;
const head=(t,x='')=>`<div class="hd"><h1>${t}</h1><div>${x}</div></div>`;
const tbl=(h,rows)=>`<div class="tw"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan=${h.length}>No records yet.</td></tr>`}</table></div>`;
const cb=()=>'<button class="btn g" onclick="closeM()">Close</button>';
function modal(h){$('#mb').innerHTML=h;$('#modal').classList.add('on')}
function closeM(){$('#modal').classList.remove('on')}
function theme(){const c=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=c=='dark'?'light':'dark'}
function lampToggle(){LAMP=!LAMP;$('#lw').classList.toggle('lit',LAMP)}
function loginHTML(){const up=AUTH=='up';return `<div class="lw ${LAMP?'lit':''}" id="lw"><div class="lamp"><div class="cone"></div><div class="shade"></div><div class="bulb"></div><div class="pole"></div><div class="foot"></div><button class="cord" aria-label="Pull the cord to switch the lamp" onclick="lampToggle()"><i></i></button></div><div class="lcard"><a class="back" onclick="go('site')">← Back to website</a><div class="brand">Luxury Hotel</div><p class="sub" style="margin:2px 0 0">${esc(MSG)||'Sign in, or create a guest account to book rooms.'}</p><div class="atabs"><button class="${up?'':'on'}" onclick="setMode('in')">Sign in</button><button class="${up?'on':''}" onclick="setMode('up')">Create account</button></div><button class="gg" onclick="google()"><b>G</b> Continue with Google</button><p class="or">or use your email</p>${up?'<label>Full name<input id="ln" autocomplete="name"></label><label>Phone (optional)<input id="lh" type="tel" autocomplete="tel"></label>':''}<label>Email<input id="lu" type="email" autocomplete="username" onkeydown="if(event.key===\'Enter\')auth()"></label><label>Password<input id="lp" type="password" autocomplete="${up?'new-password':'current-password'}" onkeydown="if(event.key===\'Enter\')auth()"></label><p class="err" id="le">${sb?'':'Setup needed: add your Supabase URL and anon key in index.html.'}</p><button class="gbtn" onclick="auth()">${up?'Create account':'Sign in'}</button>${up?'<p class="sub" style="font-size:12px;margin:10px 0 0">Creating an account registers you as a guest, so you can book rooms and see your bookings.</p>':''}</div><p class="hint">Pull the cord to turn on the light</p></div>`}

const RG={Single:['#2f4a3c','#5a7d68','🛏️'],Double:['#26352d','#4a6354','🛌'],Deluxe:['#8a6f3a','#c2a56b','✨'],Suite:['#6b5530','#d8c69b','👑']};
function siteHTML(){const st=U&&U.role!='guest';
const nav=!U?`<a onclick="MSG='';go('login')">Sign in</a><a class="nav-cta" onclick="MSG='';AUTH='up';go('login')">Create account</a>`:(st?`<a onclick="go('dash')">Staff dashboard</a>`:`<a onclick="go('site')">Explore rooms</a><a onclick="go('mybookings')">My bookings</a>`)+`<a onclick="logout()">Sign out</a>`;
return `<div class="site"><div class="sn"><a class="wordmark" onclick="go('site')"><span class="brandmark">L</span><span><b>THE LUMIÈRE</b><small>HOTEL & RETREAT</small></span></a><button class="mobile-nav" onclick="document.querySelector('.sn span.navlinks').classList.toggle('show')">☰</button><span class="navlinks">${nav}</span></div>${P=='mybookings'?myHTML():homeHTML()}<footer><b>THE LUMIÈRE HOTEL</b><p>Thoughtful hospitality. Beautifully unforgettable stays.</p><span>Reservations: ${esc(HOTEL.phone)}</span><small>© ${new Date().getFullYear()} The Lumière Hotel. All rights reserved.</small></footer></div>`}
function homeHTML(){return `<section class="hero luxe-hero"><div class="hero-copy"><span class="eyebrow">WELCOME TO THE LUMIÈRE</span><h1>Stay somewhere<br><em>extraordinary.</em></h1><p>Slow down, settle in and experience warm hospitality with comfort in every detail.</p><a class="hero-link" href="#rooms">DISCOVER YOUR STAY <span>↓</span></a></div><div class="hero-bottom"><span>COMFORT · ELEGANCE · EXPERIENCE</span><span>YOUR HOME AWAY FROM HOME</span></div></section><section class="booking-wrap"><div class="booking-intro"><span class="eyebrow">PLAN YOUR VISIT</span><h2>Find your perfect stay</h2><p>Choose your dates to explore rooms available for your visit.</p></div><div class="search luxe-search"><label>CHECK IN<input type="date" id="din" min="${today()}" value="${I}" onchange="fixDates()"></label><label>CHECK OUT<input type="date" id="dout" min="${I}" value="${O}"></label><button class="btn" onclick="search()">CHECK AVAILABILITY <span>→</span></button></div></section><section class="sm room-section" id="rooms"><div class="section-heading"><div><span class="eyebrow">ACCOMMODATION</span><h2>Rooms made for unwinding</h2><p class="sub2" id="rs">Explore our rooms and find the right space for you.</p></div><span class="section-number">01 / STAY</span></div><div class="grid" id="grid"></div></section><section class="experience"><div class="experience-photo"></div><div class="experience-copy"><span class="eyebrow">THE LUMIÈRE EXPERIENCE</span><h2>A little more than a place to sleep.</h2><p>From a welcoming arrival to a restful night, we make the details matter. Enjoy a calm, comfortable space and attentive service throughout your stay.</p><div class="amenities"><div><b>✦</b><span>Comfortable rooms</span></div><div><b>✦</b><span>Warm hospitality</span></div><div><b>✦</b><span>Easy reservations</span></div><div><b>✦</b><span>Personal service</span></div></div><a class="text-link" href="#rooms">FIND YOUR ROOM →</a></div></section><section class="promise"><div><span class="eyebrow">BOOK WITH CONFIDENCE</span><h2>Your comfort comes first.</h2></div><div class="promise-item"><b>01</b><span><strong>Simple booking</strong><small>Reserve your room online in just a few steps.</small></span></div><div class="promise-item"><b>02</b><span><strong>Clear pricing</strong><small>See your room rate and booking total before confirming.</small></span></div><div class="promise-item"><b>03</b><span><strong>Stay in control</strong><small>Sign in any time to view your reservations.</small></span></div></section>`}
function fixDates(){I=$('#din').value;if(I&&$('#dout').value<=I)$('#dout').value=ds(new Date(new Date(I).getTime()+864e5));$('#dout').min=I}
async function search(){const g=$('#grid');if(!g)return;
if(!sb)return $('#rs').textContent='Setup needed: add your Supabase URL and anon key at the top of index.html.';
I=$('#din').value;O=$('#dout').value;
if(!I||!O||O<=I)return $('#rs').textContent='Please choose a check-out date after your check-in date.';
N=Math.round((new Date(O)-new Date(I))/864e5);$('#rs').textContent='Searching…';
const{data,error}=await sb.rpc('available_rooms',{p_in:I,p_out:O});
if(!$('#grid'))return;
if(error){g.innerHTML='';return $('#rs').textContent='Could not load rooms: '+error.message}
R=data;$('#rs').textContent=R.length?`${R.length} room(s) free for ${N} night(s): ${I} to ${O}`:'No rooms are free for those dates yet. Try other dates.';
g.innerHTML=R.map(r=>{const c=RG[r.type]||RG.Single,img=/^https?:\/\//.test(r.image_url||'')?`<img src="${esc(r.image_url)}" alt="" onerror="this.remove()">`:'';
return `<div class="room"><div class="ph" style="--a:${c[0]};--b:${c[1]}">${c[2]}${img}</div><div class="rb"><h3>${esc(r.type)} · Room ${esc(r.room_no)}</h3><p>${esc(r.description||'Comfortable, clean and quiet.')}</p><div><b>${kes(r.price)}</b><small> / night</small><br><small>${kes(r.price*N)} for ${N} night(s)</small></div><button class="btn" onclick="openBook('${r.id}')">Book this room</button></div></div>`}).join('')}
function openBook(id){const r=R.find(x=>x.id==id);if(!r)return;
if(!U){PENDING=id;AUTH='up';MSG='Create a guest account or sign in to reserve this room.';return go('login')}
const g=D.guests.find(x=>x.user_id==U.id)||{};
modal(`<h3>Book ${esc(r.type)} · Room ${esc(r.room_no)}</h3><p>${I} to ${O} · ${N} night(s) · <b>${kes(r.price*N)}</b></p><p>Guest: <b>${esc(U.name)}</b></p><label>Phone number<input id="bp" type="tel" value="${esc(g.phone||'')}" placeholder="0712 345 678"></label><p class="err" id="er"></p><div class="row"><button class="btn" id="bb" onclick="book('${r.id}')">Confirm booking</button>${cb()}</div>`)}
async function book(id){const b=$('#bb');b.disabled=true;$('#er').textContent='';
const{data,error}=await sb.rpc('book_room',{p_room:id,p_in:I,p_out:O,p_phone:$('#bp').value});
b.disabled=false;if(error)return $('#er').textContent=error.message;
await Promise.all(['bookings','guests'].map(reload));
modal(`<h3>🎉 Room reserved!</h3><p>Your booking reference:</p><div class="ref">${esc(data.reference)}</div><p>${esc(data.type)} · Room ${esc(data.room_no)}<br>${I} to ${O} (${data.nights} night(s))<br><b>Total: ${kes(data.total)}</b></p><div class="note">${esc(HOTEL.pay)}<br>Keep your reference and show it at reception.</div><div class="row"><button class="btn" onclick="closeM();search()">Done</button>${U.role=='guest'?`<button class="btn g" onclick="closeM();go('mybookings')">My bookings</button>`:''}</div>`)}
async function cancelMine(id){if(await db(sb.rpc('cancel_my_booking',{p_id:id}))){await reload('bookings');draw()}}
async function fn(body){const{data,error}=await sb.functions.invoke('create-staff',{body});
if(error){let m=error.message;try{m=(await error.context.json()).error||m}catch(e){}if(/Edge Function|fetch/i.test(m))m+=' (deploy the create-staff function – see README)';return{error:m}}return data}
function staffForm(){modal(`<h3>Create staff account</h3><label>Full name<input id="s_n"></label><label>Email<input id="s_e" type="email"></label><label>Phone (optional)<input id="s_p" type="tel"></label><label>Role<select id="s_r"><option value="receptionist">Receptionist</option><option value="admin">Admin</option></select></label><label>Temporary password (at least 8 characters)<input id="s_w"></label><p class="err" id="er"></p><div class="row"><button class="btn" id="sv2" onclick="staffSave()">Create account</button>${cb()}</div><p style="color:var(--mu);font-size:12px">Give the person this email and password. They sign in on this website and go straight to the dashboard.</p>`)}
async function staffSave(){const b=$('#sv2');b.disabled=true;$('#er').textContent='';
const r=await fn({action:'create',name:$('#s_n').value,email:$('#s_e').value,phone:$('#s_p').value,role:$('#s_r').value,password:$('#s_w').value});
b.disabled=false;if(r.error)return $('#er').textContent=r.error;
await reload('profiles');closeM();draw();toast('Staff account created',1)}
function pwForm(id){modal(`<h3>Set a new password</h3><label>New password (at least 8 characters)<input id="s_w"></label><p class="err" id="er"></p><div class="row"><button class="btn" id="sv2" onclick="pwSave('${id}')">Save</button>${cb()}</div>`)}
async function pwSave(id){const b=$('#sv2');b.disabled=true;const r=await fn({action:'password',user_id:id,password:$('#s_w').value});
b.disabled=false;if(r.error)return $('#er').textContent=r.error;closeM();toast('Password updated',1)}
const NAV=[['dash','📊','Dashboard'],['bookings','🛎️','Reservations'],['rooms','🛏️','Rooms'],['guests','👥','Customers'],['payments','💳','Payments & billing'],['orders','🍽️','Restaurant'],['housekeeping','🧹','Housekeeping'],['expenses','💸','Expenses','a'],['staff','🧑‍💼','Staff','a'],['accounts','🔐','Accounts','a'],['reports','📈','Reports']];
function go(p){P=p;draw()}
function draw(){
if(P=='login'){$('#app').innerHTML=loginHTML();return}
const staff=U&&U.role!='guest';
if(!U)P='site';else if(U.role==='guest'){window.location.replace('guest.html');return}
if(!staff||P=='site'){$('#app').innerHTML=siteHTML();if(P=='site')search();return}
if(!V[P]||((NAV.find(n=>n[0]==P)||[])[3]&&U.role!='admin'))P='dash';
$('#app').innerHTML=`<aside id="sd"><h2>🏨 Luxury Hotel</h2>${NAV.filter(n=>!n[3]||U.role=='admin').map(n=>`<a class="${P==n[0]?'on':''}" onclick="go('${n[0]}')">${n[1]} ${n[2]}</a>`).join('')}<a onclick="go('site')">🌐 Website</a><div class="sp"></div><small>${esc(U.name)} (${U.role})</small><a onclick="logout()">🚪 Sign out</a></aside><main><div class="top"><button class="btn g mb" onclick="$('#sd').classList.toggle('open')">☰ Menu</button><span></span><button class="btn g" onclick="theme()">🌓 Dark / light</button></div>${V[P]()}</main>`}
function list(col){const c=M[col],canManage=col!=='rooms'||U.role==='admin';const tools=canManage?((col=='rooms'?'<button class="btn g" onclick="bulkForm()">+ Add many</button> ':'')+`<button class="btn" onclick="form('${col}')">+ Add</button>`):'';return head(c.t,tools)+tbl(c.f.map(f=>f[1]).concat(['']),D[col].map(r=>c.f.map(([k,,t])=>k=='status'?badge(r[k]):t=='number'?kes(r[k]):k=='image_url'?(r[k]?'🖼️':''):k=='description'?esc(String(r[k]||'').slice(0,40)):esc(r[k])).concat([canManage?`<button class="btn g s" onclick="form('${col}','${r.id}')">Edit</button><button class="btn d s" onclick="del('${col}','${r.id}',this)">Delete</button>`:'View only'])))}
function form(col,id){const c=M[col],r=D[col].find(x=>x.id==id)||{};
modal(`<h3>${id?'Edit':'Add'} – ${c.t}</h3>`+c.f.map(([k,l,t,o])=>`<label>${l}${t=='select'?`<select id="f_${k}">${o.map(x=>`<option${x==r[k]?' selected':''}>${x}</option>`).join('')}</select>`:`<input id="f_${k}" type="${t||'text'}" value="${esc(r[k]??(t=='date'?today():''))}">`}</label>`).join('')+`<div class="row"><button class="btn" onclick="sv('${col}','${id||''}')">Save</button>${cb()}</div>`)}
async function sv(col,id){const o={};M[col].f.forEach(([k,,t])=>{const v=$('#f_'+k).value;o[k]=t=='number'?Number(v)||0:v});
const ok=await db(id?sb.from(col).update(o).eq('id',id):sb.from(col).insert(o));if(!ok)return;await reload(col);closeM();draw()}
async function del(col,id,b){if(!b.dataset.s){b.dataset.s=1;b.textContent='Sure?';return}if(await db(sb.from(col).delete().eq('id',id))){await reload(col);draw()}}
function bulkForm(){modal(`<h3>Add many rooms</h3><p style="color:var(--mu)">Example: prefix 1, from 1 to 10 creates rooms 101 to 110.</p><label>Floor / prefix<input id="k_p" value="1"></label><div class="row"><label style="flex:1">From<input id="k_f" type="number" value="1"></label><label style="flex:1">To<input id="k_t" type="number" value="10"></label></div><label>Category<select id="k_c"><option>Single</option><option>Double</option><option>Deluxe</option><option>Suite</option></select></label><label>Price / night (KES)<input id="k_$" type="number" value="3500"></label><p class="err" id="er"></p><div class="row"><button class="btn" onclick="bulkSave()">Create rooms</button>${cb()}</div>`)}
async function bulkSave(){const f=+$('#k_f').value,t=+$('#k_t').value,e=$('#er');
if(!(f>=0&&t>=f&&t-f<100))return e.textContent='Use a range of up to 100 rooms.';
const rows=[];for(let n=f;n<=t;n++){const no=$('#k_p').value.trim()+String(n).padStart(2,'0');if(!D.rooms.some(r=>r.room_no==no))rows.push({room_no:no,type:$('#k_c').value,price:Number($('#k_$').value)||0,status:'Available'})}
if(!rows.length)return e.textContent='Those room numbers already exist.';
if(!await db(sb.from('rooms').insert(rows)))return;await reload('rooms');closeM();draw();toast(rows.length+' rooms added',1)}
function acts(b){const i=`<button class="btn g s" onclick="inv('${b.id}')">Invoice</button>`;
if(b.status=='Reserved')return `<button class="btn s" onclick="st('${b.id}','Checked-in')">Check-in</button><button class="btn d s" onclick="st('${b.id}','Cancelled')">Cancel</button>`+i;
if(b.status=='Checked-in')return `<button class="btn s" onclick="pform('${b.id}')">Pay</button><button class="btn s" onclick="st('${b.id}','Checked-out')">Check-out</button>`+i;
return i}
async function st(id,s){const b=D.bookings.find(x=>x.id==id);
if(!await db(sb.from('bookings').update({status:s}).eq('id',id)))return;
if(s=='Checked-in')await db(sb.from('rooms').update({status:'Occupied'}).eq('id',b.room_id));
if(s=='Checked-out'){await db(sb.from('rooms').update({status:'Available'}).eq('id',b.room_id));await db(sb.from('housekeeping').insert({room:room(b.room_id).room_no,task:'Clean after check-out',assigned:'',status:'Pending'}))}
await Promise.all(['bookings','rooms','housekeeping'].map(reload));draw()}
function bform(){if(!D.guests.length||!D.rooms.length)return modal('<p>Add at least one customer and one room first.</p>'+cb());
modal(`<h3>New reservation</h3><label>Guest<select id="b_g">${D.guests.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></label><label>Room<select id="b_r">${D.rooms.filter(r=>r.status!='Maintenance').map(r=>`<option value="${r.id}">${esc(r.room_no)} – ${esc(r.type)} (${kes(r.price)})</option>`).join('')}</select></label><label>Check-in<input id="b_i" type="date" value="${today()}"></label><label>Check-out<input id="b_o" type="date" value="${ds(new Date(Date.now()+864e5))}"></label><p class="err" id="er"></p><div class="row"><button class="btn" onclick="bsave()">Book</button>${cb()}</div>`)}
async function bsave(){const i=$('#b_i').value,o=$('#b_o').value,rid=$('#b_r').value,e=$('#er');
if(!i||!o||o<=i)return e.textContent='Check-out must be after check-in.';
if(D.bookings.some(x=>x.room_id==rid&&['Reserved','Checked-in'].includes(x.status)&&x.check_in<o&&x.check_out>i))return e.textContent='That room is already booked for these dates.';
if(!await db(sb.from('bookings').insert({guest_id:$('#b_g').value,room_id:rid,check_in:i,check_out:o,total:nights(i,o)*room(rid).price})))return;
await reload('bookings');closeM();draw()}
function pform(bid){const b=D.bookings.find(x=>x.id==bid);
modal(`<h3>Record payment</h3><p>Balance: <b>${kes(bal(b))}</b></p><label>Amount (KES)<input id="p_a" type="number" value="${bal(b)}"></label><label>Method<select id="p_m"><option>Cash</option><option>M-PESA</option><option>Card</option><option>Bank</option></select></label><label>Reference / M-PESA code<input id="p_r"></label><p class="err" id="er"></p><div class="row"><button class="btn" onclick="psave('${bid}')">Save</button>${cb()}</div>`)}
async function psave(bid){const a=Number($('#p_a').value);if(!(a>0))return $('#er').textContent='Enter an amount above zero.';
if(!await db(sb.from('payments').insert({booking_id:bid,amount:a,method:$('#p_m').value,reference:$('#p_r').value.trim()})))return;await reload('payments');closeM();draw()}
function inv(id){const b=D.bookings.find(x=>x.id==id),g=guest(b.guest_id),r=room(b.room_id),ps=D.payments.filter(p=>p.booking_id==id),n=nights(b.check_in,b.check_out);
modal(`<div class="inv"><h3>🏨 Luxury Hotel – Invoice INV-${id.slice(0,6).toUpperCase()}</h3><p>Date: ${today()}</p><p><b>${esc(g.name)}</b> · ${esc(g.phone)}</p><hr><p>Room ${esc(r.room_no)} (${esc(r.type)})</p><p>${b.check_in} to ${b.check_out} · ${n} night(s) × ${kes(r.price)}</p><p><b>Total: ${kes(b.total)}</b></p><hr>${ps.map(p=>`<p>${p.paid_on} · ${esc(p.method)} ${esc(p.reference)} <span style="float:right">${kes(p.amount)}</span></p>`).join('')||'<p>No payments yet.</p>'}<hr><p>Paid: ${kes(paid(b))}</p><p><b>Balance due: ${kes(bal(b))}</b></p></div><div class="row noprint">${cb()}</div>`)}
function rec(id){const p=D.payments.find(x=>x.id==id),b=D.bookings.find(x=>x.id==p.booking_id)||{};
modal(`<div class="inv"><h3>🧾 Luxury Hotel – Receipt RC-${id.slice(0,6).toUpperCase()}</h3><p>Date: ${p.paid_on}</p><p>Received from <b>${esc(guest(b.guest_id).name)}</b></p><p>Room ${esc(room(b.room_id).room_no)} · ${esc(p.method)} ${esc(p.reference)}</p><p><b>Amount: ${kes(p.amount)}</b></p><p>Remaining balance: ${kes(bal(b))}</p><p>Thank you for staying with us.</p></div><div class="row noprint">${cb()}</div>`)}
const cards=a=>`<div class="cards">${a.map(([x,y],i)=>`<div class="card" style="--a:${GR[i%9][0]};--b:${GR[i%9][1]}"><small>${x}</small><b>${y}</b></div>`).join('')}</div>`;
function rep(){const n=[1,7,30][RP==1?0:RP==7?1:2],from=ds(new Date(Date.now()-(n-1)*864e5)),inr=d=>d>=from;
const ps=D.payments.filter(p=>inr(p.paid_on)),sum=a=>a.reduce((s,x)=>s+Number(x.amount),0),rev=sum(ps),food=sum(D.orders.filter(o=>o.status=='Paid'&&inr(o.order_date))),ex=sum(D.expenses.filter(e=>inr(e.expense_date)));
const by={};ps.forEach(p=>by[p.method]=(by[p.method]||0)+Number(p.amount));
return head('Reports',`<div class="tabs">${[[1,'Daily'],[7,'Weekly'],[30,'Monthly']].map(([v,l])=>`<button class="btn g ${RP==v?'on':''}" onclick="RP=${v};draw()">${l}</button>`).join('')}</div>`)+`<p style="color:var(--mu)">From ${from} to ${today()}</p>`+cards([['Room revenue',kes(rev)],['Restaurant sales',kes(food)],['Expenses',U.role=='admin'?kes(ex):'Admin only'],['Net income',U.role=='admin'?kes(rev+food-ex):'Admin only'],['New bookings',D.bookings.filter(b=>inr(b.created_on)).length],['Check-ins',D.bookings.filter(b=>['Checked-in','Checked-out'].includes(b.status)&&inr(b.check_in)).length]])+`<div class="panel"><h3>Payments by method</h3>${Object.keys(by).length?tbl(['Method','Total'],Object.entries(by).map(([k,v])=>[esc(k),kes(v)])):'<p>No payments in this period.</p>'}</div>`}
const V={
dash(){const R=D.rooms,occ=R.filter(r=>r.status=='Occupied').length,t=today(),rev=d=>D.payments.filter(p=>p.paid_on==d).reduce((s,p)=>s+Number(p.amount),0);
const days=[...Array(7)].map((_,i)=>ds(new Date(Date.now()-(6-i)*864e5))),vals=days.map(rev),mx=Math.max(...vals,1),stt=s=>R.filter(r=>r.status==s).length,due=D.bookings.reduce((s,b)=>s+bal(b),0);
return head('Dashboard')+cards([['Total rooms',R.length],['Occupied',occ],['Available',stt('Available')],['Maintenance',stt('Maintenance')],['Occupancy',(R.length?Math.round(occ/R.length*100):0)+'%'],['Check-ins today',D.bookings.filter(b=>b.check_in==t&&b.status=='Reserved').length],['Check-outs today',D.bookings.filter(b=>b.check_out==t&&b.status=='Checked-in').length],['Revenue today',kes(rev(t))],['Unpaid balances',kes(due)]])+`<div class="panel"><h3>Revenue – last 7 days</h3><div class="bars">${vals.map((v,i)=>`<div><span>${v||''}</span><i style="height:${v/mx*100}%"></i><span>${days[i].slice(5)}</span></div>`).join('')}</div></div>`},
bookings(){return head('Reservations',`<button class="btn" onclick="bform()">+ New booking</button>`)+tbl(['Guest','Room','Check-in','Check-out','Total','Paid','Balance','Status',''],[...D.bookings].reverse().map(b=>[esc(guest(b.guest_id).name)+(b.source=='Online'?' <span class="bd">Online</span>':'')+' <small style="color:var(--mu)">#'+b.id.slice(0,6).toUpperCase()+'</small>',esc(room(b.room_id).room_no),b.check_in,b.check_out,kes(b.total),kes(paid(b)),kes(bal(b)),badge(b.status),acts(b)]))},
payments(){const u=D.bookings.filter(b=>bal(b)>0);
return head('Payments & billing')+`<h3>Unpaid balances</h3>`+tbl(['Guest','Room','Total','Balance','Status',''],u.map(b=>[esc(guest(b.guest_id).name),esc(room(b.room_id).room_no),kes(b.total),kes(bal(b)),badge(b.status),`<button class="btn s" onclick="pform('${b.id}')">Record payment</button><button class="btn g s" onclick="inv('${b.id}')">Invoice</button>`]))+`<h3>Payment history</h3>`+tbl(['Date','Guest','Method','Reference','Amount',''],[...D.payments].reverse().map(p=>{const b=D.bookings.find(x=>x.id==p.booking_id)||{};return[p.paid_on,esc(guest(b.guest_id).name),esc(p.method),esc(p.reference),kes(p.amount),`<button class="btn g s" onclick="rec('${p.id}')">Receipt</button>`]}))},
reports:rep,
accounts(){return head('Accounts','<button class="btn" onclick="staffForm()">+ Create staff account</button>')+'<p style="color:var(--mu)">Anyone who registers on the website is a guest. Create your employees’ accounts here.</p>'+tbl(['Name','Email','Role',''],D.profiles.map(p=>[esc(p.full_name),esc(p.email),badge(p.role),p.id==U.id?'You':(p.role!='guest'?`<button class="btn g s" onclick="pwForm('${p.id}')">Set password</button>`:'')+['guest','receptionist','admin'].filter(r=>r!=p.role).map(r=>`<button class="btn g s" onclick="acc('${p.id}',{role:'${r}'})">Make ${r}</button>`).join('')]))}};
['rooms','guests','staff','orders','housekeeping','expenses'].forEach(c=>V[c]=()=>list(c));
if(new URLSearchParams(location.search).get('login')==='1')P='login';
if(sb)start();else draw();
// Inline controls in this project call these functions by name.
Object.assign(window,{
  go,draw,login,auth,signup,google,setMode,lampToggle,logout,theme,
  search,fixDates,openBook,book,cancelMine,closeM,modal,form,sv,del,bulkForm,bulkSave,
  bform,bsave,pform,psave,inv,rec,st,staffForm,staffSave,pwForm,pwSave,acc,toast
});
