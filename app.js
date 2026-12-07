import { createFirebaseService } from './firebase-service.js';

const config = window.POUKAS_FIREBASE_CONFIG;
const authView = document.querySelector('#auth-view');
const appView = document.querySelector('#app-view');
const loginForm = document.querySelector('#login-form');
const loginButton = document.querySelector('#login-button');
const forgotPasswordButton = document.querySelector('#forgot-password-button');
const resetPasswordForm = document.querySelector('#reset-password-form');
const recoveryEmail = document.querySelector('#recovery-email');
const recoveryFeedback = document.querySelector('#recovery-feedback');
const newPasswordForm = document.querySelector('#new-password-form');
const newPasswordFeedback = document.querySelector('#new-password-feedback');
const authError = document.querySelector('#auth-error');
const authInfo = document.querySelector('#auth-info');
const signOutButton = document.querySelector('#sign-out-button');
const demoButton = document.querySelector('#demo-button');
const demoBanner = document.querySelector('#demo-banner');
const exitDemoButton = document.querySelector('#exit-demo-button');
const studentsSection = document.querySelector('#students-section');
const dashboardSection = document.querySelector('#dashboard-section');
const studentsTableBody = document.querySelector('#students-table-body');
const studentsFeedback = document.querySelector('#students-feedback');
const studentsTableWrap = document.querySelector('#students-table-wrap');
const studentSearch = document.querySelector('#student-search');
const studentCount = document.querySelector('#student-count');
const studentForm = document.querySelector('#student-form');
const studentFormFeedback = document.querySelector('#student-form-feedback');
const modalitiesSection = document.querySelector('#modalities-section');
const modalitiesList = document.querySelector('#modalities-list');
const demoWhatsappPhone = '5511943596607';
let demoModalities = [
  { id: 'jiu-adulto-masc', name: 'Jiu-jitsu adulto masculino', monthlyAmount: 120 },
  { id: 'jiu-adulto-fem', name: 'Jiu-jitsu adulto feminino', monthlyAmount: 90 },
  { id: 'jiu-infantil', name: 'Jiu-jitsu infantil', monthlyAmount: 90 },
  { id: 'mma', name: 'MMA', monthlyAmount: 90 },
  { id: 'jiu-mma', name: 'Jiu-jitsu + MMA', monthlyAmount: 180 }
];
let studentsCache = [];
let currentUser = null;
let firebaseService = null;
let demoMode = false;
let demoStudentSequence = 4;

const demoStudents = [
  {
    id: 'demo-student-ana', full_name: 'Ana Ribeiro (exemplo)', phone: '+55 11 94359-6607',
    whatsapp: '+55 11 94359-6607', status: 'ativo', modalityIds: ['jiu-jitsu'],
    subscriptions: [{ id: 'demo-subscription-ana', status: 'ativo', invoices: [{
      id: 'demo-invoice-ana', due_date: '2026-11-05', amount_due: 90, status: 'pendente', paid_at: null, payments: []
    }] }]
  },
  {
    id: 'demo-student-bruno', full_name: 'Bruno Martins (exemplo)', phone: '+55 11 94359-6607',
    whatsapp: '+55 11 94359-6607', status: 'ativo', modalityIds: ['mma'],
    subscriptions: [{ id: 'demo-subscription-bruno', status: 'ativo', invoices: [{
      id: 'demo-invoice-bruno', due_date: '2026-10-10', amount_due: 70, status: 'pago', paid_at: '2026-10-10T12:00:00Z', payments: [{ amount: 70, status: 'confirmado' }]
    }] }]
  },
  {
    id: 'demo-student-carla', full_name: 'Carla Souza (exemplo)', phone: '+55 11 94359-6607',
    whatsapp: '+55 11 94359-6607', status: 'ativo', modalityIds: ['jiu-jitsu', 'mma'],
    subscriptions: [{ id: 'demo-subscription-carla', status: 'encerrado', invoices: [{
      id: 'demo-invoice-carla', due_date: '2026-10-25', amount_due: 160, status: 'pendente', paid_at: null, payments: []
    }] }]
  }
];

try {
  const storedModalities = JSON.parse(localStorage.getItem('poukas-modalities') || '[]');
  if (Array.isArray(storedModalities)) {
    const custom = storedModalities.filter((item) => item?.id && item?.name && Number(item.monthlyAmount) >= 0);
    custom.forEach((item) => {
      if (!demoModalities.some((modality) => modality.id === item.id)) demoModalities.push(item);
    });
  }
} catch (_) {
  // Mantém as modalidades padrão se o armazenamento local estiver indisponível.
}

function showNotice(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function clearNotices() {
  authError.hidden = true;
  authInfo.hidden = true;
  authError.textContent = '';
  authInfo.textContent = '';
}

function isFirebaseConfigured() {
  return Boolean(config?.apiKey && config?.authDomain && config?.projectId && config?.appId);
}

function showSignedOut(message = '') {
  demoMode = false;
  currentUser = null;
  studentsCache = [];
  demoBanner.hidden = true;
  document.querySelector('#connection-label').textContent = 'CONEXÃO SEGURA';
  document.querySelector('#whatsapp-disclaimer').textContent = 'O WhatsApp abrirá com a mensagem preenchida. Nada será enviado pelo sistema; revise e envie manualmente no WhatsApp.';
  appView.hidden = true;
  authView.hidden = false;
  if (message) showNotice(authInfo, message);
  if (!isFirebaseConfigured()) {
    showNotice(authError, 'Configure os dados do Firebase em firebase-config.js para habilitar o acesso.');
  }
}

function showSignedIn(user, profile) {
  demoMode = false;
  demoBanner.hidden = true;
  document.querySelector('#connection-label').textContent = 'CONEXÃO SEGURA';
  setDemoCopy(false);
  authView.hidden = true;
  appView.hidden = false;
  currentUser = user;
  setPage('dashboard');
  document.querySelector('#user-name').textContent = 'Mestre';
  document.querySelector('#user-role').textContent = 'Administrador';
  document.querySelector('#user-avatar').textContent = 'M';
  const sessionEmail = document.querySelector('#session-email');
  if (sessionEmail) sessionEmail.textContent = 'Acesso autorizado';
  void loadDatabaseModalities();
  void loadDashboardStudents();
}

function setDemoCopy(isDemo) {
  const sessionEmail = document.querySelector('#session-email');
  if (sessionEmail) sessionEmail.textContent = isDemo ? 'DADOS FICTÍCIOS' : 'Acesso autorizado';
}

function startDemo() {
  demoMode = true;
  currentUser = null;
  studentsCache = demoStudents;
  studentSearch.value = '';
  clearNotices();
  loginForm.reset();
  authView.hidden = true;
  appView.hidden = false;
  demoBanner.hidden = false;
  document.querySelector('#connection-label').textContent = 'DEMONSTRAÇÃO LOCAL';
  document.querySelector('#whatsapp-disclaimer').textContent = 'Demonstração: a conversa abre no número de teste +55 11 94359-6607. Revise e envie manualmente no WhatsApp.';
  document.querySelector('#user-name').textContent = 'Visitante';
  document.querySelector('#user-role').textContent = 'Demonstração';
  document.querySelector('#user-avatar').textContent = 'D';
  setDemoCopy(true);
  setPage('dashboard');
}

function setPage(page) {
  if (location.hash !== '#cadastro') {
    const hash = page === 'students' ? '#alunos' : page === 'modalities' ? '#modalidades' : '#inicio';
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  const isStudentsPage = page === 'students';
  const isModalitiesPage = page === 'modalities';
  dashboardSection.hidden = page !== 'dashboard';
  studentsSection.hidden = !isStudentsPage;
  modalitiesSection.hidden = !isModalitiesPage;
  document.querySelector('#page-title').textContent = isStudentsPage ? 'Alunos' : isModalitiesPage ? 'Modalidades' : 'Visão geral';
  document.querySelectorAll('.primary-nav [data-page]').forEach((link) => {
    const active = link.dataset.page === page;
    link.classList.toggle('nav-item-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (isStudentsPage) void loadStudents();
  if (isModalitiesPage) renderModalities();
  if (page === 'dashboard' && !demoMode) void loadDashboardStudents();
  if (page === 'dashboard' && !demoMode) void loadDashboardStudents();
  document.querySelector('#add-student-button').hidden = demoMode;
}

function normalizePhone(value) {
  const raw = String(value || '').trim();
  const explicitlyInternational = raw.startsWith('+') || raw.startsWith('00');
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);

  if (digits.startsWith('0')) {
    if (digits.length === 11 || digits.length === 12) digits = digits.slice(1);
    else if (digits.length === 13 || digits.length === 14) digits = digits.slice(3);
  }

  const validBrazilianNational = (national) => {
    if (national.length !== 10 && national.length !== 11) return false;
    const areaCode = Number(national.slice(0, 2));
    const subscriber = national.slice(2);
    return areaCode >= 11 && areaCode <= 99
      && (subscriber.length === 9 ? subscriber.startsWith('9') : /^[2-5]/.test(subscriber));
  };

  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    const national = digits.slice(2);
    return validBrazilianNational(national) ? digits : null;
  }
  if (digits.length === 10 || digits.length === 11) {
    return validBrazilianNational(digits) ? `55${digits}` : null;
  }
  if (explicitlyInternational && digits.length >= 8 && digits.length <= 15) return digits;
  return null;
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));
}

function formatDate(value) {
  if (!value) return 'data não informada';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR').format(new Date(year, month - 1, day));
}

function createTextElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function getStudentInvoices(student) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return (student.subscriptions || []).flatMap((subscription) => subscription.invoices || [])
    .filter((invoice) => invoice.status === 'pendente')
    .map((invoice) => ({
      ...invoice,
      amountRemaining: Math.max(0, Number(invoice.amount_due) - (invoice.payments || [])
        .filter((payment) => payment.status === 'confirmado')
        .reduce((sum, payment) => sum + Number(payment.amount), 0)),
      isOverdue: new Date(`${invoice.due_date}T00:00:00`) < today
    }))
    .filter((invoice) => invoice.amountRemaining > 0)
    .sort((left, right) => left.due_date.localeCompare(right.due_date));
}

function getLatestPaidInvoice(student) {
  return (student.subscriptions || []).flatMap((subscription) => subscription.invoices || [])
    .filter((invoice) => invoice.status === 'pago')
    .sort((left, right) => String(right.paid_at || right.due_date).localeCompare(String(left.paid_at || left.due_date)))[0];
}

function getStudentModalityNames(student) {
  if (student.modalityIds) {
    return student.modalityIds.map((id) => demoModalities.find((modality) => modality.id === id)?.name).filter(Boolean);
  }
  return (student.student_modalities || []).map((item) => item.modalities?.name).filter(Boolean);
}

function buildStudentRow(student) {
  const row = document.createElement('tr');
  const pendingInvoices = getStudentInvoices(student);
  const lastPaidInvoice = getLatestPaidInvoice(student);
  const rawPhone = String(student.whatsapp || '').trim() || student.phone;
  const normalizedPhone = demoMode ? demoWhatsappPhone : normalizePhone(rawPhone);

  const nameCell = document.createElement('td');
  nameCell.className = 'student-identity-cell';
  const identityBlock = document.createElement('div');
  identityBlock.className = 'student-identity-copy';
  identityBlock.append(createTextElement('span', 'student-name', student.full_name));
  if (student.whatsapp) identityBlock.append(createTextElement('span', 'student-subtext', 'WhatsApp cadastrado'));
  nameCell.append(identityBlock);
  row.append(nameCell);

  const phoneCell = document.createElement('td');
  phoneCell.append(createTextElement('span', 'student-phone', rawPhone || 'Não cadastrado'));
  row.append(phoneCell);

  const statusCell = document.createElement('td');
  const active = student.status === 'ativo';
  statusCell.append(createTextElement('span', `payment-badge ${active ? 'payment-badge-paid' : 'payment-badge-none'}`, active ? 'Ativo' : 'Inativo'));
  row.append(statusCell);

  const modalityCell = document.createElement('td');
  modalityCell.append(createTextElement('span', 'student-subtext', getStudentModalityNames(student).join(' + ') || 'Não informado'));
  row.append(modalityCell);

  const invoiceCell = document.createElement('td');
  if (pendingInvoices.length) {
    const hasOverdue = pendingInvoices.some((invoice) => invoice.isOverdue);
    invoiceCell.append(createTextElement('span', `payment-badge ${hasOverdue ? 'payment-badge-overdue' : 'payment-badge-pending'}`, hasOverdue ? 'Em atraso' : 'Pendente'));
    const total = pendingInvoices.reduce((sum, invoice) => sum + invoice.amountRemaining, 0);
    invoiceCell.append(createTextElement('span', 'student-subtext', `${pendingInvoices.length > 1 ? `${pendingInvoices.length} mensalidades · ` : ''}${formatCurrency(total)}`));
  } else if (lastPaidInvoice) {
    invoiceCell.append(createTextElement('span', 'payment-badge payment-badge-paid', 'Paga'));
    invoiceCell.append(createTextElement('span', 'student-subtext', `Último pagamento: ${formatDate(String(lastPaidInvoice.paid_at || lastPaidInvoice.due_date).slice(0, 10))}`));
  } else {
    invoiceCell.append(createTextElement('span', 'payment-badge payment-badge-none', 'Sem mensalidade'));
  }
  row.append(invoiceCell);

  const chargeCell = document.createElement('td');
  if (pendingInvoices.length) {
    let invoicePicker = null;
    if (pendingInvoices.length > 1) {
      invoicePicker = document.createElement('select');
      invoicePicker.className = 'invoice-picker';
      invoicePicker.setAttribute('aria-label', `Selecionar mensalidade para ${student.full_name}`);
      pendingInvoices.forEach((invoice) => {
        const option = document.createElement('option');
        option.value = invoice.id;
        option.textContent = `${formatCurrency(invoice.amountRemaining)} · venc. ${formatDate(invoice.due_date)}${invoice.isOverdue ? ' · atraso' : ''}`;
        invoicePicker.append(option);
      });
      chargeCell.append(invoicePicker);
    } else {
      chargeCell.append(createTextElement('span', 'student-subtext', `${formatCurrency(pendingInvoices[0].amountRemaining)} · venc. ${formatDate(pendingInvoices[0].due_date)}`));
    }

    const chargeButton = document.createElement('button');
    chargeButton.type = 'button';
    chargeButton.className = 'charge-action';
    chargeButton.textContent = 'Cobrar pelo WhatsApp';
    chargeButton.disabled = !normalizedPhone;
    if (!normalizedPhone) {
      chargeButton.textContent = 'Telefone inválido';
      chargeButton.title = 'Cadastre um telefone válido com DDD para preparar a cobrança.';
      nameCell.append(chargeButton);
      nameCell.append(createTextElement('span', 'charge-warning', rawPhone ? 'Confira o DDI e o DDD cadastrados.' : 'Cadastre um WhatsApp ou telefone com DDD.'));
    } else {
      const feedback = createTextElement('span', 'charge-feedback', '');
      feedback.hidden = true;
      nameCell.append(chargeButton, feedback);
      chargeButton.addEventListener('click', () => {
        const invoice = pendingInvoices.find((item) => item.id === (invoicePicker?.value || pendingInvoices[0].id));
        if (!invoice) return;
        const paymentSituation = invoice.isOverdue ? 'em atraso' : 'pendente';
        const message = `Olá, ${student.full_name}! Tudo bem? Passando para lembrar que sua mensalidade da Poukas Team, no valor de ${formatCurrency(invoice.amountRemaining)}, está ${paymentSituation}. O vencimento é dia ${formatDate(invoice.due_date)}. Qualquer dúvida, estamos à disposição!`;
        const recipient = demoMode ? demoWhatsappPhone : normalizedPhone;
        const whatsappUrl = `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
        feedback.textContent = demoMode
          ? 'Conversa de demonstração aberta. Envio manual no WhatsApp.'
          : 'Cobrança preparada para revisão. O envio é manual no WhatsApp.';
        feedback.hidden = false;

        if (!demoMode && firebaseService && currentUser) {
          void firebaseService.recordChargeClick({
            student_id: student.id,
            invoice_id: invoice.id,
            recipient
          }).catch((error) => console.warn('Não foi possível registrar o clique de cobrança.', error));
        }
      });
    }
  } else {
    chargeCell.append(createTextElement('span', 'student-subtext', 'Sem cobrança pendente'));
  }
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete-student-action';
  deleteButton.textContent = 'Excluir aluno';
  deleteButton.addEventListener('click', async () => {
    if (!confirm(`Excluir ${student.full_name}? Esta ação remove todas as cobranças e vínculos desse aluno.`)) return;
    if (demoMode) {
      const index = demoStudents.findIndex((item) => item.id === student.id);
      if (index >= 0) demoStudents.splice(index, 1);
      studentsCache = demoStudents;
      renderStudents();
      renderDashboard();
      renderModalities();
      return;
    }
    if (!firebaseService) return;
    try {
      await firebaseService.deleteStudent(student.id);
    } catch (error) {
      alert(`Não foi possível excluir o aluno: ${error.message}`);
      return;
    }
    await loadStudents();
  });
  nameCell.append(deleteButton);

  row.append(chargeCell);
  return row;
}

function renderStudents() {
  const query = studentSearch.value.trim().toLocaleLowerCase('pt-BR');
  const visibleStudents = studentsCache.filter((student) => {
    const searchable = `${student.full_name} ${student.phone || ''} ${student.whatsapp || ''}`.toLocaleLowerCase('pt-BR');
    return searchable.includes(query);
  });

  studentsTableBody.replaceChildren(...visibleStudents.map(buildStudentRow));
  studentCount.textContent = `${visibleStudents.length} ${visibleStudents.length === 1 ? 'aluno' : 'alunos'}`;
  const fixedStudentCount = document.querySelector('#fixed-student-count');
  if (fixedStudentCount) fixedStudentCount.textContent = String(studentsCache.length);
  studentsTableWrap.hidden = visibleStudents.length === 0;
  studentsFeedback.hidden = visibleStudents.length > 0;
  if (!visibleStudents.length) {
    studentsFeedback.textContent = studentsCache.length ? 'Nenhum aluno corresponde à busca.' : 'Nenhum aluno cadastrado.';
  }
}

function renderModalities() {
  modalitiesList.replaceChildren(...demoModalities.map((modality) => {
    const item = document.createElement('article');
    item.className = 'modality-row';
    const main = document.createElement('div');
    main.className = 'modality-main';
    main.append(createTextElement('span', 'modality-symbol', modality.id === 'jiu-jitsu' ? 'JJ' : modality.id === 'mma' ? 'MMA' : modality.id === 'infantil' ? 'INF' : modality.name.slice(0, 3).toUpperCase()));
    const title = document.createElement('div');
    title.append(createTextElement('h3', '', modality.name));
    title.append(createTextElement('p', '', `${formatCurrency(modality.monthlyAmount)} / mês`));
    main.append(title);

    const students = studentsCache.filter((student) => getStudentModalityNames(student).includes(modality.name));
    const roster = document.createElement('div');
    roster.className = 'modality-roster';
    roster.append(createTextElement('span', 'modality-student-count', `${students.length} ${students.length === 1 ? 'aluno' : 'alunos'}`));
    roster.append(createTextElement('span', 'student-subtext', students.map((student) => student.full_name).join(', ') || 'Nenhum aluno vinculado'));
    item.append(main, roster);

    const actions = document.createElement('div');
    actions.className = 'modality-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'charge-action';
    editButton.textContent = 'Alterar';
    editButton.addEventListener('click', async () => {
      const name = prompt('Nome da modalidade:', modality.name);
      if (name === null) return;
      const priceText = prompt('Valor mensal:', String(modality.monthlyAmount));
      if (priceText === null) return;
      const price = Number(String(priceText).replace(',', '.'));
      if (!name.trim() || !Number.isFinite(price) || price < 0) {
        alert('Informe nome e valor válidos.');
        return;
      }
      modality.name = name.trim();
      modality.monthlyAmount = price;
      if (firebaseService && currentUser) {
        try {
          await firebaseService.updateModality(modality.id, { name: modality.name, monthlyAmount: price });
        } catch (error) { alert(`Não foi possível alterar: ${error.message}`); }
      }
      refreshStudentModalityOptions();
      renderModalities();
      void loadDatabaseModalities();
      void loadDashboardStudents();
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'charge-action';
    deleteButton.textContent = 'Excluir';
    deleteButton.addEventListener('click', async () => {
      if (!confirm(`Excluir a modalidade ${modality.name}?`)) return;
      if (firebaseService && currentUser) {
        try {
          await firebaseService.deactivateModality(modality.id);
        } catch (error) { alert(`Não foi possível excluir: ${error.message}`); return; }
      }
      demoModalities = demoModalities.filter((item) => item.id !== modality.id);
      localStorage.setItem('poukas-modalities', JSON.stringify(demoModalities.filter((item) => !['jiu-jitsu', 'mma', 'infantil'].includes(item.id))));
      refreshStudentModalityOptions();
      renderModalities();
      void loadDatabaseModalities();
      void loadDashboardStudents();
    });
    actions.append(editButton, deleteButton);
    item.append(actions);
    return item;
  }));
}

function updateStudentPricePreview() {
  const selectedIds = [...studentForm.querySelectorAll('input[name="student_modalities"]:checked')].map((input) => input.value);
  const monthlyAmount = demoModalities
    .filter((modality) => selectedIds.includes(modality.id))
    .reduce((total, modality) => total + modality.monthlyAmount, 0);
  document.querySelector('#student-price-preview').textContent = selectedIds.length
    ? `Mensalidade única: ${formatCurrency(monthlyAmount)} / mês`
    : 'Selecione uma modalidade';
}

function getNextDueDate(dueDay) {
  const today = new Date();
  let year = today.getFullYear();
  let month = today.getMonth();
  if (today.getDate() >= dueDay) month += 1;
  const finalDay = new Date(year, month + 1, 0).getDate();
  const dueDate = new Date(year, month, Math.min(dueDay, finalDay));
  return `${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, '0')}-${String(dueDate.getDate()).padStart(2, '0')}`;
}

function saveDemoStudent(event) {
  event.preventDefault();
  if (!demoMode) return;

  const formData = new FormData(studentForm);
  const fullName = String(formData.get('full_name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const dueDay = Number(formData.get('due_day'));
  const modalityIds = formData.getAll('student_modalities').map(String);
  const selectedModalities = demoModalities.filter((modality) => modalityIds.includes(modality.id));
  if (!fullName || !phone || dueDay < 1 || dueDay > 31 || !selectedModalities.length) {
    showNotice(studentFormFeedback, 'Informe nome, telefone, vencimento e pelo menos uma modalidade.');
    return;
  }

  const amountDue = selectedModalities.reduce((total, modality) => total + modality.monthlyAmount, 0);
  const sequence = demoStudentSequence++;
  demoStudents.push({
    id: `demo-student-${sequence}`,
    full_name: `${fullName} (exemplo)`,
    phone,
    whatsapp: phone,
    status: 'ativo',
    modalityIds,
    subscriptions: [{
      id: `demo-subscription-${sequence}`,
      status: 'ativo',
      invoices: [{
        id: `demo-invoice-${sequence}`,
        due_date: getNextDueDate(dueDay),
        amount_due: amountDue,
        status: 'pendente',
        paid_at: null,
        payments: []
      }]
    }]
  });

  studentsCache = demoStudents;
  studentForm.reset();
  studentForm.hidden = true;
  studentSearch.value = '';
  renderStudents();
  renderModalities();
  studentsFeedback.hidden = false;
  studentsFeedback.classList.remove('students-feedback-error');
  studentsFeedback.textContent = `${fullName} adicionado à demonstração. Mensalidade: ${formatCurrency(amountDue)}.`;
}

async function saveStudent(event) {
  event.preventDefault();
  const formData = new FormData(studentForm);
  const fullName = String(formData.get('full_name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const dueDay = Number(formData.get('due_day'));
  const modalityIds = formData.getAll('student_modalities').map(String);
  if (!fullName || !phone || dueDay < 1 || dueDay > 31 || !modalityIds.length) {
    showNotice(studentFormFeedback, 'Informe nome, telefone, vencimento e ao menos uma modalidade.');
    return;
  }
  if (!firebaseService || !currentUser) {
    showNotice(studentFormFeedback, 'Entre novamente para cadastrar alunos.');
    return;
  }
  const modalities = demoModalities.filter((modality) => modalityIds.includes(modality.id));
  try {
    await firebaseService.createStudent({ fullName, phone, dueDay, modalities });
  } catch (error) {
    showNotice(studentFormFeedback, `Não foi possível cadastrar: ${error.message}`);
    return;
  }
  showNotice(studentFormFeedback, 'Aluno cadastrado com sucesso.');
  studentForm.reset();
  studentForm.hidden = true;
  await loadStudents();
}

studentForm.addEventListener('submit', saveStudent);
document.querySelector('#add-student-button').addEventListener('click', () => {
  studentForm.reset();
  studentForm.hidden = false;
});

async function loadStudents() {
  if (demoMode) {
    studentsCache = demoStudents;
    renderStudents();
    renderDashboard();
    return;
  }
  if (!firebaseService) return;

  studentsFeedback.classList.remove('students-feedback-error');
  studentsFeedback.textContent = 'Carregando alunos...';
  studentsFeedback.hidden = false;
  studentsTableWrap.hidden = true;

  try {
    studentsCache = await firebaseService.listStudents();
  } catch (error) {
    studentsFeedback.classList.add('students-feedback-error');
    studentsFeedback.textContent = 'Não foi possível carregar os alunos.';
    console.error('Falha ao carregar alunos:', error);
    return;
  }
  renderStudents();
  renderDashboard();
  const fixedStudentCount = document.querySelector('#fixed-student-count');
  if (fixedStudentCount) fixedStudentCount.textContent = String(studentsCache.length);
}

async function loadDashboardStudents() {
  if (!firebaseService || !currentUser) return;
  try {
    studentsCache = await firebaseService.listStudents();
    renderDashboard();
    const fixedStudentCount = document.querySelector('#fixed-student-count');
    if (fixedStudentCount) fixedStudentCount.textContent = String(studentsCache.length);
  } catch (error) { console.error('Falha ao carregar dados do painel:', error); }
}

function refreshStudentModalityOptions() {
  const fieldset = document.querySelector('.modality-options');
  if (!fieldset) return;
  fieldset.replaceChildren(document.createElement('legend'));
  fieldset.querySelector('legend').textContent = 'Modalidades';
  demoModalities.forEach((modality) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'student_modalities';
    input.value = modality.id;
    label.append(input, document.createTextNode(` ${modality.name} `));
    label.append(createTextElement('span', '', `${formatCurrency(modality.monthlyAmount)}/mês`));
    fieldset.append(label);
  });
  fieldset.querySelectorAll('input').forEach((input) => input.addEventListener('change', updateStudentPricePreview));
}

const addModalityButton = document.querySelector('#add-modality-button');
const modalityForm = document.querySelector('#modality-form');
const cancelModalityForm = document.querySelector('#cancel-modality-form');
const modalityFormFeedback = document.querySelector('#modality-form-feedback');

addModalityButton?.addEventListener('click', () => {
  modalityForm.hidden = false;
  modalityForm.reset();
  document.querySelector('#modality-name-input').focus();
});

cancelModalityForm?.addEventListener('click', () => {
  modalityForm.hidden = true;
  modalityForm.reset();
});

modalityForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(modalityForm);
  const name = String(formData.get('name')).trim();
  const monthlyAmount = Number(formData.get('monthlyAmount'));
  if (!name || !Number.isFinite(monthlyAmount) || monthlyAmount < 0) {
    modalityFormFeedback.textContent = 'Informe um nome e um valor válido.';
    return;
  }
  const id = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$|/g, '') || `modalidade-${Date.now()}`;
  if (demoModalities.some((modality) => modality.id === id)) {
    modalityFormFeedback.textContent = 'Já existe uma modalidade com esse nome.';
    return;
  }
  demoModalities.push({ id, name, monthlyAmount });
  if (firebaseService && currentUser) {
    try {
      await firebaseService.createModality({ id, name, monthlyAmount });
    } catch (error) {
      modalityFormFeedback.textContent = `Não foi possível salvar no Firebase: ${error.message}`;
      demoModalities = demoModalities.filter((item) => item.id !== id);
      return;
    }
  }
  refreshStudentModalityOptions();
  renderModalities();
  modalityForm.hidden = true;
  modalityFormFeedback.textContent = 'Modalidade adicionada.';
});

const publicRegistrationView = document.querySelector('#public-registration-view');
const publicRegistrationForm = document.querySelector('#public-registration-form');
const publicRegistrationFeedback = document.querySelector('#public-registration-feedback');

function slugify(value) {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$|/g, '');
}

function renderPublicModalities() {
  const fieldset = document.querySelector('#public-modality-options');
  if (!fieldset) return;
  fieldset.querySelectorAll('label').forEach((label) => label.remove());
  demoModalities.forEach((modality) => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="checkbox" name="public_modalities" value="${modality.id}" /> ${modality.name} <span>${formatCurrency(modality.monthlyAmount)}/mês</span>`;
    fieldset.append(label);
  });
}

const copyRegistrationLinkButton = document.querySelector('#copy-registration-link');
copyRegistrationLinkButton?.addEventListener('click', async () => {
  const link = `${location.origin}${location.pathname}#cadastro`;
  try {
    await navigator.clipboard.writeText(link);
    copyRegistrationLinkButton.textContent = 'Link copiado';
  } catch (_) {
    prompt('Copie o link de cadastro:', link);
  }
  setTimeout(() => { copyRegistrationLinkButton.textContent = 'Copiar link de cadastro'; }, 1800);
});

publicRegistrationForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(publicRegistrationForm);
  const fullName = String(formData.get('full_name')).trim();
  const phone = String(formData.get('phone')).trim();
  const dueDay = Number(formData.get('due_day'));
  const modalityIds = formData.getAll('public_modalities').map(String);
  if (!fullName || !phone || dueDay < 1 || dueDay > 31 || !modalityIds.length) {
    showNotice(publicRegistrationFeedback, 'Informe nome, telefone, dia de pagamento e uma modalidade.');
    return;
  }
  publicRegistrationFeedback.hidden = false;
  publicRegistrationFeedback.textContent = 'Enviando cadastro...';

  if (firebaseService) {
    try {
      await firebaseService.createPublicRegistration({ fullName, phone, dueDay, modalityIds });
    } catch (error) {
      publicRegistrationFeedback.textContent = 'Não foi possível enviar o cadastro. Tente novamente.';
      return;
    }
  }
  publicRegistrationFeedback.textContent = 'Cadastro enviado com sucesso! Aguarde a confirmação da academia.';
  publicRegistrationForm.reset();
});

async function loadDatabaseModalities() {
  if (!firebaseService) return;
  try {
    const data = await firebaseService.listModalities();
    if (!data?.length) return;
    demoModalities = data.map((item) => ({
      id: item.id,
      name: item.name,
      monthlyAmount: Number(item.monthlyAmount)
    }));
    refreshStudentModalityOptions();
    renderModalities();
    renderPublicModalities();
  } catch (error) { console.error('Falha ao carregar modalidades:', error); }
}

function handlePublicRegistrationRoute() {
  if (location.hash === '#cadastro') {
    authView.hidden = true;
    appView.hidden = true;
    publicRegistrationView.hidden = false;
    void loadDatabaseModalities();
    renderPublicModalities();
    return;
  }

  publicRegistrationView.hidden = true;
  const page = location.hash === '#alunos' ? 'students' : location.hash === '#modalidades' ? 'modalities' : 'dashboard';

  if (appView.hidden === false) {
    setPage(page);
    return;
  }

}

window.addEventListener('hashchange', handlePublicRegistrationRoute);
handlePublicRegistrationRoute();

signOutButton.addEventListener('click', async () => {
  if (demoMode) {
    studentsCache = [];
    studentSearch.value = '';
    setDemoCopy(false);
    showSignedOut();
    return;
  }
  if (!firebaseService) { showSignedOut(); return; }
  signOutButton.disabled = true;
  try {
    await firebaseService.signOut();
    loginForm.reset();
    clearNotices();
    showSignedOut();
  } catch (error) {
    showNotice(authError, 'Não foi possível encerrar a sessão. Tente novamente.');
  } finally { signOutButton.disabled = false; }
});

firebaseService = createFirebaseService(config);
if (!firebaseService) {
  loginButton.disabled = true;
  showNotice(authError, 'Configure os dados do Firebase em firebase-config.js para habilitar o acesso.');
} else {
  async function loadProfile(user) {
    let profile = null;
    try { profile = await firebaseService.getUserProfile(user.uid); }
    catch (error) { console.error('Falha ao carregar perfil Firebase:', error); }
    showSignedIn(user, profile);
    if (location.hash === '#alunos') setPage('students');
    else if (location.hash === '#modalidades') setPage('modalities');
    if (profile?.full_name) document.querySelector('#user-name').textContent = profile.full_name;
    if (profile?.role) document.querySelector('#user-role').textContent = profile.role === 'mestre' ? 'Administrador' : 'Funcionário';
    document.querySelector('#user-avatar').textContent = (profile?.full_name || user.email || 'P').slice(0, 1).toUpperCase();
  }

  forgotPasswordButton.addEventListener('click', () => {
    loginForm.hidden = true;
    resetPasswordForm.hidden = false;
    recoveryFeedback.hidden = true;
    recoveryEmail.value = '';
    recoveryEmail.focus();
  });
  document.querySelector('#back-to-login-button').addEventListener('click', () => {
    resetPasswordForm.hidden = true;
    loginForm.hidden = false;
  });
  resetPasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    recoveryFeedback.hidden = true;
    const submit = document.querySelector('#recovery-submit');
    submit.disabled = true;
    try {
      await firebaseService.sendPasswordReset(recoveryEmail.value.trim());
      showNotice(recoveryFeedback, 'Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha.');
    } catch (error) {
      showNotice(recoveryFeedback, 'Não foi possível enviar o link. Confira o e-mail e tente novamente.');
    } finally { submit.disabled = false; }
  });
  newPasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    newPasswordFeedback.hidden = true;
    const password = String(new FormData(newPasswordForm).get('password') || '');
    const resetCode = firebaseService.getPasswordResetCode();
    if (!resetCode) {
      showNotice(newPasswordFeedback, 'O link expirou ou já foi usado. Solicite um novo link de recuperação.');
      return;
    }
    try {
      await firebaseService.confirmPasswordReset(resetCode, password);
      firebaseService.clearPasswordResetCode();
      newPasswordForm.hidden = true;
      loginForm.hidden = false;
      showNotice(authInfo, 'Senha atualizada. Entre com sua nova senha.');
    } catch (error) {
      showNotice(newPasswordFeedback, 'Não foi possível atualizar a senha. Solicite um novo link e tente novamente.');
    }
  });
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearNotices();
    loginButton.disabled = true;
    loginButton.querySelector('span:first-child').textContent = 'Entrando...';
    const formData = new FormData(loginForm);
    try {
      const credential = await firebaseService.signIn(String(formData.get('username')).trim(), String(formData.get('password')));
      await loadProfile(credential.user);
    } catch (error) {
      showNotice(authError, 'Não foi possível entrar. Verifique o e-mail e a senha.');
    } finally {
      loginButton.disabled = false;
      loginButton.querySelector('span:first-child').textContent = 'Entrar';
    }
  });

  const resetCode = firebaseService.getPasswordResetCode();
  if (resetCode) {
    authView.hidden = false;
    appView.hidden = true;
    loginForm.hidden = true;
    resetPasswordForm.hidden = true;
    newPasswordForm.hidden = false;
    void firebaseService.verifyPasswordResetCode(resetCode).catch(() => {
      showNotice(newPasswordFeedback, 'O link expirou ou já foi usado. Solicite um novo link de recuperação.');
    });
  }
  firebaseService.onAuthStateChanged((user) => {
    if (user) {
      if (location.hash !== '#cadastro') void loadProfile(user);
      if (location.hash === '#cadastro') void loadDatabaseModalities();
    } else if (!resetCode && location.hash !== '#cadastro') {
      currentUser = null;
      studentsCache = [];
      showSignedOut();
    }
  });
  if (location.hash === '#cadastro') void loadDatabaseModalities();
}
const pieColors = ['#172f25', '#d71920', '#9fae57', '#e6a23c', '#7a869a', '#c6c6c6'];

function renderPieChart(elementId, legendId, entries) {
  const chart = document.querySelector(elementId);
  const legend = document.querySelector(legendId);
  if (!chart || !legend) return;

  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  if (!total) {
    chart.style.background = '#ededed';
    legend.innerHTML = '<span class="chart-empty">Sem dados</span>';
    return;
  }

  let start = 0;
  const segments = entries.map((entry, index) => {
    const end = start + (entry.value / total) * 100;
    const segment = `${pieColors[index % pieColors.length]} ${start}% ${end}%`;
    start = end;
    return segment;
  });
  chart.style.background = `conic-gradient(${segments.join(', ')})`;
  chart.setAttribute('aria-label', entries.map((entry) => `${entry.label}: ${entry.value}`).join(', '));

  legend.replaceChildren(...entries.map((entry, index) => {
    const item = document.createElement('div');
    item.className = 'chart-legend-item';
    const dot = document.createElement('span');
    dot.className = 'chart-dot';
    dot.style.background = pieColors[index % pieColors.length];
    const label = document.createElement('span');
    label.textContent = entry.label;
    const value = document.createElement('strong');
    value.textContent = String(entry.value);
    item.append(dot, label, value);
    return item;
  }));
}

function renderDashboard() {
  const students = studentsCache || [];
  const fixedStudentCount = document.querySelector('#fixed-student-count');
  if (fixedStudentCount) fixedStudentCount.textContent = String(students.length);
  document.querySelector('#total-people-count').textContent = String(students.length);
  document.querySelector('#active-people-count').textContent = `${students.filter((student) => student.status === 'ativo').length} ativos`;

  const monthlyRevenue = students.reduce((sum, student) => {
    if (student.status !== 'ativo') return sum;
    const names = getStudentModalityNames(student);
    return sum + names.reduce((total, name) => {
      const modality = demoModalities.find((item) => item.name === name);
      return total + (modality ? Number(modality.monthlyAmount) : 0);
    }, 0);
  }, 0);
  document.querySelector('#monthly-revenue-count').textContent = formatCurrency(monthlyRevenue);

  let pendingCount = 0;
  let pendingAmount = 0;
  let paidCount = 0;
  let paidAmount = 0;
  students.forEach((student) => {
    (student.subscriptions || []).forEach((subscription) => {
      (subscription.invoices || []).forEach((invoice) => {
        const payments = (invoice.payments || []).filter((payment) => payment.status === 'confirmado');
        const paid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
        const remaining = Math.max(0, Number(invoice.amount_due) - paid);
        if (invoice.status === 'pendente' && remaining > 0) {
          pendingCount += 1;
          pendingAmount += remaining;
        }
        if (paid > 0) {
          paidCount += payments.length;
          paidAmount += paid;
        }
      });
    });
  });
  document.querySelector('#pending-invoices-count').textContent = formatCurrency(pendingAmount);
  document.querySelector('#pending-invoices-label').textContent = `${pendingCount} mensalidades`;
  document.querySelector('#paid-invoices-count').textContent = formatCurrency(paidAmount);
  document.querySelector('#paid-invoices-label').textContent = `${paidCount} pagamentos confirmados`;

  const modalityCounts = demoModalities.map((modality) => ({
    label: modality.name,
    value: students.filter((student) => getStudentModalityNames(student).includes(modality.name)).length
  })).filter((entry) => entry.value > 0);
  renderPieChart('#modality-pie-chart', '#modality-chart-legend', modalityCounts);
  renderPieChart('#payment-pie-chart', '#payment-chart-legend', [
    { label: 'Pendentes', value: pendingCount },
    { label: 'Pagas', value: paidCount }
  ]);
}
