// ===== Storage Keys =====
const STORAGE_KEY = 'finora_transactions';
const ACC_STORAGE_KEY = 'finora_accounts';
const ACTIVE_ACC_KEY = 'finora_active_account';

function loadAccounts() {
    try {
        const raw = localStorage.getItem(ACC_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (e) {}
    return [{ id: 'acc_1', name: 'Buku Kas Utama', balance: 500000 }];
}

function persistAccounts() {
    try {
        localStorage.setItem(ACC_STORAGE_KEY, JSON.stringify(accounts));
        return true;
    } catch (e) { return false; }
}

let accounts = loadAccounts();

function getActiveAccountId() {
    let activeId = localStorage.getItem(ACTIVE_ACC_KEY);
    if (!activeId || !accounts.some(acc => acc.id === activeId)) {
        activeId = accounts[0].id;
        localStorage.setItem(ACTIVE_ACC_KEY, activeId);
    }
    return activeId;
}

function setActiveAccountId(id) {
    localStorage.setItem(ACTIVE_ACC_KEY, id);
    updateDashboard();
    renderRecent();
    renderRiwayatTable();
    initCharts();
    toggleAccountMenu();
}

function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {}
    return [];
}

function persist() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
        return true;
    } catch (e) { return false; }
}

let transactions = loadData();

function formatRp(angka) {
    return "Rp " + Number(angka).toLocaleString("id-ID");
}

function esc(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

document.addEventListener("DOMContentLoaded", () => {
    const checked = document.querySelector('input[name="jenis"]:checked');
    if (checked) toggleTypeStyle(checked);

    const tgl = document.getElementById('form-tanggal');
    if (tgl && !tgl.value) tgl.value = new Date().toISOString().slice(0, 10);

    try { updateDashboard(); } catch (e) {}
    try { renderRiwayatTable(); } catch (e) {}
    try { renderRecent(); } catch (e) {}
    try { initCharts(); } catch (e) {}
    try { loadEditData(); } catch (e) {}
});

function toggleAccountMenu() {
    const dropdown = document.getElementById('account-dropdown');
    if (dropdown) {
        dropdown.classList.toggle('hidden');
        if (!dropdown.classList.contains('hidden')) {
            renderAccountDropdownList();
            hideAccountForm();
        }
    }
}

function renderAccountDropdownList() {
    const container = document.getElementById('dropdown-account-list');
    const activeId = getActiveAccountId();
    const activeAcc = accounts.find(a => a.id === activeId);

    const labelEl = document.getElementById('active-account-label');
    const badgeEl = document.getElementById('current-active-badge');
    if (labelEl && activeAcc) labelEl.innerText = activeAcc.name;
    if (badgeEl && activeAcc) badgeEl.innerText = activeAcc.name;

    if (!container) return;

    container.innerHTML = accounts.map((acc, index) => {
        const isSelected = acc.id === activeId;
        const bgStyle = isSelected ? 'background: #f4e7d8; border: 1px solid #65432e;' : 'background: #fafafa; border: 1px solid #eee;';
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-radius: 8px; margin-bottom: 6px; ${bgStyle}">
                <div onclick="setActiveAccountId('${acc.id}')" style="cursor: pointer; flex: 1;">
                    <p style="font-size: 12px; font-weight: bold; color: #333; margin: 0;">${esc(acc.name)} ${isSelected ? '✓' : ''}</p>
                    <p style="font-size: 11px; color: #666; margin: 2px 0 0 0;">Saldo Awal: ${formatRp(acc.balance)}</p>
                </div>
                <div style="display: flex; gap: 6px;">
                    <button onclick="editAccount(${index})" title="Edit Akun" style="background: none; border: none; cursor: pointer; color: #65432e; font-size: 12px;"><i class="fa-solid fa-pen"></i></button>
                    <button onclick="deleteAccount(${index})" title="Hapus Akun" style="background: none; border: none; cursor: pointer; color: #d85c4f; font-size: 12px;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddAccountForm() {
    document.getElementById('form-container-box').classList.remove('hidden');
    document.getElementById('btn-show-form').style.display = 'none';
    document.getElementById('account-form-title').innerText = "+ Tambah Akun Baru";
    document.getElementById('edit-account-index').value = "";
    document.getElementById('input-acc-name').value = "";
    document.getElementById('input-acc-balance').value = "";
}

function hideAccountForm() {
    document.getElementById('form-container-box').classList.add('hidden');
    document.getElementById('btn-show-form').style.display = 'block';
}

function editAccount(index) {
    const acc = accounts[index];
    document.getElementById('form-container-box').classList.remove('hidden');
    document.getElementById('btn-show-form').style.display = 'none';
    document.getElementById('account-form-title').innerText = "Edit: " + acc.name;
    document.getElementById('edit-account-index').value = index;
    document.getElementById('input-acc-name').value = acc.name;
    document.getElementById('input-acc-balance').value = acc.balance;
}

function saveAccount() {
    const index = document.getElementById('edit-account-index').value;
    const name = document.getElementById('input-acc-name').value.trim();
    const balance = parseFloat(document.getElementById('input-acc-balance').value);

    if (!name || isNaN(balance)) {
        alert("Nama akun dan saldo wajib diisi dengan benar.");
        return;
    }

    if (index === "") {
        const newAcc = { id: 'acc_' + Date.now(), name, balance };
        accounts.push(newAcc);
        setActiveAccountId(newAcc.id);
    } else {
        accounts[index].name = name;
        accounts[index].balance = balance;
    }

    persistAccounts();
    renderAccountDropdownList();
    hideAccountForm();
    updateDashboard();
    alert("Akun berhasil disimpan!");
}

function deleteAccount(index) {
    if (accounts.length <= 1) {
        alert("Minimal harus ada 1 akun/buku kas.");
        return;
    }
    if (confirm("Yakin ingin menghapus akun ini? Transaksi di dalamnya juga akan terhapus.")) {
        const removedAccId = accounts[index].id;
        accounts.splice(index, 1);
        transactions = transactions.filter(t => t.accountId !== removedAccId);
        persist();
        persistAccounts();
        setActiveAccountId(accounts[0].id);
    }
}

// ===== Simpan Transaksi =====
function saveTransaction(e) {
    e.preventDefault();
    try {
        const editId = document.getElementById('edit-id')?.value;
        const id = editId || Date.now().toString();
        const accountId = getActiveAccountId();
        const jenis = document.querySelector('input[name="jenis"]:checked').value;
        const tanggal = document.getElementById('form-tanggal').value;
        const nominal = parseFloat(document.getElementById('form-nominal').value);
        const keterangan = document.getElementById('form-keterangan').value.trim();

        if (!tanggal || isNaN(nominal) || nominal <= 0) {
            alert("Tanggal dan nominal wajib diisi dengan benar.");
            return;
        }

        const txData = { id, accountId, jenis, tanggal, nominal, keterangan };
        const idx = transactions.findIndex(t => String(t.id) === String(id));
        if (idx > -1) transactions[idx] = txData;
        else transactions.push(txData);

        if (!persist()) {
            alert("Gagal menyimpan data.");
            return;
        }

        alert("Transaksi berhasil disimpan!");
        window.location.href = "riwayat.html";
    } catch (err) {
        console.error(err);
        alert("Terjadi kesalahan: " + err.message);
    }
}

// ===== Render Riwayat Transaksi =====
function renderRiwayatTable() {
    const tbody = document.getElementById('riwayat-table-body');
    if (!tbody) return;

    const activeId = getActiveAccountId();
    const search = (document.getElementById('search-input')?.value || '').toLowerCase();
    const jenisFilter = document.getElementById('filter-jenis')?.value || 'ALL';
    const dari = document.getElementById('filter-dari')?.value || '';
    const sampai = document.getElementById('filter-sampai')?.value || '';

    const filtered = transactions.filter(t => {
        const tAccId = t.accountId || accounts[0].id;
        if (tAccId !== activeId) return false;

        const matchSearch = (t.keterangan || '').toLowerCase().includes(search);
        const matchJenis = jenisFilter === 'ALL' || t.jenis === jenisFilter;
        const matchDari = !dari || t.tanggal >= dari;
        const matchSampai = !sampai || t.tanggal <= sampai;
        return matchSearch && matchJenis && matchDari && matchSampai;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#888; padding: 20px;">Belum ada data transaksi di akun ini.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map((t, i) => {
        const badgeClass = t.jenis === 'Masuk' ? 'badge income' : 'badge expense';
        const amountClass = t.jenis === 'Masuk' ? 'amount-income' : 'amount-expense';
        return `
            <tr>
                <td>${i + 1}</td>
                <td>${esc(t.tanggal)}</td>
                <td style="font-weight: 600;">${esc(t.keterangan) || '-'}</td>
                <td><span class="${badgeClass}">${esc(t.jenis)}</span></td>
                <td class="${amountClass}">${formatRp(t.nominal)}</td>
                <td>
                    <div class="action-group" style="display:flex; gap:6px;">
                        <button onclick="toEditPage('${esc(t.id)}')" class="icon-btn edit-btn" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button onclick="deleteTx('${esc(t.id)}')" class="icon-btn delete-btn" title="Hapus"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

function renderRecent() {
    const tbody = document.getElementById('dash-recent-list');
    if (!tbody) return;

    const activeId = getActiveAccountId();
    const accountTransactions = transactions.filter(t => (t.accountId || accounts[0].id) === activeId);

    const recent = [...accountTransactions]
        .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || String(b.id).localeCompare(String(a.id)))
        .slice(0, 5);

    if (recent.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#888; padding: 15px;">Belum ada data transaksi.</td></tr>`;
        return;
    }

    tbody.innerHTML = recent.map(t => {
        const badgeClass = t.jenis === 'Masuk' ? 'badge income' : 'badge expense';
        const amountClass = t.jenis === 'Masuk' ? 'amount-income' : 'amount-expense';
        return `
            <tr>
                <td>${esc(t.tanggal)}</td>
                <td style="font-weight: 600;">${esc(t.keterangan) || '-'}</td>
                <td><span class="${badgeClass}">${esc(t.jenis)}</span></td>
                <td class="${amountClass}">${formatRp(t.nominal)}</td>
            </tr>`;
    }).join('');
}

function toEditPage(id) {
    window.location.href = `edit.html?id=${encodeURIComponent(id)}`;
}

function loadEditData() {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) return;
    const tx = transactions.find(t => String(t.id) === String(id));
    if (!tx) return;

    const editId = document.getElementById('edit-id');
    if (!editId) return;

    editId.value = tx.id;
    document.getElementById('form-tanggal').value = tx.tanggal;
    document.getElementById('form-nominal').value = tx.nominal;
    document.getElementById('form-keterangan').value = tx.keterangan || '';

    const radio = document.querySelector(`input[name="jenis"][value="${tx.jenis === 'Keluar' ? 'Keluar' : 'Masuk'}"]`);
    if (radio) {
        radio.checked = true;
        toggleTypeStyle(radio);
    }
}

function deleteTx(id) {
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
        transactions = transactions.filter(t => String(t.id) !== String(id));
        persist();
        renderRiwayatTable();
        updateDashboard();
        initCharts();
    }
}

// ===== Dashboard & Laporan Update =====
function updateDashboard() {
    const activeId = getActiveAccountId();
    const activeAcc = accounts.find(a => a.id === activeId) || accounts[0];

    let initialBalance = Number(activeAcc.balance || 0);
    let masuk = 0, keluar = 0;

    transactions.forEach(t => {
        const tAccId = t.accountId || accounts[0].id;
        if (tAccId === activeId) {
            if (t.jenis === 'Masuk') masuk += t.nominal;
            else keluar += t.nominal;
        }
    });

    const saldo = initialBalance + masuk - keluar;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = formatRp(val);
    };

    // Dashboard IDs
    set('dash-saldo', saldo);
    set('dash-pemasukan', masuk);
    set('dash-pengeluaran', keluar);

    // Laporan Keuangan IDs (Penting agar tidak Rp 0)
    set('lap-saldo', saldo);
    set('lap-pemasukan', masuk);
    set('lap-pengeluaran', keluar);

    const labelEl = document.getElementById('active-account-label');
    const badgeEl = document.getElementById('current-active-badge');
    if (labelEl) labelEl.innerText = activeAcc.name;
    if (badgeEl) badgeEl.innerText = activeAcc.name;
}

function toggleTypeStyle(radio) {
    document.querySelectorAll('.radio-card').forEach(l => l.classList.remove('active'));
    radio.closest('.radio-card')?.classList.add('active');
}

// ===== Grafik Chart.js (Laporan Keuangan) =====
function initCharts() {
    const activeId = getActiveAccountId();
    let masuk = 0, keluar = 0;

    transactions.forEach(t => {
        const tAccId = t.accountId || accounts[0].id;
        if (tAccId === activeId) {
            if (t.jenis === 'Masuk') masuk += t.nominal;
            else keluar += t.nominal;
        }
    });

    // 1. Doughnut Chart (Pie)
    const pieElem = document.getElementById('myPieChart');
    if (pieElem && typeof Chart !== 'undefined') {
        if (window.myChartInstance) window.myChartInstance.destroy();
        window.myChartInstance = new Chart(pieElem, {
            type: 'doughnut',
            data: {
                labels: ['Pemasukan', 'Pengeluaran'],
                datasets: [{ data: [masuk, keluar], backgroundColor: ['#398d59', '#d85c4f'] }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    // 2. Bar Chart
    const barElem = document.getElementById('myBarChart');
    if (barElem && typeof Chart !== 'undefined') {
        if (window.myBarInstance) window.myBarInstance.destroy();
        window.myBarInstance = new Chart(barElem, {
            type: 'bar',
            data: {
                labels: ['Pemasukan', 'Pengeluaran'],
                datasets: [{
                    label: 'Total Nominal (Rp)',
                    data: [masuk, keluar],
                    backgroundColor: ['#398d59', '#d85c4f']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
}

// ===== Ekspor Laporan PDF & CSV (Khusus Akun Aktif) =====
function exportPDF() {
    if (typeof window.jspdf === 'undefined') {
        alert("Library jsPDF belum dimuat. Pastikan terhubung ke internet.");
        return;
    }
    
    const activeId = getActiveAccountId();
    const activeAcc = accounts.find(a => a.id === activeId) || accounts[0];
    const accountTx = transactions.filter(t => (t.accountId || accounts[0].id) === activeId);

    if (accountTx.length === 0) {
        alert("Belum ada data transaksi di akun ini untuk diexport.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Laporan Keuangan - " + activeAcc.name, 14, 20);
    
    doc.setFontSize(10);
    doc.text("Saldo Awal: " + formatRp(activeAcc.balance), 14, 28);

    const tableData = accountTx.map((t, index) => [
        index + 1, t.tanggal, t.keterangan || '-', t.jenis, formatRp(t.nominal)
    ]);

    doc.autoTable({
        head: [['No', 'Tanggal', 'Keterangan / Catatan', 'Jenis', 'Nominal']],
        body: tableData,
        startY: 34,
    });

    doc.save(`laporan-keuangan-${activeAcc.name.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

function exportCSV() {
    const activeId = getActiveAccountId();
    const activeAcc = accounts.find(a => a.id === activeId) || accounts[0];
    const accountTx = transactions.filter(t => (t.accountId || accounts[0].id) === activeId);

    if (accountTx.length === 0) {
        alert("Belum ada data untuk diexport.");
        return;
    }

    let csvContent = `No,Tanggal,Keterangan,Jenis,Nominal\r\n`;
    accountTx.forEach((t, index) => {
        const ket = `"${(t.keterangan || '').replace(/"/g, '""')}"`;
        csvContent += [index + 1, t.tanggal, ket, t.jenis, t.nominal].join(",") + "\r\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan_keuangan_${activeAcc.name.toLowerCase().replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}