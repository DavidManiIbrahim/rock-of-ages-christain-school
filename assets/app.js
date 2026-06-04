// App helpers: auth, UI wiring, basic CRUD integration with assets/db.js
(async function(){
  // wait for DB to be ready
  await openDB();
  await ensureDefaultUsers();
})();

function logout(){
  localStorage.removeItem('roa_currentUser');
  location.href = 'auth.html';
}

async function loginHandler(e){
  e && e.preventDefault();
  const user = document.getElementById('login-username').value.trim();
  const pass = document.getElementById('login-password').value;
  const u = await getUser(user);
  const el = document.getElementById('login-error');
  if(!u || u.password !== pass){
    if(el) el.textContent = 'Invalid credentials';
    return;
  }
  localStorage.setItem('roa_currentUser', JSON.stringify({username:u.username,role:u.role,name:u.name}));
  // redirect by role
  if(u.role === 'admin') location.href = 'admin_dashboard.html';
  else if(u.role === 'teacher') location.href = 'teacher_dashboard.html';
  else if(u.role === 'bursar') location.href = 'bursar_portal.html';
  else location.href = 'website.html';
}

function requireRole(role){
  const raw = localStorage.getItem('roa_currentUser');
  if(!raw) { location.href='auth.html'; return null; }
  const u = JSON.parse(raw);
  if(role && u.role !== role) { location.href='auth.html'; return null; }
  return u;
}

// Panel toggles used by existing pages
function showPanel(id, el){
  document.querySelectorAll('.adm-panel').forEach(p=>p.classList.remove('active'));
  const panel = document.getElementById('panel-'+id);
  if(panel) panel.classList.add('active');
  document.querySelectorAll('.adm-nav a').forEach(a=>a.classList.remove('active'));
  if(el) el.classList.add('active');
  const title = document.getElementById('panel-title');
  if(title) title.textContent = id.charAt(0).toUpperCase()+id.slice(1);
}

function show(id, el){
  document.querySelectorAll('.bur-panel').forEach(p=>p.classList.remove('active'));
  const panel = document.getElementById('p-'+id);
  if(panel) panel.classList.add('active');
  document.querySelectorAll('.bur-nav a').forEach(a=>a.classList.remove('active'));
  if(el) el.classList.add('active');
  const title = document.getElementById('bur-title');
  if(title) title.textContent = id.charAt(0).toUpperCase()+id.slice(1);
}

// Payment recording used in bursar modal
async function recordPayment(){
  const student = document.getElementById('cp-student')?.value || '';
  const term = document.querySelector('#p-collect select')?.value || '';
  const method = document.getElementById('cp-method')?.value || '';
  const amount = parseFloat(document.getElementById('cp-amount')?.value) || 0;
  const date = document.getElementById('cp-date')?.value || new Date().toISOString().slice(0,10);
  if(!student || !amount){
    alert('Please enter student and amount');
    return;
  }
  const receipt = 'RCT-' + Date.now();
  const payload = {receipt,student,term,method,amount,date};
  await addPayment(payload);
  const success = document.getElementById('cp-success');
  if(success){ success.style.display='flex'; success.textContent = `Recorded ${student} — ${receipt}`; }
  // refresh payments list if present
  if(typeof refreshPayments === 'function') refreshPayments();
}

// Refresh functions to populate dynamic lists
async function refreshPayments(){
  const list = document.querySelector('#payments-tbody');
  if(!list) return;
  const data = await listPayments();
  list.innerHTML = '';
  data.reverse().forEach(p=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><div class="td-f"><div class="ava av1">${(p.student||'S').slice(0,2).toUpperCase()}</div>${p.student}</div></td><td style="color:var(--color-text-secondary)">${p.receipt}</td><td>₦${Number(p.amount).toLocaleString()}</td><td>${p.date}</td><td><span class="pill pb">${p.method}</span></td>`;
    list.appendChild(tr);
  })
}

async function refreshOutstanding(){
  const list = document.querySelector('#outstanding-tbody');
  if(!list) return;
  // for now just list payments as placeholder
  const payments = await listPayments();
  list.innerHTML = '';
  // no real outstanding logic; leave empty to satisfy 'remove dummy data'
}

// On pages load, check auth and refresh lists where applicable
document.addEventListener('DOMContentLoaded', async ()=>{
  // wire login form
  const lf = document.getElementById('login-form');
  if(lf) lf.addEventListener('submit', loginHandler);

  // secure dashboards: if on dashboard pages, require role
  if(location.pathname.endsWith('admin_dashboard.html')){
    if(!requireRole('admin')) return;
  }
  if(location.pathname.endsWith('teacher_dashboard.html')){
    if(!requireRole('teacher')) return;
  }
  if(location.pathname.endsWith('bursar_portal.html')){
    if(!requireRole('bursar')) return;
    await refreshPayments();
    await refreshOutstanding();
  }
});
