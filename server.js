const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required' });
  }
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  return res.json({ username: user.username, role: user.role, name: user.name });
});

app.post('/api/auth/signup', async (req, res) => {
  const { username, password, name, role } = req.body || {};
  if (!username || !password || !name) {
    return res.status(400).json({ error: 'name, username and password are required' });
  }
  const normalizedRole = ['admin', 'teacher', 'bursar'].includes(role) ? role : 'teacher';
  try {
    const user = await prisma.user.create({
      data: {
        username,
        password,
        name,
        role: normalizedRole,
      },
    });
    return res.json({ username: user.username, role: user.role, name: user.name });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Username already exists' });
    }
    return res.status(500).json({ error: 'Unable to create account' });
  }
});

app.get('/api/users/:username', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ username: user.username, role: user.role, name: user.name });
});

app.get('/api/students', async (req, res) => {
  const filter = req.query.class;
  const where = filter && filter !== 'All classes' ? { class: filter } : undefined;
  const students = await prisma.student.findMany({ where, orderBy: { id: 'asc' } });
  return res.json(students);
});

app.get('/api/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid student id' });
  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) return res.status(404).json({ error: 'Student not found' });
  return res.json(student);
});

app.post('/api/students', async (req, res) => {
  const payload = req.body || {};
  const student = await prisma.student.create({ data: payload });
  return res.json(student);
});

app.put('/api/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid student id' });
  const { id: bodyId, ...data } = req.body || {};
  const student = await prisma.student.update({ where: { id }, data });
  return res.json(student);
});

app.delete('/api/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid student id' });
  await prisma.student.delete({ where: { id } });
  return res.json({ deleted: true });
});

app.get('/api/payments', async (req, res) => {
  const payments = await prisma.payment.findMany({ orderBy: { date: 'desc' } });
  return res.json(payments);
});

app.post('/api/payments', async (req, res) => {
  const payload = req.body || {};
  const payment = await prisma.payment.create({
    data: {
      receipt: payload.receipt,
      student: payload.student,
      term: payload.term,
      method: payload.method,
      amount: Number(payload.amount) || 0,
      date: payload.date ? new Date(payload.date) : undefined,
    },
  });
  return res.json(payment);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

async function seedDefaults() {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    await prisma.user.createMany({
      data: [
        { username: 'admin', password: 'admin', role: 'admin', name: 'Principal Admin' },
        { username: 'teacher', password: 'teacher', role: 'teacher', name: 'Mrs. Teacher' },
        { username: 'bursar', password: 'bursar', role: 'bursar', name: 'Mrs. Bursar' },
      ],
    });
  }

  const studentCount = await prisma.student.count();
  if (studentCount === 0) {
    await prisma.student.createMany({
      data: [
        { studentId: 'ROA/2024/001', name: 'Adaeze Okonkwo', class: 'JSS 2A', gender: 'Female', guardian: 'Mrs. Okonkwo', feeStatus: 'Paid', status: 'Active', attendance: '95%', avgScore: 'A' },
        { studentId: 'ROA/2023/042', name: 'Daniel Musa', class: 'SS 2B', gender: 'Male', guardian: 'Mr. Musa', feeStatus: 'Partial', status: 'Active', attendance: '82%', avgScore: 'B' },
        { studentId: 'ROA/2022/118', name: 'Favour Eze', class: 'SS 3A', gender: 'Female', guardian: 'Dr. Eze', feeStatus: 'Paid', status: 'Active', attendance: '90%', avgScore: 'A' },
        { studentId: 'ROA/2024/033', name: 'Gabriel Adeyemi', class: 'Pry 5', gender: 'Male', guardian: 'Pastor Adeyemi', feeStatus: 'Unpaid', status: 'Suspended', attendance: '60%', avgScore: 'D' },
        { studentId: 'ROA/2023/077', name: 'Hope Igwe', class: 'JSS 3C', gender: 'Female', guardian: 'Mr. Igwe', feeStatus: 'Paid', status: 'Active', attendance: '88%', avgScore: 'B' },
      ],
    });
  }

  const paymentCount = await prisma.payment.count();
  if (paymentCount === 0) {
    await prisma.payment.createMany({
      data: [
        { student: 'Adaeze Okonkwo', term: '2025/26 - First Term', method: 'Bank Transfer', amount: 120000, date: new Date('2026-02-01') },
        { student: 'Daniel Musa', term: '2025/26 - First Term', method: 'Cash', amount: 55000, date: new Date('2026-03-10') },
        { student: 'Favour Eze', term: '2025/26 - First Term', method: 'Card', amount: 120000, date: new Date('2026-01-22') },
      ],
    });
  }
}

seedDefaults()
  .catch((error) => {
    console.error('Seeding failed:', error);
  })
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  });
