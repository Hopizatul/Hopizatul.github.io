document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskInput = document.getElementById('task-input');
    const categorySelect = document.getElementById('category-select');
    const reminderInput = document.getElementById('reminder-input');
    const addBtn = document.getElementById('add-btn');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const totalTasksEl = document.getElementById('total-tasks');
    const completedTasksEl = document.getElementById('completed-tasks');
    const pendingTasksEl = document.getElementById('pending-tasks');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // State
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all';

    // Notification Permission
    if ('Notification' in window) {
        if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }

    // Initialize
    renderTasks();
    updateStats();
    checkRemindersLoop();

    // Event Listeners
    addBtn.addEventListener('click', addTask);

    // Allow Enter key to add task
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Set filter and render
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // Reminder Checker (Every 30 seconds)
    function checkRemindersLoop() {
        setInterval(() => {
            const now = new Date();
            tasks.forEach(task => {
                if (task.reminder && !task.completed && !task.reminderSent) {
                    const reminderTime = new Date(task.reminder);
                    // Check if time has passed (within last minute to avoid double checking)
                    if (now >= reminderTime) {
                        sendNotification(task);
                        task.reminderSent = true;
                        saveTasks();
                    }
                }
            });
        }, 30000);
    }

    function sendNotification(task) {
        if (Notification.permission === 'granted') {
            new Notification('Pengingat To-Do List', {
                body: `Waktunya untuk: ${task.text}`,
                icon: 'https://cdn-icons-png.flaticon.com/512/906/906334.png' // Generic icon
            });
        } else {
            // Fallback for no permission
            alert(`PENGINGAT: ${task.text}`);
        }
    }

    function addTask() {
        const text = taskInput.value.trim();
        const category = categorySelect.value;
        const reminder = reminderInput.value;

        if (text === '') {
            alert('Silakan isi nama tugas!');
            return;
        }

        const newTask = {
            id: Date.now(),
            text: text,
            category: category,
            reminder: reminder,
            completed: false,
            createdAt: new Date(),
            reminderSent: false
        };

        tasks.unshift(newTask); // Add to top
        saveTasks();
        renderTasks();
        updateStats();

        // Reset Inputs
        taskInput.value = '';
        reminderInput.value = '';
    }

    function deleteTask(id) {
        if (confirm('Yakin ingin menghapus tugas ini?')) {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
            updateStats();
        }
    }

    function toggleTask(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                return { ...task, completed: !task.completed };
            }
            return task;
        });
        saveTasks();
        renderTasks();
        updateStats();
    }

    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pending = total - completed;

        totalTasksEl.innerText = total;
        completedTasksEl.innerText = completed;
        pendingTasksEl.innerText = pending;
    }

    function renderTasks() {
        taskList.innerHTML = '';

        let filteredTasks = tasks;
        if (currentFilter === 'pending') {
            filteredTasks = tasks.filter(t => !t.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(t => t.completed);
        }

        if (filteredTasks.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
        }

        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item category-${task.category} ${task.completed ? 'completed' : ''}`;

            // Format Date
            let reminderDisplay = '';
            if (task.reminder) {
                const date = new Date(task.reminder);
                reminderDisplay = `<span class="reminder-tag"><i class="far fa-clock"></i> ${date.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>`;
            }

            const categoryLabels = {
                'task': 'Tugas',
                'shopping': 'Belanja',
                'event': 'Acara'
            };

            li.innerHTML = `
                <div class="task-content">
                    <span class="task-title">${task.text}</span>
                    <div class="task-meta">
                        <span class="category-tag"><i class="fas fa-tag"></i> ${categoryLabels[task.category]}</span>
                        ${reminderDisplay}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="check-btn ${task.completed ? 'completed' : ''}" onclick="window.triggerToggle(${task.id})">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="delete-btn" onclick="window.triggerDelete(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;

            taskList.appendChild(li);
        });
    }

    // Expose functions to window for onclick events in HTML
    window.triggerDelete = (id) => deleteTask(id);
    window.triggerToggle = (id) => toggleTask(id);
});
