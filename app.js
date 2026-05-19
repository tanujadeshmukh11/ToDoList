/* ─────────────────────────────────────────────────
   Tasky — To-Do List Application
   Vanilla JS · DOM Manipulation · LocalStorage
───────────────────────────────────────────────── */

const STORAGE_KEY = 'tasky_tasks';

/* ── State ─────────────────────────────────────── */
let tasks  = loadTasks();
let filter = 'all'; // 'all' | 'active' | 'completed'

/* ── DOM References ────────────────────────────── */
const taskInput     = document.getElementById('task-input');
const addBtn        = document.getElementById('add-btn');
const prioritySel   = document.getElementById('priority-select');
const taskList      = document.getElementById('task-list');
const emptyState    = document.getElementById('empty-state');
const filterBtns    = document.querySelectorAll('.filter-btn');
const clearComplBtn = document.getElementById('clear-completed');
const totalCount    = document.getElementById('total-count');
const doneCount     = document.getElementById('done-count');
const progressBar   = document.getElementById('progress-bar');
const progressPct   = document.getElementById('progress-pct');
const charLeft      = document.getElementById('char-left');
const sectionLabel  = document.getElementById('section-label');
const taskBadge     = document.getElementById('task-count-badge');
const dateChip      = document.getElementById('date-chip');

/* ── Boot ──────────────────────────────────────── */
init();

function init() {
  renderDateChip();
  renderAll();
  attachEvents();
}

/* ── Date Chip ─────────────────────────────────── */
function renderDateChip() {
  const d = new Date();
  const opts = { weekday: 'long', month: 'long', day: 'numeric' };
  dateChip.textContent = d.toLocaleDateString('en-US', opts);
}

/* ── Events ────────────────────────────────────── */
function attachEvents() {
  /* Add via button */
  addBtn.addEventListener('click', handleAdd);

  /* Add via Enter key */
  taskInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleAdd();
  });

  /* Character counter */
  taskInput.addEventListener('input', () => {
    const rem = 120 - taskInput.value.length;
    charLeft.textContent = rem;
    charLeft.style.color = rem < 20 ? '#c84040' : '';
  });

  /* Filter buttons */
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const labels = { all: 'All Tasks', active: 'Active', completed: 'Completed' };
      sectionLabel.textContent = labels[filter];
      renderList();
    });
  });

  /* Clear completed */
  clearComplBtn.addEventListener('click', () => {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderAll();
  });
}

/* ── Add Task ──────────────────────────────────── */
function handleAdd() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.classList.add('shake');
    taskInput.addEventListener('animationend', () => taskInput.classList.remove('shake'), { once: true });
    return;
  }

  const newTask = {
    id:        Date.now(),
    text,
    priority:  prioritySel.value,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(newTask);
  saveTasks();
  renderAll();

  taskInput.value = '';
  charLeft.textContent = '120';
  taskInput.focus();
}

/* ── Toggle Complete ───────────────────────────── */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderAll();
  }
}

/* ── Delete Task ───────────────────────────────── */
function deleteTask(id) {
  const card = document.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('removing');
    card.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderAll();
    }, { once: true });
  }
}

/* ── Render ────────────────────────────────────── */
function renderAll() {
  renderList();
  renderStats();
}

function renderList() {
  const visible = getFilteredTasks();

  /* Empty state */
  if (visible.length === 0) {
    taskList.innerHTML = '';
    emptyState.classList.add('visible');
    taskBadge.textContent = '0 tasks';
    return;
  }

  emptyState.classList.remove('visible');
  taskBadge.textContent = `${visible.length} task${visible.length !== 1 ? 's' : ''}`;

  taskList.innerHTML = '';
  visible.forEach(task => {
    const li = createTaskCard(task);
    taskList.appendChild(li);
  });
}

function getFilteredTasks() {
  if (filter === 'active')    return tasks.filter(t => !t.completed);
  if (filter === 'completed') return tasks.filter(t => t.completed);
  return tasks;
}

function createTaskCard(task) {
  const li = document.createElement('li');
  li.className = `task-card${task.completed ? ' completed' : ''}`;
  li.dataset.id = task.id;
  li.dataset.priority = task.priority;

  const timeStr = formatTime(task.createdAt);

  li.innerHTML = `
    <input
      type="checkbox"
      class="task-check"
      aria-label="Mark as done"
      ${task.completed ? 'checked' : ''}
    />
    <div class="task-body">
      <span class="task-text">${escapeHTML(task.text)}</span>
      <div class="task-meta">
        <span class="task-time">${timeStr}</span>
        <span class="priority-pill ${task.priority}">${task.priority}</span>
      </div>
    </div>
    <button class="delete-btn" title="Delete task" aria-label="Delete task">✕</button>
  `;

  li.querySelector('.task-check').addEventListener('change', () => toggleTask(task.id));
  li.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));

  return li;
}

function renderStats() {
  const total = tasks.length;
  const done  = tasks.filter(t => t.completed).length;
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);

  totalCount.textContent  = total;
  doneCount.textContent   = done;
  progressBar.style.width = `${pct}%`;
  progressPct.textContent = `${pct}%`;
}

/* ── Helpers ───────────────────────────────────── */
function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── LocalStorage ──────────────────────────────── */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

/* ── Shake animation (CSS-injected) ─────────────── */
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%      { transform: translateX(-6px); }
    40%      { transform: translateX(6px); }
    60%      { transform: translateX(-4px); }
    80%      { transform: translateX(4px); }
  }
  .shake { animation: shake .35s ease both; border-color: #c84040 !important; }
`;
document.head.appendChild(shakeStyle);
