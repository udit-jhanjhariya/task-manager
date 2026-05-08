/* ============================================================
   Smart Task Manager — app.js
   - Dual async/await fetches on load (tasks + analytics)
   - WebSocket live updates via Socket.IO
   - Dark mode stored in localStorage
   ============================================================ */

// ── Theme ─────────────────────────────────────────────────────────────────────
const THEME_KEY = 'taskmanager_theme';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const icons = { success: '✅', info: 'ℹ️', danger: '❌' };
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3500);
}

// ── State ─────────────────────────────────────────────────────────────────────
let allTasks = [];
let activeFilter = 'All';
let editingTaskId = null;

// ── API Helpers ───────────────────────────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const defaults = {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
  };
  const res = await fetch(url, { ...defaults, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

// ── Load Data (both fetches awaited concurrently on page load) ─────────────────
async function loadDashboard() {
  try {
    const [tasks, analytics] = await Promise.all([
      apiFetch('/api/tasks'),
      apiFetch('/api/analytics'),
    ]);
    allTasks = tasks;
    renderTasks();
    renderAnalytics(analytics);
  } catch (err) {
    showToast('Failed to load dashboard data.', 'danger');
    console.error(err);
  }
}

async function refreshAll() {
  try {
    const [tasks, analytics] = await Promise.all([
      apiFetch('/api/tasks'),
      apiFetch('/api/analytics'),
    ]);
    allTasks = tasks;
    renderTasks();
    renderAnalytics(analytics);
  } catch (err) {
    console.error('Refresh error:', err);
  }
}

// ── Render Analytics ──────────────────────────────────────────────────────────
function renderAnalytics(data) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('stat-total',       data.total);
  set('stat-completed',   data.completed);
  set('stat-pending',     data.pending);
  set('stat-inprogress',  data.in_progress);

  const pct = data.completion_percentage;
  set('stat-pct', `${pct}%`);
  const fill = document.getElementById('progress-fill');
  if (fill) fill.style.width = `${pct}%`;
}

// ── Render Tasks ──────────────────────────────────────────────────────────────
function renderTasks() {
  const container = document.getElementById('tasks-container');
  if (!container) return;

  const filtered = activeFilter === 'All'
    ? allTasks
    : allTasks.filter(t => t.status === activeFilter);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <p>No tasks found. Click <strong>+ Add Task</strong> to get started.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(task => {
    const statusClass = 'badge-status-' + task.status.replace(/ /g, '-');
    return `
      <div class="task-card priority-${task.priority}" id="task-${task.id}">
        <div class="task-main">
          <div class="task-title">${escHtml(task.title)}</div>
          ${task.description ? `<div class="task-desc">${escHtml(task.description)}</div>` : ''}
          <div class="task-meta">
            <span class="badge badge-priority-${task.priority}">⚑ ${task.priority}</span>
            <span class="badge ${statusClass}">${task.status}</span>
            <span class="task-date">🕐 ${task.created_at}</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="icon-btn edit"   onclick="openEditModal(${task.id})" title="Edit">✏️</button>
          <button class="icon-btn delete" onclick="confirmDelete(${task.id})" title="Delete">🗑️</button>
        </div>
      </div>`;
  }).join('');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Filter Tabs ───────────────────────────────────────────────────────────────
function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.filter === filter);
  });
  renderTasks();
}

// ── Add Task Modal ────────────────────────────────────────────────────────────
function openAddModal() {
  editingTaskId = null;
  document.getElementById('modal-title').textContent = 'Add New Task';
  document.getElementById('task-form').reset();
  document.getElementById('task-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('task-modal').classList.add('hidden');
  document.getElementById('delete-modal').classList.add('hidden');
}

async function submitTask(e) {
  e.preventDefault();
  const title       = document.getElementById('task-title').value.trim();
  const description = document.getElementById('task-description').value.trim();
  const priority    = document.getElementById('task-priority').value;
  const status      = document.getElementById('task-status').value;

  if (!title) { showToast('Title is required.', 'danger'); return; }

  try {
    if (editingTaskId) {
      await apiFetch(`/api/tasks/${editingTaskId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, description, priority, status }),
      });
      showToast('Task updated.', 'success');
    } else {
      await apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, description, priority, status }),
      });
      showToast('Task created.', 'success');
    }
    closeModal();
    await refreshAll();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

// ── Edit Task Modal ───────────────────────────────────────────────────────────
function openEditModal(taskId) {
  const task = allTasks.find(t => t.id === taskId);
  if (!task) return;
  editingTaskId = taskId;
  document.getElementById('modal-title').textContent = 'Edit Task';
  document.getElementById('task-title').value       = task.title;
  document.getElementById('task-description').value = task.description;
  document.getElementById('task-priority').value    = task.priority;
  document.getElementById('task-status').value      = task.status;
  document.getElementById('task-modal').classList.remove('hidden');
}

// ── Delete Confirm ────────────────────────────────────────────────────────────
let pendingDeleteId = null;

function confirmDelete(taskId) {
  pendingDeleteId = taskId;
  document.getElementById('delete-modal').classList.remove('hidden');
}

async function executeDelete() {
  if (!pendingDeleteId) return;
  try {
    await apiFetch(`/api/tasks/${pendingDeleteId}`, { method: 'DELETE' });
    showToast('Task deleted.', 'success');
    closeModal();
    await refreshAll();
  } catch (err) {
    showToast(err.message, 'danger');
  }
  pendingDeleteId = null;
}

// ── WebSocket ─────────────────────────────────────────────────────────────────
function initSocket() {
  if (typeof io === 'undefined') return;
  const socket = io();

  socket.on('connect', () => {
    console.log('[WS] Connected:', socket.id);
  });

  // Live update from any client mutation
  socket.on('task_update', async (data) => {
    const messages = {
      created: '🆕 A new task was added.',
      updated: '✏️ A task was updated.',
      deleted: '🗑️ A task was removed.',
    };
    showToast(messages[data.action] || 'Task list updated.', 'info');
    await refreshAll();   // re-fetch both tasks + analytics
  });
}

// ── Mobile sidebar ────────────────────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('add-task-btn')?.addEventListener('click', openAddModal);
  document.getElementById('task-form')?.addEventListener('submit', submitTask);
  document.getElementById('delete-confirm-btn')?.addEventListener('click', executeDelete);
  document.getElementById('menu-toggle')?.addEventListener('click', toggleSidebar);

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  });

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => setFilter(tab.dataset.filter));
  });

  // Load dashboard if on main page
  if (document.getElementById('tasks-container')) {
    loadDashboard();
    initSocket();
  }
});
