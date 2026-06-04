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

// Initialize DB and default users on load
openDB().then(()=>ensureDefaultUsers()).catch(()=>{});
