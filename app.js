/* =========================================
   StayAutomated CRM — App Logic
   Supabase-powered persistence
   ========================================= */

// ---- Supabase Config ----
const SUPABASE_URL = 'https://veeipbvmsvugmilokxne.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZlZWlwYnZtc3Z1Z21pbG9reG5lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5NTE2ODYsImV4cCI6MjA4OTUyNzY4Nn0.4tUvBlMwUtN4vWVDy3o2XgRplexmfHo-gMIXlYh3bqo';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---- Pipeline Stage Definitions ----
const STAGES = [
  { id: 'lead', name: 'Lead', color: 'lead' },
  { id: 'qualified', name: 'Qualified', color: 'qualified' },
  { id: 'proposal', name: 'Proposal Sent', color: 'proposal' },
  { id: 'negotiation', name: 'Negotiation', color: 'negotiation' },
  { id: 'closed-won', name: 'Closed Won', color: 'closed-won' },
  { id: 'closed-lost', name: 'Closed Lost', color: 'closed-lost' },
];

// ---- State ----
let deals = [];
let contacts = [];
let currentView = 'deals';
let draggedDealId = null;
let dragGhost = null;

// ---- Supabase Persistence ----

async function loadDeals() {
  const { data, error } = await supabase
    .from('deals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load deals:', error.message);
    showToast('Failed to load deals from database', 'error');
    return;
  }

  if (data.length === 0) {
    // Seed sample deals on first load
    await seedSampleDeals();
    return;
  }

  deals = data.map(mapFromDb);
  render();
}

async function seedSampleDeals() {
  const samples = getSampleDeals();
  const rows = samples.map(mapToDb);

  const { data, error } = await supabase
    .from('deals')
    .insert(rows)
    .select();

  if (error) {
    console.error('Failed to seed deals:', error.message);
    showToast('Failed to seed sample deals', 'error');
    return;
  }

  deals = data.map(mapFromDb);
  render();
}

async function createDealInDb(dealData) {
  const row = mapToDb(dealData);
  const { data, error } = await supabase
    .from('deals')
    .insert(row)
    .select()
    .single();

  if (error) {
    console.error('Failed to create deal:', error.message);
    showToast('Failed to save deal', 'error');
    return null;
  }

  return mapFromDb(data);
}

async function updateDealInDb(id, updates) {
  const row = mapToDb(updates);
  delete row.created_at;

  const { error } = await supabase
    .from('deals')
    .update(row)
    .eq('id', id);

  if (error) {
    console.error('Failed to update deal:', error.message);
    showToast('Failed to update deal', 'error');
    return false;
  }

  return true;
}

async function deleteDealInDb(id) {
  const { error } = await supabase
    .from('deals')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Failed to delete deal:', error.message);
    showToast('Failed to delete deal', 'error');
    return false;
  }

  return true;
}

// Map between JS camelCase and Supabase snake_case
function mapFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    value: row.value || 0,
    stage: row.stage,
    contact: row.contact || '',
    company: row.company || '',
    expectedClose: row.expected_close || '',
    notes: row.notes || '',
    priority: row.priority || 'medium',
    createdAt: row.created_at,
  };
}

function mapToDb(deal) {
  const row = {
    name: deal.name,
    value: deal.value || 0,
    stage: deal.stage,
    contact: deal.contact || '',
    company: deal.company || '',
    expected_close: deal.expectedClose || null,
    notes: deal.notes || '',
    priority: deal.priority || 'medium',
  };
  if (deal.id) row.id = deal.id;
  if (deal.createdAt) row.created_at = deal.createdAt;
  return row;
}

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ---- Sample Data ----
function getSampleDeals() {
  return [
    {
      name: 'Acme Corp — Enterprise Plan',
      value: 48000,
      stage: 'negotiation',
      contact: 'Sarah Chen',
      company: 'Acme Corp',
      expectedClose: '2026-04-15',
      notes: 'Needs approval from VP of Engineering. Follow up next week.',
      priority: 'high',
      createdAt: '2026-03-01T10:00:00Z',
    },
    {
      name: 'TechFlow — Annual License',
      value: 24000,
      stage: 'proposal',
      contact: 'Marcus Johnson',
      company: 'TechFlow Inc',
      expectedClose: '2026-04-22',
      notes: 'Sent proposal on March 10. Waiting for feedback.',
      priority: 'medium',
      createdAt: '2026-03-05T14:00:00Z',
    },
    {
      name: 'StartupXYZ — Starter',
      value: 6000,
      stage: 'qualified',
      contact: 'Emma Wilson',
      company: 'StartupXYZ',
      expectedClose: '2026-05-01',
      notes: 'Small team, great fit for starter plan.',
      priority: 'low',
      createdAt: '2026-03-10T09:00:00Z',
    },
    {
      name: 'GlobalRetail — Platform',
      value: 120000,
      stage: 'lead',
      contact: 'David Park',
      company: 'GlobalRetail Co',
      expectedClose: '2026-06-30',
      notes: 'Inbound from website. Large potential deal.',
      priority: 'high',
      createdAt: '2026-03-12T16:00:00Z',
    },
    {
      name: 'MediaPro — Team Plan',
      value: 15000,
      stage: 'lead',
      contact: 'Lisa Torres',
      company: 'MediaPro',
      expectedClose: '2026-05-15',
      notes: '',
      priority: 'medium',
      createdAt: '2026-03-14T11:00:00Z',
    },
    {
      name: 'FinanceHub — Custom',
      value: 85000,
      stage: 'qualified',
      contact: 'James Wright',
      company: 'FinanceHub Ltd',
      expectedClose: '2026-04-30',
      notes: 'Requires custom SSO integration. Spoke with CTO.',
      priority: 'high',
      createdAt: '2026-03-08T13:00:00Z',
    },
    {
      name: 'CloudBase — Pro',
      value: 32000,
      stage: 'proposal',
      contact: 'Amy Nguyen',
      company: 'CloudBase',
      expectedClose: '2026-04-10',
      notes: 'Competing with two other vendors.',
      priority: 'medium',
      createdAt: '2026-03-06T08:00:00Z',
    },
    {
      name: 'DataSync — Enterprise',
      value: 67000,
      stage: 'closed-won',
      contact: 'Robert Kim',
      company: 'DataSync Inc',
      expectedClose: '2026-03-15',
      notes: 'Signed! Onboarding starts next week.',
      priority: 'high',
      createdAt: '2026-02-20T10:00:00Z',
    },
    {
      name: 'QuickShip — Basic',
      value: 4500,
      stage: 'closed-lost',
      contact: 'Tom Baker',
      company: 'QuickShip',
      expectedClose: '2026-03-10',
      notes: 'Went with competitor on price.',
      priority: 'low',
      createdAt: '2026-02-15T15:00:00Z',
    },
  ];
}

// ---- Utilities ----
function formatCurrency(value) {
  if (!value && value !== 0) return '';
  return '$' + Number(value).toLocaleString('en-US');
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getDateClass(dateStr) {
  if (!dateStr) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  const diff = (target - today) / (1000 * 60 * 60 * 24);
  if (diff < 0) return 'overdue';
  if (diff <= 7) return 'soon';
  return '';
}

// ---- Rendering ----
function render() {
  const pipeline = document.getElementById('pipeline');
  const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();

  // Filter deals
  const filteredDeals = searchTerm
    ? deals.filter(d =>
        d.name.toLowerCase().includes(searchTerm) ||
        (d.company && d.company.toLowerCase().includes(searchTerm)) ||
        (d.contact && d.contact.toLowerCase().includes(searchTerm))
      )
    : deals;

  // Update counters
  const activeDealCount = deals.filter(d => d.stage !== 'closed-won' && d.stage !== 'closed-lost').length;
  const totalValue = deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  document.getElementById('dealCount').textContent = `${activeDealCount} active deal${activeDealCount !== 1 ? 's' : ''}`;
  document.getElementById('totalValue').textContent = formatCurrency(totalValue) + ' pipeline';

  pipeline.innerHTML = '';

  STAGES.forEach(stage => {
    const stageDeals = filteredDeals.filter(d => d.stage === stage.id);
    const stageValue = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);

    const col = document.createElement('div');
    col.className = 'stage-column';
    col.innerHTML = `
      <div class="stage-header">
        <div class="stage-header-left">
          <div class="stage-dot stage-color-${stage.color}"></div>
          <span class="stage-name">${stage.name}</span>
          <span class="stage-count">${stageDeals.length}</span>
        </div>
        <span class="stage-total">${stageValue > 0 ? formatCurrency(stageValue) : ''}</span>
      </div>
    `;

    const cardsContainer = document.createElement('div');
    cardsContainer.className = 'stage-cards';
    cardsContainer.dataset.stage = stage.id;

    // Drop zone events
    cardsContainer.addEventListener('dragover', handleDragOver);
    cardsContainer.addEventListener('dragenter', handleDragEnter);
    cardsContainer.addEventListener('dragleave', handleDragLeave);
    cardsContainer.addEventListener('drop', handleDrop);

    if (stageDeals.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = searchTerm ? 'No matches' : 'No deals yet';
      cardsContainer.appendChild(empty);
    } else {
      stageDeals.forEach(deal => {
        cardsContainer.appendChild(createDealCard(deal));
      });
    }

    col.appendChild(cardsContainer);
    pipeline.appendChild(col);
  });
}

function createDealCard(deal) {
  const card = document.createElement('div');
  card.className = 'deal-card';
  card.draggable = true;
  card.dataset.dealId = deal.id;

  const dateClass = getDateClass(deal.expectedClose);
  const closedStage = deal.stage === 'closed-won' || deal.stage === 'closed-lost';

  card.innerHTML = `
    <div class="priority-indicator ${deal.priority || 'medium'}"></div>
    <div class="deal-card-top">
      <span class="deal-card-name">${escapeHtml(deal.name)}</span>
      ${deal.value ? `<span class="deal-card-value">${formatCurrency(deal.value)}</span>` : ''}
    </div>
    ${deal.company ? `<div class="deal-card-company">${escapeHtml(deal.company)}</div>` : ''}
    <div class="deal-card-meta">
      ${deal.contact ? `
        <div class="deal-card-contact">
          <div class="contact-avatar">${getInitials(deal.contact)}</div>
          <span>${escapeHtml(deal.contact)}</span>
        </div>
      ` : '<div></div>'}
      ${deal.expectedClose && !closedStage ? `
        <span class="deal-card-date ${dateClass}">${formatDate(deal.expectedClose)}</span>
      ` : ''}
    </div>
  `;

  // Click to edit
  card.addEventListener('click', () => {
    if (card.classList.contains('dragging')) return;
    openDealModal(deal.id);
  });

  // Drag events
  card.addEventListener('dragstart', handleDragStart);
  card.addEventListener('dragend', handleDragEnd);

  return card;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---- Drag & Drop ----
function handleDragStart(e) {
  const card = e.target.closest('.deal-card');
  if (!card) return;

  draggedDealId = card.dataset.dealId;
  card.classList.add('dragging');

  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', draggedDealId);

  dragGhost = card.cloneNode(true);
  dragGhost.classList.remove('dragging');
  dragGhost.classList.add('deal-card-ghost');
  dragGhost.style.position = 'absolute';
  dragGhost.style.top = '-1000px';
  dragGhost.style.width = card.offsetWidth + 'px';
  document.body.appendChild(dragGhost);
  e.dataTransfer.setDragImage(dragGhost, card.offsetWidth / 2, 20);
}

function handleDragEnd(e) {
  const card = e.target.closest('.deal-card');
  if (card) card.classList.remove('dragging');
  draggedDealId = null;

  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
  }

  document.querySelectorAll('.stage-cards.drag-over').forEach(el => {
    el.classList.remove('drag-over');
  });
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
  const container = e.currentTarget;
  if (!container.contains(e.relatedTarget)) {
    container.classList.remove('drag-over');
  }
}

async function handleDrop(e) {
  e.preventDefault();
  const container = e.currentTarget;
  container.classList.remove('drag-over');

  const dealId = e.dataTransfer.getData('text/plain');
  const newStage = container.dataset.stage;

  if (!dealId || !newStage) return;

  const deal = deals.find(d => d.id === dealId);
  if (deal && deal.stage !== newStage) {
    const oldStage = deal.stage;
    deal.stage = newStage;
    render(); // Optimistic UI update

    const success = await updateDealInDb(dealId, { stage: newStage });
    if (!success) {
      // Rollback on failure
      deal.stage = oldStage;
      render();
    }
  }
}

// ---- Modal / CRUD ----
function openDealModal(dealId) {
  const modal = document.getElementById('modalOverlay');
  const form = document.getElementById('dealForm');
  const title = document.getElementById('modalTitle');
  const deleteBtn = document.getElementById('deleteDealBtn');

  form.reset();

  const stageSelect = document.getElementById('dealStage');
  stageSelect.innerHTML = STAGES.map(s =>
    `<option value="${s.id}">${s.name}</option>`
  ).join('');

  if (dealId) {
    const deal = deals.find(d => d.id === dealId);
    if (!deal) return;

    title.textContent = 'Edit Deal';
    document.getElementById('dealId').value = deal.id;
    document.getElementById('dealName').value = deal.name;
    document.getElementById('dealValue').value = deal.value || '';
    document.getElementById('dealStage').value = deal.stage;
    document.getElementById('dealContact').value = deal.contact || '';
    document.getElementById('dealCompany').value = deal.company || '';
    document.getElementById('dealExpectedClose').value = deal.expectedClose || '';
    document.getElementById('dealNotes').value = deal.notes || '';

    const priorityRadio = form.querySelector(`input[name="priority"][value="${deal.priority || 'medium'}"]`);
    if (priorityRadio) priorityRadio.checked = true;

    deleteBtn.style.display = 'inline-flex';
  } else {
    title.textContent = 'New Deal';
    document.getElementById('dealId').value = '';
    deleteBtn.style.display = 'none';

    const defaultClose = new Date();
    defaultClose.setDate(defaultClose.getDate() + 30);
    document.getElementById('dealExpectedClose').value = defaultClose.toISOString().split('T')[0];
  }

  modal.classList.add('active');
  setTimeout(() => document.getElementById('dealName').focus(), 100);
}

function closeDealModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

async function saveDeal(e) {
  e.preventDefault();

  const saveBtn = document.getElementById('saveDealBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  const id = document.getElementById('dealId').value;
  const dealData = {
    name: document.getElementById('dealName').value.trim(),
    value: Number(document.getElementById('dealValue').value) || 0,
    stage: document.getElementById('dealStage').value,
    contact: document.getElementById('dealContact').value.trim(),
    company: document.getElementById('dealCompany').value.trim(),
    expectedClose: document.getElementById('dealExpectedClose').value,
    notes: document.getElementById('dealNotes').value.trim(),
    priority: document.querySelector('input[name="priority"]:checked')?.value || 'medium',
  };

  if (!dealData.name) {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Deal';
    return;
  }

  if (id) {
    // Update existing
    const success = await updateDealInDb(id, dealData);
    if (success) {
      const index = deals.findIndex(d => d.id === id);
      if (index !== -1) {
        deals[index] = { ...deals[index], ...dealData };
      }
    }
  } else {
    // Create new
    const newDeal = await createDealInDb(dealData);
    if (newDeal) {
      deals.unshift(newDeal);
    }
  }

  saveBtn.disabled = false;
  saveBtn.textContent = 'Save Deal';
  closeDealModal();
  render();
}

async function deleteDeal() {
  const id = document.getElementById('dealId').value;
  if (!id) return;

  const deleteBtn = document.getElementById('deleteDealBtn');
  deleteBtn.disabled = true;
  deleteBtn.textContent = 'Deleting...';

  const success = await deleteDealInDb(id);
  if (success) {
    deals = deals.filter(d => d.id !== id);
  }

  deleteBtn.disabled = false;
  deleteBtn.textContent = 'Delete';
  closeDealModal();
  render();
}

// ---- Search ----
let searchTimeout;
function handleSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(render, 200);
}

// ---- Realtime Subscription ----
function subscribeToChanges() {
  supabase
    .channel('deals-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'deals' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        const newDeal = mapFromDb(payload.new);
        if (!deals.find(d => d.id === newDeal.id)) {
          deals.unshift(newDeal);
          render();
        }
      } else if (payload.eventType === 'UPDATE') {
        const updated = mapFromDb(payload.new);
        const index = deals.findIndex(d => d.id === updated.id);
        if (index !== -1) {
          deals[index] = updated;
          render();
        }
      } else if (payload.eventType === 'DELETE') {
        deals = deals.filter(d => d.id !== payload.old.id);
        render();
      }
    })
    .subscribe();
}

// ---- Event Listeners ----
document.addEventListener('DOMContentLoaded', async () => {
  // Load both datasets
  await Promise.all([loadDeals(), loadContacts()]);
  subscribeToChanges();
  subscribeToContactChanges();

  // View switching
  document.querySelectorAll('.nav-item[data-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(el.dataset.view);
    });
  });

  // Deals events
  document.getElementById('addDealBtn').addEventListener('click', () => openDealModal(null));
  document.getElementById('dealForm').addEventListener('submit', saveDeal);
  document.getElementById('cancelBtn').addEventListener('click', closeDealModal);
  document.getElementById('modalClose').addEventListener('click', closeDealModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeDealModal();
  });
  document.getElementById('deleteDealBtn').addEventListener('click', deleteDeal);
  document.getElementById('searchInput').addEventListener('input', handleSearch);

  // Contact drawer events
  document.getElementById('addContactBtn').addEventListener('click', () => openContactDrawer(null));
  document.getElementById('contactDrawerForm').addEventListener('submit', saveContact);
  document.getElementById('drawerCloseBtn').addEventListener('click', closeContactDrawer);
  document.getElementById('contactDrawerBackdrop').addEventListener('click', closeContactDrawer);
  document.getElementById('drawerEditBtn').addEventListener('click', switchDrawerToEdit);
  document.getElementById('drawerCancelEditBtn').addEventListener('click', () => {
    if (drawerMode === 'create') {
      closeContactDrawer();
    } else {
      // Return to view mode
      openContactDrawer(selectedContactId);
    }
  });
  document.getElementById('drawerDeleteBtn').addEventListener('click', deleteContact);
  document.getElementById('contactSearchInput').addEventListener('input', handleContactSearch);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDealModal();
      closeContactDrawer();
    }
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !isInputFocused()) {
      e.preventDefault();
      if (currentView === 'deals') openDealModal(null);
      else if (currentView === 'contacts') openContactDrawer(null);
    }
  });
});

function isInputFocused() {
  const active = document.activeElement;
  return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
}

// =========================================
// VIEW SWITCHING
// =========================================

function switchView(view) {
  currentView = view;

  // Update sidebar
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === view);
  });

  // Update views
  document.querySelectorAll('.view').forEach(el => {
    el.classList.remove('active-view');
  });

  if (view === 'deals') {
    document.getElementById('dealsView').classList.add('active-view');
  } else if (view === 'contacts') {
    document.getElementById('contactsView').classList.add('active-view');
    renderContacts();
  }
}

// =========================================
// CONTACTS — Supabase Persistence
// =========================================

function contactFromDb(row) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email || '',
    phone: row.phone || '',
    company: row.company || '',
    title: row.title || '',
    notes: row.notes || '',
    createdAt: row.created_at,
  };
}

function contactToDb(c) {
  const row = {
    first_name: c.firstName,
    last_name: c.lastName,
    email: c.email || '',
    phone: c.phone || '',
    company: c.company || '',
    title: c.title || '',
    notes: c.notes || '',
  };
  if (c.id) row.id = c.id;
  if (c.createdAt) row.created_at = c.createdAt;
  return row;
}

async function loadContacts() {
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load contacts:', error.message);
    showToast('Failed to load contacts', 'error');
    return;
  }

  if (data.length === 0) {
    await seedSampleContacts();
    return;
  }

  contacts = data.map(contactFromDb);
  renderContacts();
}

async function seedSampleContacts() {
  const samples = [
    { firstName: 'Sarah', lastName: 'Chen', email: 'sarah@acmecorp.com', phone: '+1 (415) 555-0101', company: 'Acme Corp', title: 'VP of Engineering', notes: 'Key decision maker for enterprise deal.' },
    { firstName: 'Marcus', lastName: 'Johnson', email: 'marcus@techflow.io', phone: '+1 (628) 555-0202', company: 'TechFlow Inc', title: 'CTO', notes: 'Prefers email communication.' },
    { firstName: 'Emma', lastName: 'Wilson', email: 'emma@startupxyz.com', phone: '+1 (510) 555-0303', company: 'StartupXYZ', title: 'Founder & CEO', notes: '' },
    { firstName: 'David', lastName: 'Park', email: 'david@globalretail.com', phone: '+1 (212) 555-0404', company: 'GlobalRetail Co', title: 'Head of Procurement', notes: 'Inbound lead from website.' },
    { firstName: 'Lisa', lastName: 'Torres', email: 'lisa@mediapro.co', phone: '+1 (323) 555-0505', company: 'MediaPro', title: 'Marketing Director', notes: '' },
    { firstName: 'James', lastName: 'Wright', email: 'james@financehub.com', phone: '+1 (617) 555-0606', company: 'FinanceHub Ltd', title: 'CTO', notes: 'Needs custom SSO integration.' },
    { firstName: 'Amy', lastName: 'Nguyen', email: 'amy@cloudbase.io', phone: '+1 (408) 555-0707', company: 'CloudBase', title: 'Engineering Manager', notes: 'Evaluating multiple vendors.' },
    { firstName: 'Robert', lastName: 'Kim', email: 'robert@datasync.com', phone: '+1 (650) 555-0808', company: 'DataSync Inc', title: 'VP of Sales', notes: 'Signed deal, starting onboarding.' },
  ];

  const rows = samples.map(contactToDb);
  const { data, error } = await supabase.from('contacts').insert(rows).select();

  if (error) {
    console.error('Failed to seed contacts:', error.message);
    showToast('Failed to seed contacts', 'error');
    return;
  }

  contacts = data.map(contactFromDb);
  renderContacts();
}

async function createContactInDb(contactData) {
  const row = contactToDb(contactData);
  const { data, error } = await supabase.from('contacts').insert(row).select().single();

  if (error) {
    console.error('Failed to create contact:', error.message);
    showToast('Failed to save contact', 'error');
    return null;
  }

  return contactFromDb(data);
}

async function updateContactInDb(id, updates) {
  const row = contactToDb(updates);
  delete row.created_at;

  const { error } = await supabase.from('contacts').update(row).eq('id', id);

  if (error) {
    console.error('Failed to update contact:', error.message);
    showToast('Failed to update contact', 'error');
    return false;
  }

  return true;
}

async function deleteContactInDb(id) {
  const { error } = await supabase.from('contacts').delete().eq('id', id);

  if (error) {
    console.error('Failed to delete contact:', error.message);
    showToast('Failed to delete contact', 'error');
    return false;
  }

  return true;
}

// =========================================
// CONTACTS — Rendering (Attio-style)
// =========================================

// Avatar color assignment based on name hash
function getAvatarColorClass(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return 'avatar-color-' + (Math.abs(hash) % 8);
}

let selectedContactId = null;

function renderContacts() {
  const searchTerm = document.getElementById('contactSearchInput').value.toLowerCase().trim();
  const tbody = document.getElementById('contactsBody');
  const emptyEl = document.getElementById('contactsEmpty');
  const table = document.getElementById('contactsTable');

  const filtered = searchTerm
    ? contacts.filter(c =>
        (c.firstName + ' ' + c.lastName).toLowerCase().includes(searchTerm) ||
        c.email.toLowerCase().includes(searchTerm) ||
        c.company.toLowerCase().includes(searchTerm) ||
        c.title.toLowerCase().includes(searchTerm)
      )
    : contacts;

  document.getElementById('contactCount').textContent = `${contacts.length} contact${contacts.length !== 1 ? 's' : ''}`;

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    table.style.display = 'none';
    emptyEl.style.display = 'flex';
    emptyEl.textContent = searchTerm ? 'No matches' : 'No contacts yet';
    return;
  }

  table.style.display = '';
  emptyEl.style.display = 'none';

  filtered.forEach(contact => {
    const fullName = contact.firstName + ' ' + contact.lastName;
    const colorClass = getAvatarColorClass(fullName);
    const tr = document.createElement('tr');
    tr.dataset.contactId = contact.id;
    if (contact.id === selectedContactId) {
      tr.classList.add('selected-row');
    }
    tr.innerHTML = `
      <td>
        <div class="contact-name-cell">
          <div class="contact-avatar ${colorClass}">${getInitials(fullName)}</div>
          <span>${escapeHtml(fullName)}</span>
        </div>
      </td>
      <td class="contact-email">${escapeHtml(contact.email || '—')}</td>
      <td class="contact-phone col-hide-mobile">${escapeHtml(contact.phone || '—')}</td>
      <td class="contact-company-cell">${contact.company ? `<span class="contact-company-badge"><span class="company-dot"></span>${escapeHtml(contact.company)}</span>` : '<span style="color:var(--text-muted)">—</span>'}</td>
      <td class="contact-title-cell col-hide-mobile">${escapeHtml(contact.title || '—')}</td>
      <td class="contact-date-cell col-hide-mobile">${formatContactDate(contact.createdAt)}</td>
    `;
    tr.addEventListener('click', () => openContactDrawer(contact.id));
    tbody.appendChild(tr);
  });
}

function formatContactDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// =========================================
// CONTACTS — Drawer / CRUD (Attio-style)
// =========================================

let drawerMode = 'view'; // 'view' | 'edit' | 'create'

function openContactDrawer(contactId) {
  const overlay = document.getElementById('contactDrawerOverlay');
  const viewBody = document.getElementById('drawerBody');
  const editForm = document.getElementById('contactDrawerForm');
  const editBtn = document.getElementById('drawerEditBtn');

  if (contactId) {
    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return;

    selectedContactId = contactId;
    renderContacts(); // highlight selected row

    // Populate view mode
    const fullName = contact.firstName + ' ' + contact.lastName;
    const colorClass = getAvatarColorClass(fullName);
    const avatar = document.getElementById('drawerAvatar');
    avatar.className = 'drawer-avatar ' + colorClass;
    avatar.textContent = getInitials(fullName);

    document.getElementById('drawerName').textContent = fullName;
    document.getElementById('drawerTitle').textContent = contact.title || '';
    document.getElementById('drawerCompany').textContent = contact.company || '';

    document.getElementById('drawerEmailValue').innerHTML = contact.email
      ? `<a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`
      : '<span class="empty">Not set</span>';
    document.getElementById('drawerPhoneValue').innerHTML = contact.phone
      ? `<a href="tel:${escapeHtml(contact.phone)}">${escapeHtml(contact.phone)}</a>`
      : '<span class="empty">Not set</span>';
    document.getElementById('drawerCompanyValue').textContent = contact.company || '';
    document.getElementById('drawerCompanyValue').className = 'drawer-field-value' + (contact.company ? '' : ' empty');
    if (!contact.company) document.getElementById('drawerCompanyValue').textContent = 'Not set';
    document.getElementById('drawerTitleValue').textContent = contact.title || '';
    document.getElementById('drawerTitleValue').className = 'drawer-field-value' + (contact.title ? '' : ' empty');
    if (!contact.title) document.getElementById('drawerTitleValue').textContent = 'Not set';
    document.getElementById('drawerDateValue').textContent = formatContactDate(contact.createdAt);

    document.getElementById('drawerNotesValue').textContent = contact.notes || '';
    document.getElementById('drawerNotesValue').className = 'drawer-field-value' + (contact.notes ? '' : ' empty');
    if (!contact.notes) document.getElementById('drawerNotesValue').textContent = 'No notes yet';

    // Email/Call buttons
    document.getElementById('drawerEmailBtn').onclick = () => {
      if (contact.email) window.location.href = 'mailto:' + contact.email;
    };
    document.getElementById('drawerCallBtn').onclick = () => {
      if (contact.phone) window.location.href = 'tel:' + contact.phone;
    };

    // Show view mode
    drawerMode = 'view';
    viewBody.style.display = '';
    editForm.style.display = 'none';
    editBtn.style.display = '';
  } else {
    // New contact → go straight to edit mode
    selectedContactId = null;
    drawerMode = 'create';
    viewBody.style.display = 'none';
    editForm.style.display = '';
    editBtn.style.display = 'none';

    document.getElementById('contactDrawerForm').reset();
    document.getElementById('drawerContactId').value = '';
    document.getElementById('drawerDeleteBtn').style.display = 'none';
    setTimeout(() => document.getElementById('drawerFirstName').focus(), 200);
  }

  overlay.classList.add('active');
}

function switchDrawerToEdit() {
  const contact = contacts.find(c => c.id === selectedContactId);
  if (!contact) return;

  drawerMode = 'edit';
  document.getElementById('drawerBody').style.display = 'none';
  document.getElementById('contactDrawerForm').style.display = '';
  document.getElementById('drawerEditBtn').style.display = 'none';

  // Populate form
  document.getElementById('drawerContactId').value = contact.id;
  document.getElementById('drawerFirstName').value = contact.firstName;
  document.getElementById('drawerLastName').value = contact.lastName;
  document.getElementById('drawerEditEmail').value = contact.email;
  document.getElementById('drawerEditPhone').value = contact.phone;
  document.getElementById('drawerEditCompany').value = contact.company;
  document.getElementById('drawerEditTitle').value = contact.title;
  document.getElementById('drawerEditNotes').value = contact.notes;
  document.getElementById('drawerDeleteBtn').style.display = 'inline-flex';

  setTimeout(() => document.getElementById('drawerFirstName').focus(), 100);
}

function closeContactDrawer() {
  document.getElementById('contactDrawerOverlay').classList.remove('active');
  selectedContactId = null;
  drawerMode = 'view';
  renderContacts();
}

// Keep old function name for backward compatibility with keyboard shortcut
function openContactModal(contactId) {
  openContactDrawer(contactId);
}

function closeContactModal() {
  closeContactDrawer();
}

async function saveContact(e) {
  e.preventDefault();

  const saveBtn = document.getElementById('drawerSaveBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  const id = document.getElementById('drawerContactId').value;
  const contactData = {
    firstName: document.getElementById('drawerFirstName').value.trim(),
    lastName: document.getElementById('drawerLastName').value.trim(),
    email: document.getElementById('drawerEditEmail').value.trim(),
    phone: document.getElementById('drawerEditPhone').value.trim(),
    company: document.getElementById('drawerEditCompany').value.trim(),
    title: document.getElementById('drawerEditTitle').value.trim(),
    notes: document.getElementById('drawerEditNotes').value.trim(),
  };

  if (!contactData.firstName || !contactData.lastName) {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save';
    return;
  }

  if (id) {
    const success = await updateContactInDb(id, contactData);
    if (success) {
      const index = contacts.findIndex(c => c.id === id);
      if (index !== -1) {
        contacts[index] = { ...contacts[index], ...contactData };
      }
      // Refresh drawer view with updated data
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
      selectedContactId = id;
      openContactDrawer(id);
      renderContacts();
      return;
    }
  } else {
    const newContact = await createContactInDb(contactData);
    if (newContact) {
      contacts.unshift(newContact);
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
      selectedContactId = newContact.id;
      openContactDrawer(newContact.id);
      renderContacts();
      return;
    }
  }

  saveBtn.disabled = false;
  saveBtn.textContent = 'Save';
}

async function deleteContact() {
  const id = document.getElementById('drawerContactId').value;
  if (!id) return;

  const deleteBtn = document.getElementById('drawerDeleteBtn');
  deleteBtn.disabled = true;
  deleteBtn.textContent = 'Deleting...';

  const success = await deleteContactInDb(id);
  if (success) {
    contacts = contacts.filter(c => c.id !== id);
  }

  deleteBtn.disabled = false;
  deleteBtn.textContent = 'Delete';
  closeContactDrawer();
  renderContacts();
}

// ---- Contacts Search ----
let contactSearchTimeout;
function handleContactSearch() {
  clearTimeout(contactSearchTimeout);
  contactSearchTimeout = setTimeout(renderContacts, 200);
}

// ---- Contacts Realtime ----
function subscribeToContactChanges() {
  supabase
    .channel('contacts-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'contacts' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        const newContact = contactFromDb(payload.new);
        if (!contacts.find(c => c.id === newContact.id)) {
          contacts.unshift(newContact);
          renderContacts();
        }
      } else if (payload.eventType === 'UPDATE') {
        const updated = contactFromDb(payload.new);
        const index = contacts.findIndex(c => c.id === updated.id);
        if (index !== -1) {
          contacts[index] = updated;
          renderContacts();
        }
      } else if (payload.eventType === 'DELETE') {
        contacts = contacts.filter(c => c.id !== payload.old.id);
        renderContacts();
      }
    })
    .subscribe();
}
