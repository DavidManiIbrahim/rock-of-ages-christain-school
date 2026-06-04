const API_BASE = '/api';

async function fetchJson(path, options = {}) {
  const fetchOptions = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  };

  const response = await fetch(`${API_BASE}${path}`, fetchOptions);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  return response.json();
}

async function loginUser(payload) {
  return fetchJson('/auth/login', { method: 'POST', body: payload });
}

async function registerUser(payload) {
  return fetchJson('/auth/signup', { method: 'POST', body: payload });
}

async function getUser(username) {
  return fetchJson(`/users/${encodeURIComponent(username)}`);
}

async function listStudents(classFilter) {
  const query = classFilter && classFilter !== 'All classes' ? `?class=${encodeURIComponent(classFilter)}` : '';
  return fetchJson(`/students${query}`);
}

async function addStudent(student) {
  return fetchJson('/students', { method: 'POST', body: student });
}

async function getStudent(id) {
  return fetchJson(`/students/${id}`);
}

async function updateStudent(student) {
  const { id, ...payload } = student;
  return fetchJson(`/students/${id}`, { method: 'PUT', body: payload });
}

async function deleteStudent(id) {
  return fetchJson(`/students/${id}`, { method: 'DELETE' });
}

async function listPayments() {
  return fetchJson('/payments');
}

async function addPayment(payment) {
  return fetchJson('/payments', { method: 'POST', body: payment });
}

window.dbReady = Promise.resolve();
