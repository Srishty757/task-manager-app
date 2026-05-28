const STORAGE_KEY = "modern-task-manager.tasks";
const UI_STATE_KEY = "modern-task-manager.ui-state";
const DRAFT_KEY = "modern-task-manager.draft";

const taskForm = document.querySelector("#task-form");
const taskTitle = document.querySelector("#task-title");
const taskDate = document.querySelector("#task-date");
const taskPriority = document.querySelector("#task-priority");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedButton = document.querySelector("#clear-completed");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const completedCount = document.querySelector("#completed-count");

const uiState = loadUiState();
let tasks = loadTasks();
let activeFilter = uiState.activeFilter ?? "all";
let searchTerm = uiState.searchTerm ?? "";

const draft = loadDraft();
if (draft.title) taskTitle.value = draft.title;
if (draft.dueDate) taskDate.value = draft.dueDate;
if (draft.priority) taskPriority.value = draft.priority;

searchInput.value = searchTerm;
setActiveFilterButton();

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskTitle.value.trim();

  if (!title) {
    taskTitle.focus();
    return;
  }

  tasks.unshift({
    id: crypto.randomUUID(),
    title,
    dueDate: taskDate.value,
    priority: taskPriority.value,
    completed: false,
    createdAt: new Date().toISOString()
  });

  taskForm.reset();
  taskPriority.value = "medium";
  taskTitle.focus();
  clearDraft();
  saveAndRender();
});

taskTitle.addEventListener("input", saveDraft);
taskDate.addEventListener("input", saveDraft);
taskPriority.addEventListener("input", saveDraft);

taskList.addEventListener("click", (event) => {
  const taskItem = event.target.closest(".task-item");

  if (!taskItem) {
    return;
  }

  const taskId = taskItem.dataset.id;

  if (event.target.closest(".complete-btn")) {
    tasks = tasks.map((task) => (
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
    saveAndRender();
  }

  if (event.target.closest(".delete-btn")) {
    tasks = tasks.filter((task) => task.id !== taskId);
    saveAndRender();
  }
});

searchInput.addEventListener("input", (event) => {
  searchTerm = event.target.value.trim().toLowerCase();
  saveUiState();
  renderTasks();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    saveUiState();
    renderTasks();
  });
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveAndRender();
});

function loadTasks() {
  const stored = safeStorageGet(STORAGE_KEY);

  if (!stored) {
    return [];
  }

  try {
    return JSON.parse(stored) ?? [];
  } catch {
    return [];
  }
}

function saveAndRender() {
  saveTasks();
  saveUiState();
  renderTasks();
}

function saveTasks() {
  safeStorageSet(STORAGE_KEY, JSON.stringify(tasks));
}

function saveUiState() {
  safeStorageSet(UI_STATE_KEY, JSON.stringify({
    activeFilter,
    searchTerm
  }));
}

function saveDraft() {
  safeStorageSet(DRAFT_KEY, JSON.stringify({
    title: taskTitle.value,
    dueDate: taskDate.value,
    priority: taskPriority.value
  }));
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {}
}

function renderTasks() {
  const visibleTasks = tasks
    .filter(matchesFilter)
    .filter(matchesSearch)
    .sort(sortTasks);

  taskList.innerHTML = visibleTasks.map(createTaskMarkup).join("");
  emptyState.classList.toggle("visible", visibleTasks.length === 0);
  updateCounts();
}

function sortTasks(a, b) {
  if (a.completed !== b.completed) {
    return a.completed - b.completed;
  }

  const aHasDate = Boolean(a.dueDate);
  const bHasDate = Boolean(b.dueDate);

  if (aHasDate !== bHasDate) {
    return aHasDate ? -1 : 1;
  }

  if (a.dueDate !== b.dueDate) {
    return a.dueDate.localeCompare(b.dueDate);
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };

  if (a.priority !== b.priority) {
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  }

  return new Date(b.createdAt) - new Date(a.createdAt);
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function loadUiState() {
  const stored = safeStorageGet(UI_STATE_KEY);

  if (!stored) {
    return {};
  }

  try {
    return JSON.parse(stored);
  } catch {
    return {};
  }
}

function loadDraft() {
  const stored = safeStorageGet(DRAFT_KEY);

  if (!stored) {
    return {};
  }

  try {
    return JSON.parse(stored);
  } catch {
    return {};
  }
}

function setActiveFilterButton() {
  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === activeFilter);
  });
}

function matchesFilter(task) {
  if (activeFilter === "completed") {
    return task.completed;
  }

  if (activeFilter === "pending") {
    return !task.completed;
  }

  return true;
}

function matchesSearch(task) {
  return task.title.toLowerCase().includes(searchTerm);
}

function createTaskMarkup(task) {
  const dueLabel = task.dueDate ? formatDueDate(task.dueDate) : "No due date";
  const overdue = task.dueDate && !task.completed && isOverdue(task.dueDate);

  return `
    <li class="task-item ${task.completed ? "completed" : ""}" data-id="${task.id}">
      <button class="complete-btn" type="button" aria-label="${task.completed ? "Mark pending" : "Mark completed"}">
        ✓
      </button>
      <div class="task-content">
        <p class="task-title">${escapeHtml(task.title)}</p>
        <div class="task-meta">
          <span class="badge priority-${task.priority}">${task.priority}</span>
          <span class="due-date ${overdue ? "overdue" : ""}">${dueLabel}</span>
        </div>
      </div>
      <button class="delete-btn" type="button" aria-label="Delete task">×</button>
    </li>
  `;
}

function formatDueDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function isOverdue(dateValue) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return new Date(`${dateValue}T00:00:00`) < today;
}

function updateCounts() {
  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;

  totalCount.textContent = tasks.length;
  pendingCount.textContent = pending;
  completedCount.textContent = completed;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

renderTasks();
