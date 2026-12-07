import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  signOut
} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';

export function createFirebaseService(config) {
  const configured = Boolean(config?.apiKey && config?.authDomain && config?.projectId && config?.appId);
  if (!configured) return null;

  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const ref = (path, id) => id ? doc(db, path, id) : collection(db, path);
  const authEmailFor = (email) => {
    const normalized = String(email || '').trim().toLowerCase();
    return config?.loginAliases?.[normalized] || normalized;
  };

  return {
    auth,
    onAuthStateChanged: (callback) => onAuthStateChanged(auth, callback),
    signIn: (email, password) => signInWithEmailAndPassword(auth, authEmailFor(email), password),
    signOut: () => signOut(auth),
    sendPasswordReset: (email) => sendPasswordResetEmail(auth, authEmailFor(email), {
      url: `${location.origin}${location.pathname}`
    }),
    verifyPasswordResetCode: (code) => verifyPasswordResetCode(auth, code),
    confirmPasswordReset: (code, password) => confirmPasswordReset(auth, code, password),
    getPasswordResetCode: () => {
      const params = new URLSearchParams(location.search);
      return params.get('mode') === 'resetPassword' ? params.get('oobCode') : null;
    },
    clearPasswordResetCode: () => history.replaceState(null, '', `${location.pathname}${location.hash}`),
    async getUserProfile(uid) {
      const snapshot = await getDoc(ref('users', uid));
      return snapshot.exists() ? snapshot.data() : null;
    },
    async listStudents() {
      const snapshots = await getDocs(ref('students'));
      return snapshots.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }))
        .sort((left, right) => left.full_name.localeCompare(right.full_name, 'pt-BR'));
    },
    async createStudent({ fullName, phone, dueDay, modalities }) {
      const amountDue = modalities.reduce((sum, item) => sum + Number(item.monthlyAmount), 0);
      const studentRef = doc(ref('students'));
      const dueDate = getNextDueDate(dueDay);
      await setDoc(studentRef, {
        full_name: fullName,
        phone,
        whatsapp: phone,
        due_day: dueDay,
        status: 'ativo',
        student_modalities: modalities.map((item) => ({ modality_id: item.id, modalities: { name: item.name } })),
        subscriptions: [{
          id: crypto.randomUUID(),
          status: 'ativo',
          invoices: [{
            id: crypto.randomUUID(), due_date: dueDate, amount_due: amountDue,
            status: 'pendente', paid_at: null, payments: []
          }]
        }],
        created_at: serverTimestamp(),
        created_by: auth.currentUser.uid
      });
      return studentRef.id;
    },
    deleteStudent: (id) => deleteDoc(ref('students', id)),
    async listModalities() {
      const snapshots = await getDocs(ref('modalities'));
      return snapshots.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }))
        .filter((item) => item.active)
        .sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));
    },
    createModality: ({ id, name, monthlyAmount }) => setDoc(ref('modalities', id), {
      name, monthlyAmount, active: true, created_at: serverTimestamp()
    }),
    updateModality: (id, values) => updateDoc(ref('modalities', id), values),
    deactivateModality: (id) => updateDoc(ref('modalities', id), { active: false }),
    async createPublicRegistration({ fullName, phone, dueDay, modalityIds }) {
      await addDoc(ref('registrationRequests'), {
        full_name: fullName,
        phone,
        due_day: dueDay,
        modality_ids: modalityIds,
        status: 'pendente',
        created_at: serverTimestamp()
      });
    },
    recordChargeClick: (payload) => addDoc(ref('chargeClicks'), {
      ...payload, clicked_by: auth.currentUser.uid, created_at: serverTimestamp()
    })
  };
}

function getNextDueDate(dueDay) {
  const today = new Date();
  const month = today.getMonth() + (today.getDate() >= dueDay ? 1 : 0);
  const date = new Date(today.getFullYear(), month, Math.min(dueDay, new Date(today.getFullYear(), month + 1, 0).getDate()));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
