// Simple IndexedDB helper for the app
const DB_NAME = 'roa-db';
const DB_VERSION = 1;
let dbPromise = null;

function openDB(){
  if(dbPromise) return dbPromise;
  dbPromise = new Promise((resolve,reject)=>{
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e)=>{
      const db = e.target.result;
      if(!db.objectStoreNames.contains('users')){
        const s = db.createObjectStore('users',{keyPath:'username'});
        s.createIndex('role','role',{unique:false});
      }
      if(!db.objectStoreNames.contains('students')){
        db.createObjectStore('students',{keyPath:'id',autoIncrement:true});
      }
      if(!db.objectStoreNames.contains('payments')){
        db.createObjectStore('payments',{keyPath:'receipt',autoIncrement:true});
      }
    };
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error);
  });
  return dbPromise;
}

async function ensureDefaultUsers(){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('users','readwrite');
    const store = tx.objectStore('users');
    const check = store.get('admin');
    check.onsuccess = ()=>{
      if(!check.result){
        store.put({username:'admin',password:'admin',role:'admin',name:'Principal Admin'});
        store.put({username:'teacher',password:'teacher',role:'teacher',name:'Mrs. Teacher'});
        store.put({username:'bursar',password:'bursar',role:'bursar',name:'Mrs. Bursar'});
      }
    };
    tx.oncomplete = ()=> res();
    tx.onerror = ()=> rej(tx.error);
  });
}

async function getUser(username){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('users','readonly');
    const store = tx.objectStore('users');
    const r = store.get(username);
    r.onsuccess = ()=> res(r.result);
    r.onerror = ()=> rej(r.error);
  });
}

async function addPayment(payment){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('payments','readwrite');
    const store = tx.objectStore('payments');
    const r = store.add(payment);
    r.onsuccess = ()=> res(r.result);
    r.onerror = ()=> rej(r.error);
  });
}

async function listPayments(){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('payments','readonly');
    const store = tx.objectStore('payments');
    const all = store.getAll();
    all.onsuccess = ()=> res(all.result || []);
    all.onerror = ()=> rej(all.error);
  });
}

async function addStudent(student){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('students','readwrite');
    const store = tx.objectStore('students');
    const r = store.add(student);
    r.onsuccess = ()=> res(r.result);
    r.onerror = ()=> rej(r.error);
  });
}

async function listStudents(){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('students','readonly');
    const store = tx.objectStore('students');
    const all = store.getAll();
    all.onsuccess = ()=> res(all.result || []);
    all.onerror = ()=> rej(all.error);
  });
}

async function getStudent(id){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('students','readonly');
    const store = tx.objectStore('students');
    const req = store.get(Number(id));
    req.onsuccess = ()=> res(req.result);
    req.onerror = ()=> rej(req.error);
  });
}

async function updateStudent(student){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('students','readwrite');
    const store = tx.objectStore('students');
    const req = store.put(student);
    req.onsuccess = ()=> res(req.result);
    req.onerror = ()=> rej(req.error);
  });
}

async function deleteStudent(id){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction('students','readwrite');
    const store = tx.objectStore('students');
    const req = store.delete(Number(id));
    req.onsuccess = ()=> res();
    req.onerror = ()=> rej(req.error);
  });
}

async function ensureDefaultStudents(){
  const existing = await listStudents();
  if(existing.length) return;
  const defaults = [
    {studentId:'ROA/2024/001',name:'Adaeze Okonkwo',class:'JSS 2A',gender:'Female',guardian:'Mrs. Okonkwo',feeStatus:'Paid',status:'Active',attendance:'95%',avgScore:'A'},
    {studentId:'ROA/2023/042',name:'Daniel Musa',class:'SS 2B',gender:'Male',guardian:'Mr. Musa',feeStatus:'Partial',status:'Active',attendance:'82%',avgScore:'B'},
    {studentId:'ROA/2022/118',name:'Favour Eze',class:'SS 3A',gender:'Female',guardian:'Dr. Eze',feeStatus:'Paid',status:'Active',attendance:'90%',avgScore:'A'},
    {studentId:'ROA/2024/033',name:'Gabriel Adeyemi',class:'Pry 5',gender:'Male',guardian:'Pastor Adeyemi',feeStatus:'Unpaid',status:'Suspended',attendance:'60%',avgScore:'D'},
    {studentId:'ROA/2023/077',name:'Hope Igwe',class:'JSS 3C',gender:'Female',guardian:'Mr. Igwe',feeStatus:'Paid',status:'Active',attendance:'88%',avgScore:'B'}
  ];
  for(const student of defaults){
    await addStudent(student);
  }
}

// Initialize DB and default data on load
window.dbReady = openDB().then(async ()=>{
  await ensureDefaultUsers();
  await ensureDefaultStudents();
}).catch(()=>{});
