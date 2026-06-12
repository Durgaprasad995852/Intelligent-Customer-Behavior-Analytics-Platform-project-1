let charts = {};
let loadedCustomers = [];

document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    setupTabs();
    loadDashboardData();
    setupEventListeners();
    setupUploader();
});

/* ── Tab Navigation ─────────────────────────────────────── */
function setupTabs() {
    const navLinks = document.querySelectorAll('.nav-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const pageTitle = document.getElementById('page-title');
    const pageSub = document.getElementById('page-subtitle');

    const meta = {
        dashboard: { title: 'Dashboard', sub: 'Real-time customer behavior insights & business metrics' },
        segmentation: { title: 'RFM Segmentation', sub: 'AI-driven customer clustering using Recency, Frequency & Monetary' },
        predictor: { title: 'AI Predictor', sub: 'Simulate churn risk and customer lifetime value for any profile' },
        campaigns: { title: 'Campaign Designer', sub: 'Tailor personalized outreach by behavioral clusters' },
        dataset: { title: 'Dataset Manager', sub: 'Upload custom data files and inspect ML model health' }
    };

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            const tab = link.dataset.tab;
            navLinks.forEach(l => l.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            link.classList.add('active');
            document.getElementById(`tab-${tab}`).classList.add('active');
            if (meta[tab]) { pageTitle.textContent = meta[tab].title; pageSub.textContent = meta[tab].sub; }
            if (tab === 'segmentation') loadSegmentationData();
            else if (tab === 'predictor') loadPredictorData();
            else if (tab === 'campaigns') loadCampaignsTab();
        });
    });
}

/* ── Event Listeners ────────────────────────────────────── */
function setupEventListeners() {
    document.getElementById('btn-reload-data').addEventListener('click', resetToDefault);
    document.getElementById('btn-restore-synthetic').addEventListener('click', resetToDefault);
    document.getElementById('btn-trigger-upload').addEventListener('click', () => {
        document.getElementById('btn-tab-dataset').click();
        const dz = document.getElementById('drop-zone');
        dz.scrollIntoView({ behavior: 'smooth' });
        dz.style.borderColor = 'var(--primary)';
        setTimeout(() => dz.style.borderColor = '', 1500);
    });
    document.getElementById('form-predictor').addEventListener('submit', e => { e.preventDefault(); runPrediction(); });
    document.getElementById('btn-load-random-simulator').addEventListener('click', loadRandomProfile);
    document.getElementById('select-campaign-segment').addEventListener('change', fetchCampaign);
    document.getElementById('select-campaign-churn').addEventListener('change', fetchCampaign);
    document.getElementById('btn-run-campaign').addEventListener('click', runCampaignSim);
}

/* ── Toast ──────────────────────────────────────────────── */
function toast(msg, type = 'info') {
    const el = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    const icon = document.getElementById('toast-icon');
    msgEl.textContent = msg;
    el.className = 'toast show';
    if (type === 'success') { el.classList.add('success'); icon.setAttribute('data-lucide', 'circle-check'); }
    else if (type === 'error') { el.classList.add('danger'); icon.setAttribute('data-lucide', 'circle-alert'); }
    else { icon.setAttribute('data-lucide', 'info'); }
    lucide.createIcons();
    setTimeout(() => el.classList.remove('show'), 4000);
}

/* ── Dashboard ──────────────────────────────────────────── */
async function loadDashboardData() {
    try {
        const r = await fetch('/api/load-data');
        const d = await r.json();
        if (d.success) { updateKPIs(d.stats); renderDashCharts(d.stats); updateDatasetMeta(d.stats); }
        else toast(d.message, 'error');
    } catch (e) { toast('Failed to load dashboard metrics.', 'error'); }
}

function updateKPIs(s) {
    document.getElementById('kpi-customers').textContent = s.totalCustomers.toLocaleString();
    document.getElementById('kpi-revenue').textContent = '$' + s.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    document.getElementById('kpi-aov').textContent = '$' + s.avgOrderValue.toFixed(2);
    document.getElementById('kpi-churn').textContent = s.churnRate.toFixed(1) + '%';
}

function updateDatasetMeta(s) {
    document.getElementById('dataset-name').textContent = s.datasetName || 'Default Synthetic';
    document.getElementById('dataset-rows').textContent = s.totalCustomers.toLocaleString();
    const isCust = s.datasetName && s.datasetName !== 'Default Synthetic Customer Base';
    document.getElementById('stat-mean-age').textContent = isCust ? '48' : '39';
    document.getElementById('stat-mean-frequency').textContent = isCust ? '15.2' : '8.6';
    document.getElementById('stat-mean-spend').textContent = '$' + s.avgOrderValue.toFixed(0);
}

function renderDashCharts(s) {
    const D = id => { if (charts[id]) charts[id].destroy(); };
    Chart.defaults.font.family = 'Inter';
    Chart.defaults.color = '#71717a';

    // Revenue line chart
    D('rev');
    const cRev = document.getElementById('chart-revenue-history').getContext('2d');
    const grad = cRev.createLinearGradient(0, 0, 0, 220);
    grad.addColorStop(0, 'rgba(99,102,241,.14)');
    grad.addColorStop(1, 'rgba(99,102,241,.00)');
    charts['rev'] = new Chart(cRev, {
        type: 'line',
        data: { labels: s.monthlySales.labels, datasets: [{ label: 'Revenue', data: s.monthlySales.data, borderColor: '#6366f1', backgroundColor: grad, fill: true, tension: .4, borderWidth: 2, pointBackgroundColor: '#6366f1', pointBorderColor: '#07070a', pointRadius: 4, pointHoverRadius: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: tooltipCfg() }, scales: { x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 } } }, y: { grid: { color: '#1e1e26' }, ticks: { color: '#71717a', font: { size: 10 }, callback: v => '$' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) } } } }
    });

    // Regional doughnut
    D('reg');
    charts['reg'] = new Chart(document.getElementById('chart-regional-dist'), {
        type: 'doughnut',
        data: { labels: Object.keys(s.distributions.location), datasets: [{ data: Object.values(s.distributions.location), backgroundColor: ['#6366f1', '#a855f7', '#10b981', '#ef4444', '#f59e0b'], borderWidth: 3, borderColor: '#141418' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#a1a1aa', font: { size: 10 }, padding: 12, boxWidth: 6, boxHeight: 6, usePointStyle: true } } }, cutout: '74%' }
    });

    // Age bar
    D('age');
    charts['age'] = new Chart(document.getElementById('chart-age-dist'), {
        type: 'bar',
        data: { labels: Object.keys(s.distributions.age), datasets: [{ data: Object.values(s.distributions.age), backgroundColor: 'rgba(99,102,241,.65)', hoverBackgroundColor: '#6366f1', borderRadius: 5 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 } } }, y: { grid: { color: '#1e1e26' }, ticks: { color: '#71717a', font: { size: 10 } } } } }
    });

    // Gender doughnut
    D('gen');
    charts['gen'] = new Chart(document.getElementById('chart-gender-dist'), {
        type: 'doughnut',
        data: { labels: Object.keys(s.distributions.gender), datasets: [{ data: Object.values(s.distributions.gender), backgroundColor: ['#6366f1', '#ec4899', '#14b8a6'], borderWidth: 3, borderColor: '#141418' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#a1a1aa', font: { size: 10 }, padding: 12, boxWidth: 6, boxHeight: 6, usePointStyle: true } } }, cutout: '74%' }
    });
}

function tooltipCfg() {
    return { backgroundColor: '#141418', titleColor: '#fafafa', bodyColor: '#a1a1aa', borderColor: '#1e1e26', borderWidth: 1, padding: 10, displayColors: false, cornerRadius: 6 };
}

/* ── Segmentation ───────────────────────────────────────── */
async function loadSegmentationData() {
    try {
        const r = await fetch('/api/segmentation');
        const d = await r.json();
        if (d.success) {
            loadedCustomers = d.customers;
            renderSegCards(d.summary);
            renderSegCharts(d);
            renderTable(d.customers);
        } else toast(d.message, 'error');
    } catch (e) { toast('Failed to load segmentation data.', 'error'); }
}

function renderSegCards(summary) {
    const map = { 'Champions': ['champions', 'champions'], 'Loyal Customers': ['loyal', 'loyal'], 'New / Promising': ['promising', 'promising'], 'At Risk': ['risk', 'at-risk'] };
    const c = document.getElementById('segment-summary-container');
    c.innerHTML = '';
    Object.entries(summary).forEach(([name, st]) => {
        const [dot, cls] = map[name] || ['', ''];
        const div = document.createElement('div');
        div.className = `seg-card`;
        div.innerHTML = `<div class="seg-card-name"><span class="seg-dot ${dot}"></span>${name}</div>
        <div class="seg-row"><span class="l">Cohort Size</span><span class="v">${st.size.toLocaleString()}</span></div>
        <div class="seg-row"><span class="l">Avg Recency</span><span class="v">${st.Recency} days</span></div>
        <div class="seg-row"><span class="l">Avg Frequency</span><span class="v">${st.Frequency} orders</span></div>
        <div class="seg-row"><span class="l">Avg Monetary</span><span class="v">$${st.Monetary.toFixed(2)}</span></div>`;
        c.appendChild(div);
    });
}

function renderSegCharts(d) {
    const D = id => { if (charts[id]) charts[id].destroy(); };
    const colors = { 'Champions': '#10b981', 'Loyal Customers': '#3b82f6', 'New / Promising': '#f59e0b', 'At Risk': '#ef4444' };

    // Doughnut
    D('segDist');
    charts['segDist'] = new Chart(document.getElementById('chart-segment-distribution'), {
        type: 'doughnut',
        data: { labels: Object.keys(d.summary), datasets: [{ data: Object.values(d.summary).map(s => s.size), backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'], borderWidth: 3, borderColor: '#141418' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#a1a1aa', font: { size: 10 }, padding: 12, boxWidth: 6, boxHeight: 6, usePointStyle: true } } }, cutout: '74%' }
    });

    // Bubble scatter
    const ds = {};
    d.scatter.forEach(p => {
        if (!ds[p.segment]) ds[p.segment] = [];
        ds[p.segment].push({ x: p.x, y: p.y, r: Math.min(16, Math.max(3, p.z / 150)) });
    });
    D('rfm');
    charts['rfm'] = new Chart(document.getElementById('chart-rfm-scatter'), {
        type: 'bubble',
        data: { datasets: Object.keys(ds).map(n => ({ label: n, data: ds[n], backgroundColor: colors[n] || '#71717a', borderWidth: 0 })) },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#a1a1aa', font: { size: 10 }, boxWidth: 8, boxHeight: 8, usePointStyle: true } }, tooltip: { ...tooltipCfg(), callbacks: { label: ctx => `Recency: ${ctx.raw.x}d, Freq: ${ctx.raw.y}, Spend ~$${(ctx.raw.r * 150).toFixed(0)}` } } },
            scales: {
                x: { title: { display: true, text: 'Recency (Days)', color: '#71717a', font: { size: 10 } }, grid: { color: '#1e1e26' }, ticks: { color: '#71717a', font: { size: 9 } } },
                y: { title: { display: true, text: 'Frequency (Purchases)', color: '#71717a', font: { size: 10 } }, grid: { color: '#1e1e26' }, ticks: { color: '#71717a', font: { size: 9 } } }
            }
        }
    });
}

function renderTable(customers) {
    const tbody = document.getElementById('table-customers-body');
    tbody.innerHTML = '';
    const seg = document.getElementById('select-filter-segment').value;
    const q = document.getElementById('input-search-customers').value.toLowerCase().trim();
    let filtered = customers;
    if (seg !== 'All') filtered = filtered.filter(c => c.Segment === seg);
    if (q) filtered = filtered.filter(c => c.CustomerID.toLowerCase().includes(q));
    document.getElementById('table-stats-count').textContent = `Showing ${filtered.length} of ${customers.length} entries`;
    const tagMap = { 'Champions': 'champions', 'Loyal Customers': 'loyal', 'New / Promising': 'promising', 'At Risk': 'at-risk' };
    if (!filtered.length) { tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:32px;color:#71717a">No matching records found.</td></tr>`; return; }
    filtered.slice(0, 100).forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${c.CustomerID}</strong></td><td>${c.Age}</td><td>${c.Gender}</td><td>${c.Location}</td><td>${c.Recency}</td><td>${c.Frequency}</td><td>$${c.Monetary.toFixed(2)}</td><td>${c.SupportTickets}</td><td><span class="tag ${tagMap[c.Segment] || ''}">${c.Segment}</span></td><td><span class="${c.Churn === 1 ? 'churn-yes' : 'churn-no'}">${c.Churn === 1 ? 'Yes' : 'No'}</span></td>`;
        tbody.appendChild(tr);
    });
    if (!tbody.dataset.wired) {
        document.getElementById('select-filter-segment').onchange = () => renderTable(loadedCustomers);
        document.getElementById('input-search-customers').oninput = () => renderTable(loadedCustomers);
        tbody.dataset.wired = 'true';
    }
}

/* ── AI Predictor ───────────────────────────────────────── */
async function loadPredictorData() {
    try {
        const r = await fetch('/api/model-stats');
        const d = await r.json();
        if (d.success) {
            document.getElementById('model-accuracy-indicator').textContent = `Accuracy: ${Math.round(d.stats.churn_accuracy * 100)}%`;
            document.getElementById('accuracy-stat').textContent = `Accuracy: ${(d.stats.churn_accuracy * 100).toFixed(1)}%`;
            document.getElementById('r2-stat').textContent = `R² Score: ${d.stats.clv_r2.toFixed(3)}`;
            renderFeatureChart(d.stats.feature_importances);
        }
    } catch (e) { console.error(e); }
}

function renderFeatureChart(imp) {
    if (charts['feat']) charts['feat'].destroy();
    const sorted = Object.entries(imp).sort((a, b) => b[1] - a[1]);
    charts['feat'] = new Chart(document.getElementById('chart-feature-importance'), {
        type: 'bar',
        data: { labels: sorted.map(s => s[0]), datasets: [{ data: sorted.map(s => s[1]), backgroundColor: 'rgba(99,102,241,.65)', hoverBackgroundColor: '#6366f1', borderRadius: 4 }] },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: 'Importance Weight', color: '#71717a', font: { size: 10 } }, grid: { color: '#1e1e26' }, ticks: { color: '#71717a', font: { size: 9 } } }, y: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 9 } } } } }
    });
}

function loadRandomProfile() {
    if (!loadedCustomers.length) {
        fetch('/api/segmentation').then(r => r.json()).then(d => { if (d.success) { loadedCustomers = d.customers; fillRandom(); } });
    } else fillRandom();
}

function fillRandom() {
    if (!loadedCustomers.length) return;
    const c = loadedCustomers[Math.floor(Math.random() * loadedCustomers.length)];
    document.getElementById('sim-age').value = c.Age;
    document.getElementById('sim-recency').value = c.Recency;
    document.getElementById('sim-frequency').value = c.Frequency;
    document.getElementById('sim-monetary').value = c.Monetary;
    document.getElementById('sim-browsetime').value = Math.round(c.Frequency * 20 + Math.random() * 80 + 30);
    document.getElementById('sim-tickets').value = c.SupportTickets;
    toast(`Loaded profile: ${c.CustomerID}`, 'success');
}

async function runPrediction() {
    const payload = { Age: document.getElementById('sim-age').value, Recency: document.getElementById('sim-recency').value, Frequency: document.getElementById('sim-frequency').value, Monetary: document.getElementById('sim-monetary').value, BrowseTime: document.getElementById('sim-browsetime').value, SupportTickets: document.getElementById('sim-tickets').value };
    try {
        const r = await fetch('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const d = await r.json();
        if (d.success) { showPrediction(d.predictions, d.recommendations); toast('Prediction computed.', 'success'); }
        else toast(d.message, 'error');
    } catch (e) { toast('Prediction failed.', 'error'); }
}

function showPrediction(pred, rec) {
    const pct = Math.round(pred.churn_risk * 100);
    const fill = document.getElementById('prediction-churn-gauge');
    const badge = document.getElementById('prediction-churn-badge');
    document.getElementById('prediction-churn-value').textContent = pct + '%';
    fill.style.width = pct + '%';
    if (pct < 30) { fill.style.background = 'var(--green)'; badge.className = 'badge-pill green'; badge.textContent = 'Stable'; }
    else if (pct < 70) { fill.style.background = 'var(--amber)'; badge.className = 'badge-pill amber'; badge.textContent = 'At Risk'; }
    else { fill.style.background = 'var(--rose)'; badge.className = 'badge-pill red'; badge.textContent = 'Critical'; }
    document.getElementById('prediction-clv').textContent = '$' + pred.clv.toLocaleString(undefined, { minimumFractionDigits: 2 });
    document.getElementById('prediction-segment').textContent = pred.simulated_segment;
    document.getElementById('predicted-action-card').innerHTML = `
        <div class="action-row"><span class="l">Retention Strategy</span><span class="v" style="color:var(--primary-l)">${rec.churn_status}</span></div>
        <div class="action-row"><span class="l">Channel</span><span class="v">${rec.channel}</span></div>
        <div class="action-row"><span class="l">Offer</span><span class="v" style="color:var(--green)">${rec.offer}</span></div>`;
}

/* ── Campaigns ──────────────────────────────────────────── */
function loadCampaignsTab() { fetchCampaign(); }

async function fetchCampaign() {
    const seg = document.getElementById('select-campaign-segment').value;
    const cr = parseFloat(document.getElementById('select-campaign-churn').value);
    try {
        const r = await fetch('/api/personalize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ segment: seg, churn_risk: cr }) });
        const d = await r.json();
        if (d.success) renderCampaign(d.recommendations, seg);
    } catch (e) { console.error(e); }
}

function renderCampaign(rec, seg) {
    const colorMap = { critical: 'var(--rose)', warning: 'var(--amber)', healthy: 'var(--green)' };
    const c = colorMap[rec.color_theme] || 'var(--text)';
    document.getElementById('campaign-recs-content').innerHTML = `
        <div class="rec-block"><p class="rl">Churn Category</p><p class="rv" style="color:${c}">${rec.churn_status}</p></div>
        <div class="rec-block"><p class="rl">Loyalty Offer</p><p class="rv" style="color:var(--green)">${rec.offer}</p></div>
        <div class="rec-block"><p class="rl">Delivery Channel</p><p class="rv">${rec.channel}</p></div>`;
    document.getElementById('email-preview-to').textContent = seg.toLowerCase().replace(/\s+/g, '_') + '@customer-list.com';
    document.getElementById('email-preview-subject').textContent = rec.subject_line;
    document.getElementById('email-preview-body').textContent = rec.email_copy;
}

function runCampaignSim() {
    const w = document.getElementById('campaign-results-wrapper');
    const seg = document.getElementById('select-campaign-segment').value;
    w.innerHTML = `<div style="text-align:center;color:#71717a"><i data-lucide="refresh-cw" style="width:32px;height:32px;margin-bottom:12px" class="spin"></i><p>Dispatching campaigns and collecting feedback loop data...</p></div>`;
    lucide.createIcons();
    setTimeout(() => {
        const rates = { Champions: [72.4, 45.1, 18.2, '$4,820'], 'Loyal Customers': [54.8, 28.3, 9.4, '$3,150'], 'New / Promising': [41.2, 12.8, 4.1, '$1,120'], 'At Risk': [29.5, 8.4, 3.6, '$780'] };
        const [or, cr, cv, rev] = rates[seg] || rates['At Risk'];
        w.innerHTML = `
        <div class="campaign-metrics" style="width:100%">
            <div class="c-stat"><span class="n">${or}%</span><span class="l">Email Open Rate</span></div>
            <div class="c-stat"><span class="n">${cr}%</span><span class="l">Click-Through Rate</span></div>
            <div class="c-stat"><span class="n">${cv}%</span><span class="l">Conversion Yield</span></div>
            <div class="c-stat"><span class="n" style="color:var(--green)">${rev}</span><span class="l">Simulated Revenue</span></div>
        </div>
        <div class="logs-box" style="width:100%">
            <h4>Campaign Broadcast Logs</h4>
            <div class="logs-list">
                <div class="log-entry s">[SUCCESS] Broadcast queue created for ${seg} cohort.</div>
                <div class="log-entry o">[ENGAGED] customer_1939 opened mail. Subject matched.</div>
                <div class="log-entry s">[CONVERTED] customer_1939 redeemed promo code!</div>
                <div class="log-entry o">[ENGAGED] customer_1423 opened mail. Promo read.</div>
                <div class="log-entry b">[BOUNCE] customer_0921@example.com mailbox full.</div>
                <div class="log-entry s">[CONVERTED] customer_1229 applied checkout offer. Recorded.</div>
            </div>
        </div>`;
        toast('Campaign simulation complete!', 'success');
    }, 1800);
}

/* ── Uploader ───────────────────────────────────────────── */
function setupUploader() {
    const dz = document.getElementById('drop-zone');
    const fi = document.getElementById('file-uploader');
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files[0]); });
    fi.addEventListener('change', () => { if (fi.files.length) handleUpload(fi.files[0]); });
}

async function handleUpload(file) {
    if (!file.name.endsWith('.csv')) { toast('Please upload a valid .csv file.', 'error'); return; }
    toast('Uploading and training models on dataset...', 'info');
    const fd = new FormData();
    fd.append('file', file);
    try {
        const r = await fetch('/api/load-data', { method: 'POST', body: fd });
        const d = await r.json();
        if (d.success) {
            toast('Dataset processed & models retrained!', 'success');
            document.getElementById('dataset-name').textContent = file.name;
            updateKPIs(d.stats); renderDashCharts(d.stats); updateDatasetMeta(d.stats);
            loadedCustomers = []; loadSegmentationData(); loadPredictorData();
        } else toast(d.message, 'error');
    } catch (e) { toast('Server error processing CSV.', 'error'); }
}

async function resetToDefault() {
    toast('Restoring default synthetic customer base...', 'info');
    try {
        const r = await fetch('/api/load-data');
        const d = await r.json();
        if (d.success) {
            document.getElementById('dataset-name').textContent = 'Default Synthetic Customer Base';
            updateKPIs(d.stats); renderDashCharts(d.stats); updateDatasetMeta(d.stats);
            loadedCustomers = [];
            document.getElementById('select-filter-segment').value = 'All';
            document.getElementById('input-search-customers').value = '';
            const active = document.querySelector('.nav-link.active').dataset.tab;
            if (active === 'segmentation') loadSegmentationData();
            else if (active === 'predictor') loadPredictorData();
            toast('Default dataset restored.', 'success');
        }
    } catch (e) { toast('Failed to restore dataset.', 'error'); }
}
