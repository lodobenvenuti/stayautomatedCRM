/* =========================================
   StayAutomated CRM — App Logic
   ========================================= */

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
let draggedDealId = null;
let dragGhost = null;

// ---- Persistence ----
const STORAGE_KEY = 'stayautomated_crm_deals';

function loadDeals() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      deals = JSON.parse(data);
    } else {
      deals = getSampleDeals();
      saveDeals();
    }
  } catch {
    deals = getSampleDeals();
  }
}

function saveDeals() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(deals));
}

// ---- Sample Data ----
function getSampleDeals() {
  return [
    {
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
      id: generateId(),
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
function generateId() {
  return 'deal_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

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
  card.addEventListener('click', (e) => {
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

  // Set drag image
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', draggedDealId);

  // Create a custom ghost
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

  // Clean up ghost
  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
  }

  // Remove all drag-over states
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
  const container = e.currentTarget;
  container.classList.add('drag-over');
}

function handleDragLeave(e) {
  const container = e.currentTarget;
  // Only remove if we actually left the container
  if (!container.contains(e.relatedTarget)) {
    container.classList.remove('drag-over');
  }
}

function handleDrop(e) {
  e.preventDefault();
  const container = e.currentTarget;
  container.classList.remove('drag-over');

  const dealId = e.dataTransfer.getData('text/plain');
  const newStage = container.dataset.stage;

  if (!dealId || !newStage) return;

  const deal = deals.find(d => d.id === dealId);
  if (deal && deal.stage !== newStage) {
    deal.stage = newStage;
    saveDeals();
    render();
  }
}

// ---- Modal / CRUD ----
function openDealModal(dealId) {
  const modal = document.getElementById('modalOverlay');
  const form = document.getElementById('dealForm');
  const title = document.getElementById('modalTitle');
  const deleteBtn = document.getElementById('deleteDealBtn');

  form.reset();

  // Populate stage select
  const stageSelect = document.getElementById('dealStage');
  stageSelect.innerHTML = STAGES.map(s =>
    `<option value="${s.id}">${s.name}</option>`
  ).join('');

  if (dealId) {
    // Edit mode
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
    // Create mode
    title.textContent = 'New Deal';
    document.getElementById('dealId').value = '';
    deleteBtn.style.display = 'none';

    // Default to today + 30 days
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

function saveDeal(e) {
  e.preventDefault();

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

  if (!dealData.name) return;

  if (id) {
    // Update existing
    const index = deals.findIndex(d => d.id === id);
    if (index !== -1) {
      deals[index] = { ...deals[index], ...dealData };
    }
  } else {
    // Create new
    deals.unshift({
      id: generateId(),
      ...dealData,
      createdAt: new Date().toISOString(),
    });
  }

  saveDeals();
  closeDealModal();
  render();
}

function deleteDeal() {
  const id = document.getElementById('dealId').value;
  if (!id) return;

  deals = deals.filter(d => d.id !== id);
  saveDeals();
  closeDealModal();
  render();
}

// ---- Search ----
let searchTimeout;
function handleSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(render, 200);
}

// ---- Event Listeners ----
document.addEventListener('DOMContentLoaded', () => {
  loadDeals();
  render();

  // New deal button
  document.getElementById('addDealBtn').addEventListener('click', () => openDealModal(null));

  // Form submit
  document.getElementById('dealForm').addEventListener('submit', saveDeal);

  // Cancel / Close
  document.getElementById('cancelBtn').addEventListener('click', closeDealModal);
  document.getElementById('modalClose').addEventListener('click', closeDealModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeDealModal();
  });

  // Delete
  document.getElementById('deleteDealBtn').addEventListener('click', deleteDeal);

  // Search
  document.getElementById('searchInput').addEventListener('input', handleSearch);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDealModal();
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !isInputFocused()) {
      e.preventDefault();
      openDealModal(null);
    }
  });
});

function isInputFocused() {
  const active = document.activeElement;
  return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
}
