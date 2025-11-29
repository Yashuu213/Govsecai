// API Config
const API_BASE = 'http://localhost:8000/api';

// UI Refs
const panels = {
    home: document.getElementById('panel-home'),
    road: document.getElementById('panel-road'),
    health: document.getElementById('panel-health'),
    fraud: document.getElementById('panel-fraud')
};
const navBtns = {
    home: document.getElementById('nav-home'),
    road: document.getElementById('nav-road'),
    health: document.getElementById('nav-health'),
    fraud: document.getElementById('nav-fraud')
};

// Charts
let charts = {};

// Navigation
function showModule(name) {
    // Hide all
    Object.values(panels).forEach(p => p.classList.add('hidden'));
    Object.values(navBtns).forEach(b => b.classList.remove('active'));

    // Show selected
    if (panels[name]) panels[name].classList.remove('hidden');
    if (navBtns[name]) navBtns[name].classList.add('active');

    // Load data
    if (name === 'home') loadHomeData();
    if (name === 'road') loadRoadData();
    if (name === 'health') loadHealthData();
    if (name === 'fraud') loadFraudData();
}

// API Status
async function checkApi() {
    try {
        const r = await fetch(`${API_BASE}/ping`);
        const j = await r.json();
        const el = document.getElementById('api-status');
        if (j.status === 'ok') {
            el.textContent = 'Online';
            el.style.background = 'rgba(14, 215, 178, 0.2)';
            el.style.color = '#0ed7b2';
        }
    } catch (e) {
        const el = document.getElementById('api-status');
        el.textContent = 'Offline';
        el.style.background = 'rgba(239, 68, 68, 0.2)';
        el.style.color = '#ef4444';
    }
}

// --- HOME ---
async function loadHomeData() {
    try {
        const r = await fetch(`${API_BASE}/stats`);
        const data = await r.json();

        // 1. Counts
        document.getElementById('stat-road').textContent = data.counts.road || 0;
        document.getElementById('stat-health').textContent = data.counts.health || 0;
        document.getElementById('stat-fraud').textContent = data.counts.fraud || 0;
        document.getElementById('stat-total').textContent = data.counts.total || 0;

        // 2. Trend Chart
        const ctx = document.getElementById('homeChart').getContext('2d');
        if (charts.home) charts.home.destroy();

        charts.home = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.trends.labels,
                datasets: [
                    {
                        label: 'Road',
                        data: data.trends.road,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Health',
                        data: data.trends.health,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Fraud',
                        data: data.trends.fraud,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Total',
                        data: data.trends.total,
                        borderColor: '#0ed7b2',
                        backgroundColor: 'rgba(14, 215, 178, 0.05)',
                        borderDash: [5, 5],
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: { color: '#94a3b8' }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8' }
                    },
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8' }
                    }
                }
            }
        });

        // 3. Live Alerts
        const list = document.getElementById('home-alerts');
        list.innerHTML = '';
        data.alerts.forEach(a => {
            const div = document.createElement('div');
            div.className = 'alert-item';
            div.innerHTML = `
                <div class="meta">
                    <span class="tag ${a.source}">${a.source}</span>
                    <span>${a.date}</span>
                </div>
                <div class="desc">${a.description}</div>
                <div class="muted" style="font-size:0.75rem; margin-top:4px">${a.city}</div>
            `;
            list.appendChild(div);
        });

    } catch (e) {
        console.error(e);
    }
}

// --- ROAD ---
async function loadRoadData() {
    const list = document.getElementById('road-cities');
    list.innerHTML = 'Loading...';
    try {
        const r = await fetch(`${API_BASE}/road/summary`);
        const data = await r.json();
        const cities = data.complaints_by_city || {};

        // Render List
        list.innerHTML = '';
        const sorted = Object.entries(cities).sort((a, b) => b[1] - a[1]);
        sorted.forEach(([city, count]) => {
            const div = document.createElement('div');
            div.className = 'list-item';
            div.innerHTML = `<span>${city}</span> <span class="muted">${count}</span>`;
            div.onclick = () => loadRoadAreas(city);
            list.appendChild(div);
        });

        // Render Chart
        renderChart('roadChart', 'Road Complaints', sorted.slice(0, 10), 'bar', '#3b82f6');

    } catch (e) {
        list.innerHTML = 'Error loading data';
    }
}

async function loadRoadAreas(city) {
    const list = document.getElementById('road-areas');
    list.innerHTML = 'Loading areas...';

    try {
        const r = await fetch(`${API_BASE}/road/areas/${encodeURIComponent(city)}`);
        const data = await r.json();
        const areas = data.area_counts || {};

        list.innerHTML = '';
        if (Object.keys(areas).length === 0) {
            list.innerHTML = '<div class="muted" style="padding:10px">No areas found</div>';
            return;
        }

        Object.entries(areas)
            .sort((a, b) => b[1] - a[1])
            .forEach(([area, count]) => {
                const div = document.createElement('div');
                div.className = 'list-item';
                div.innerHTML = `<span>${area}</span> <span class="muted">${count}</span>`;
                div.onclick = () => showAreaStatusPopup('road', city, area, count);
                list.appendChild(div);
            });
    } catch (e) {
        list.innerHTML = 'Error loading areas';
    }
}

// --- HEALTH ---
async function loadHealthData() {
    const list = document.getElementById('health-cities');
    list.innerHTML = 'Loading...';
    try {
        const r = await fetch(`${API_BASE}/health/summary`);
        const data = await r.json();
        const cities = data.complaints_by_city || {};

        list.innerHTML = '';
        const sorted = Object.entries(cities).sort((a, b) => b[1] - a[1]);
        sorted.forEach(([city, count]) => {
            const div = document.createElement('div');
            div.className = 'list-item';
            div.innerHTML = `<span>${city}</span> <span class="muted">${count}</span>`;
            div.onclick = () => loadHealthAreas(city);
            list.appendChild(div);
        });

        renderChart('healthChart', 'Health Complaints', sorted.slice(0, 10), 'bar', '#10b981');

    } catch (e) { list.innerHTML = 'Error'; }
}

async function loadHealthAreas(city) {
    const list = document.getElementById('health-areas');
    list.innerHTML = 'Loading...';

    try {
        const r = await fetch(`${API_BASE}/health/areas/${encodeURIComponent(city)}`);
        const data = await r.json();
        const areas = data.area_counts || {};

        list.innerHTML = '';
        if (Object.keys(areas).length === 0) {
            list.innerHTML = '<div class="muted" style="padding:10px">No areas found</div>';
            return;
        }

        Object.entries(areas).sort((a, b) => b[1] - a[1]).forEach(([area, count]) => {
            const div = document.createElement('div');
            div.className = 'list-item';
            div.innerHTML = `<span>${area}</span> <span class="muted">${count}</span>`;
            div.onclick = () => showAreaStatusPopup('health', city, area, count);
            list.appendChild(div);
        });
    } catch (e) { list.innerHTML = 'Error'; }
}

// --- FRAUD ---
async function loadFraudData() {
    const list = document.getElementById('fraud-cities');
    list.innerHTML = 'Loading...';
    try {
        const r = await fetch(`${API_BASE}/fraud/summary`);
        const data = await r.json();
        const cities = data.fraud_by_city || {};

        list.innerHTML = '';
        const sorted = Object.entries(cities).sort((a, b) => b[1] - a[1]);
        sorted.forEach(([city, count]) => {
            const div = document.createElement('div');
            div.className = 'list-item';
            div.innerHTML = `<span>${city}</span> <span class="muted">${count}</span>`;
            div.onclick = () => loadFraudAreas(city);
            list.appendChild(div);
        });

        renderChart('fraudChart', 'Banking Fraud', sorted.slice(0, 10), 'bar', '#ef4444');

    } catch (e) { list.innerHTML = 'Error'; }
}

async function loadFraudAreas(city) {
    const list = document.getElementById('fraud-areas');
    list.innerHTML = 'Loading...';

    try {
        const r = await fetch(`${API_BASE}/fraud/areas/${encodeURIComponent(city)}`);
        const data = await r.json();
        const areas = data.area_counts || {};

        list.innerHTML = '';
        if (Object.keys(areas).length === 0) {
            list.innerHTML = '<div class="muted" style="padding:10px">No areas found</div>';
            return;
        }

        Object.entries(areas).sort((a, b) => b[1] - a[1]).forEach(([area, count]) => {
            const div = document.createElement('div');
            div.className = 'list-item';
            div.innerHTML = `<span>${area}</span> <span class="muted">${count}</span>`;
            div.onclick = () => showAreaStatusPopup('fraud', city, area, count);
            list.appendChild(div);
        });
    } catch (e) { list.innerHTML = 'Error'; }
}

// Helper: Render Chart
function renderChart(canvasId, label, dataEntries, type = 'bar', color = '#0ed7b2') {
    const ctx = document.getElementById(canvasId).getContext('2d');
    if (charts[canvasId]) charts[canvasId].destroy();

    const labels = dataEntries.map(e => e[0]);
    const data = dataEntries.map(e => e[1]);

    charts[canvasId] = new Chart(ctx, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: label,
                data: data,
                backgroundColor: color,
                borderColor: color,
                borderWidth: 0,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: { color: '#94a3b8' }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    console.log('Dashboard App Initializing...');

    if (!panels.home) console.error('Panel Home not found!');

    checkApi();
    setInterval(checkApi, 5000);
    // Load home by default
    showModule('home');
});
