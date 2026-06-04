// App helpers: auth, UI wiring, and API integration with Express/Prisma backend
window.dbReady = Promise.resolve();

function logout(){
  localStorage.removeItem('roa_currentUser');
  location.href = 'auth.html';
}

async function loginHandler(e){
  e && e.preventDefault();
  const user = document.getElementById('login-username').value.trim();
  const pass = document.getElementById('login-password').value;
  const el = document.getElementById('login-error');
  try {
    const u = await loginUser({ username: user, password: pass });
    localStorage.setItem('roa_currentUser', JSON.stringify({ username: u.username, role: u.role, name: u.name }));
    if(u.role === 'admin') location.href = 'admin_dashboard.html';
    else if(u.role === 'teacher') location.href = 'teacher_dashboard.html';
    else if(u.role === 'bursar') location.href = 'bursar_portal.html';
    else location.href = 'website.html';
  } catch (error) {
    if(el) el.textContent = 'Invalid credentials';
  }
}

async function signupHandler(e){
  e && e.preventDefault();
  const username = document.getElementById('signup-username').value.trim();
  const password = document.getElementById('signup-password').value;
  const name = document.getElementById('signup-name').value.trim();
  const role = document.getElementById('signup-role').value;
  const errorEl = document.getElementById('signup-error');
  const successEl = document.getElementById('signup-success');
  if(errorEl) errorEl.textContent = '';
  if(successEl) successEl.style.display = 'none';
  try {
    await registerUser({ username, password, name, role });
    if(successEl){
      successEl.textContent = 'Account created successfully. Please sign in.';
      successEl.style.display = 'block';
    }
    showAuthPanel('login');
  } catch (error) {
    if(errorEl) errorEl.textContent = error.message || 'Could not create account';
  }
}

function showAuthPanel(panel = 'login'){
  const loginPanel = document.getElementById('auth-panel-login');
  const signupPanel = document.getElementById('auth-panel-signup');
  if(loginPanel) loginPanel.style.display = panel === 'login' ? 'block' : 'none';
  if(signupPanel) signupPanel.style.display = panel === 'signup' ? 'block' : 'none';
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

// Simple animated counters for hero stats
function animateCounters(duration = 1400){
  const els = document.querySelectorAll('.roa-hero-stats .num');
  if(!els.length) return;
  els.forEach(el => {
    const target = Number(el.getAttribute('data-target')) || Number(String(el.textContent).replace(/[^0-9.-]/g,'')) || 0;
    const suffix = el.getAttribute('data-suffix') || (String(el.textContent).match(/[^0-9.,]+$/)?.[0] || '');
    el.textContent = '0' + (suffix || '');
    const start = performance.now();
    function step(now){
      const t = Math.min((now - start) / duration, 1);
      const value = Math.round(t * target);
      el.textContent = value + (suffix || '');
      if(t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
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
  const payments = await listPayments();
  list.innerHTML = '';
  const keyByStudent = {};
  payments.forEach(p => {
    if(!keyByStudent[p.student]) keyByStudent[p.student] = 0;
    keyByStudent[p.student] += Number(p.amount || 0);
  });
  Object.entries(keyByStudent).forEach(([student,total])=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><div class="td-f"><div class="ava av5">${student.slice(0,2).toUpperCase()}</div>${student}</div></td><td>—</td><td>—</td><td>₦${Number(total).toLocaleString()}</td><td>—</td><td>—</td><td><span class="pill pr">Unpaid</span></td><td><button class="btn" style="padding:3px 8px;font-size:11px;"><i class="ti ti-bell" style="font-size:11px;"></i></button></td>`;
    list.appendChild(tr);
  });
}

function formatStudentRow(student){
  return `<tr data-id="${student.id}">
    <td><div class="td-flex"><div class="ava ava-blue">${student.name.slice(0,2).toUpperCase()}</div>${student.name}</div></td>
    <td style="color:var(--color-text-secondary)">${student.studentId}</td>
    <td>${student.class}</td>
    <td>${student.gender}</td>
    <td>${student.guardian}</td>
    <td><span class="pill ${student.feeStatus==='Paid'?'pill-green':student.feeStatus==='Partial'?'pill-amber':'pill-red'}">${student.feeStatus}</span></td>
    <td><span class="pill ${student.status==='Active'?'pill-green':student.status==='Suspended'?'pill-amber':'pill-red'}">${student.status}</span></td>
    <td><button class="adm-btn" onclick="editStudent(${student.id})">Edit</button> <button class="adm-btn" onclick="handleDeleteStudent(${student.id})">Delete</button></td>
  </tr>`;
}

async function renderAdminStudents(){
  const list = document.querySelector('#admin-students-tbody');
  if(!list) return;
  const filter = document.getElementById('admin-student-class-filter')?.value || 'All classes';
  const students = await listStudents();
  const filtered = students.filter(s => {
    if(!filter || filter === 'All classes') return true;
    return String(s.class || '').trim() === filter;
  });
  list.innerHTML = '';
  filtered.sort((a,b)=>a.id-b.id).forEach(student => {
    const tr = document.createElement('tr');
    tr.innerHTML = formatStudentRow(student);
    list.appendChild(tr);
  });
}

function downloadCsv(filename, rows){
  const csv = [Object.keys(rows[0]||{}).join(','), ...rows.map(r => Object.values(r).map(v => `"${String(v||'').replace(/"/g,'""')}"`).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function exportAdminStudents(){
  await window.dbReady;
  const filter = document.getElementById('admin-student-class-filter')?.value || 'All classes';
  const students = await listStudents();
  const filtered = students.filter(s => {
    if(!filter || filter === 'All classes') return true;
    return String(s.class || '').trim() === filter;
  });
  if(!filtered.length){
    alert('No student data found for the selected filter.');
    return;
  }
  const rows = filtered.map(s => ({
    'Student ID': s.studentId || '',
    Name: s.name || '',
    Class: s.class || '',
    Gender: s.gender || '',
    Guardian: s.guardian || '',
    'Fee Status': s.feeStatus || '',
    Status: s.status || '',
    Attendance: s.attendance || '',
    'Average Score': s.avgScore || ''
  }));
  downloadCsv('roa-students.csv', rows);
}

async function renderTeacherStudents(){
  const list = document.querySelector('#teacher-students-tbody');
  if(!list) return;
  const students = await listStudents();
  list.innerHTML = '';
  students.slice(0,12).forEach(student => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><div class="td-flex"><div class="ava ava-blue">${student.name.slice(0,2).toUpperCase()}</div>${student.name}</div></td><td style="color:var(--color-text-secondary)">${student.studentId}</td><td>${student.attendance||'—'}</td><td><span class="score-badge ${student.avgScore==='A'?'sb-a':student.avgScore==='B'?'sb-b':student.avgScore==='C'?'sb-c':'sb-f'}">${student.avgScore||'N/A'}</span></td><td><span class="pill ${student.status==='Active'?'pill-green':student.status==='Suspended'?'pill-amber':'pill-red'}">${student.status||'Active'}</span></td>`;
    list.appendChild(tr);
  });
}

function showStudentModal(student){
  const modal = document.getElementById('student-modal');
  if(!modal) return;
  modal.style.display = 'flex';
  document.getElementById('student-modal-title').textContent = student ? 'Edit student' : 'Add student';
  document.getElementById('student-id').value = student?.id || '';
  document.getElementById('student-name').value = student?.name || '';
  document.getElementById('student-code').value = student?.studentId || '';
  document.getElementById('student-class').value = student?.class || '';
  document.getElementById('student-gender').value = student?.gender || '';
  document.getElementById('student-guardian').value = student?.guardian || '';
  document.getElementById('student-fee').value = student?.feeStatus || 'Paid';
  document.getElementById('student-status').value = student?.status || 'Active';
}

function closeStudentModal(){
  const modal = document.getElementById('student-modal');
  if(modal) modal.style.display = 'none';
}

async function saveStudent(){
  const id = document.getElementById('student-id').value;
  const student = {
    studentId: document.getElementById('student-code').value.trim() || `ROA/${Date.now()}`,
    name: document.getElementById('student-name').value.trim(),
    class: document.getElementById('student-class').value.trim(),
    gender: document.getElementById('student-gender').value,
    guardian: document.getElementById('student-guardian').value.trim(),
    feeStatus: document.getElementById('student-fee').value,
    status: document.getElementById('student-status').value,
    attendance: document.getElementById('student-attendance')?.value || '—',
    avgScore: document.getElementById('student-score')?.value || 'N/A'
  };
  const existingId = id ? Number(id) : null;
  if(!student.name || !student.class){
    alert('Student name and class are required');
    return;
  }
  if(existingId){
    student.id = existingId;
    await updateStudent(student);
  } else {
    await addStudent(student);
  }
  closeStudentModal();
  await renderAdminStudents();
  await renderTeacherStudents();
}

async function editStudent(id){
  const student = await getStudent(id);
  showStudentModal(student);
}

async function handleDeleteStudent(id){
  if(!confirm('Delete this student?')) return;
  await window.deleteStudent(id);
  await renderAdminStudents();
  await renderTeacherStudents();
}

// On pages load, check auth and refresh lists where applicable
document.addEventListener('DOMContentLoaded', async ()=>{
  // wire login form
  const lf = document.getElementById('login-form');
  if(lf) lf.addEventListener('submit', loginHandler);
  const sf = document.getElementById('signup-form');
  if(sf) sf.addEventListener('submit', signupHandler);
  const showSignup = document.getElementById('show-signup');
  if(showSignup) showSignup.addEventListener('click', (ev)=>{ ev.preventDefault(); showAuthPanel('signup'); });
  const showLogin = document.getElementById('show-login');
  if(showLogin) showLogin.addEventListener('click', (ev)=>{ ev.preventDefault(); showAuthPanel('login'); });
  showAuthPanel(document.getElementById('signup-form') ? 'login' : 'login');

  // secure dashboards: if on dashboard pages, require role
  if(location.pathname.endsWith('admin_dashboard.html')){
    if(!requireRole('admin')) return;
    await window.dbReady;
    await renderAdminStudents();
  }
  if(location.pathname.endsWith('teacher_dashboard.html')){
    if(!requireRole('teacher')) return;
    await window.dbReady;
    await renderTeacherStudents();
  }
  if(location.pathname.endsWith('bursar_portal.html')){
    if(!requireRole('bursar')) return;
    await refreshPayments();
    await refreshOutstanding();
  }
  // run homepage counters if present
  if(document.querySelector('.roa-hero-stats')) animateCounters();
});
