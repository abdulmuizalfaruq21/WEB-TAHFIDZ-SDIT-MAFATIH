const DB_KEY = 'tahfidzDB';
const SESSION_KEY = 'tahfidz_session';

// Safe Storage Wrapper
const SafeStorage = {
  memoryStore: {},
  getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return this.memoryStore[key] ?? null;
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (e) {
      this.memoryStore[key] = value;
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      this.memoryStore[key] = undefined;
    }
  }
};

// Global State Management
let db = {
  users: [],
  students: [],
  tahfidz_records: [],
  announcements: []
};

let currentUser = null;
let currentView = 'login';
let activeCharts = {};
let pendingDeleteAction = null;

/* ==========================================================================
   DATA SURAH PER JUZ
   ========================================================================== */
const JUZ_SURAH_MAP = {
  30: [
    "An-Naba'", "An-Nazi'at", "'Abasa", "At-Takwir", "Al-Infitar",
    "Al-Mutaffifin", "Al-Inshiqaq", "Al-Buruj", "At-Tariq", "Al-A'la",
    "Al-Ghashiyah", "Al-Fajr", "Al-Balad", "Ash-Shams", "Al-Layl",
    "Ad-Duha", "Ash-Sharh", "At-Tin", "Al-'Alaq", "Al-Qadr",
    "Al-Bayyinah", "Az-Zalzalah", "Al-'Adiyat", "Al-Qari'ah", "At-Takathur",
    "Al-'Asr", "Al-Humazah", "Al-Fil", "Quraysh", "Al-Ma'un",
    "Al-Kawthar", "Al-Kafirun", "An-Nasr", "Al-Masad", "Al-Ikhlas",
    "Al-Falaq", "An-Nas"
  ],
  29: [
    "Al-Mulk", "Al-Qalam", "Al-Haqqah", "Al-Ma'arij", "Nuh",
    "Al-Jinn", "Al-Muzzammil", "Al-Muddaththir", "Al-Qiyamah", "Al-Insan", "Al-Mursalat"
  ]
};

/* ==========================================================================
   1. DATABASE INITIALIZATION
   ========================================================================== */

function getSeedData() {
  return {
    users: [
      { id: 'u-admin', nama: 'Administrator Utama', username: 'admin', password: '123', role: 'admin', kelas: null },
      { id: 'u-g1', nama: 'Ustadz Ahmad, S.Pd.I', username: 'guru1', password: '123', role: 'guru', kelas: '1' },
      { id: 'u-g2', nama: 'Ustadzah Fatimah, S.Ag', username: 'guru2', password: '123', role: 'guru', kelas: '2' },
      { id: 'u-g3', nama: 'Ustadz Mahmud, M.Pd', username: 'guru3', password: '123', role: 'guru', kelas: '3' },
      { id: 'u-g4', nama: 'Ustadzah Maryam, S.Pd', username: 'guru4', password: '123', role: 'guru', kelas: '4' },
      { id: 'u-g5', nama: 'Ustadz Ibrahim, Lc', username: 'guru5', password: '123', role: 'guru', kelas: '5' },
      { id: 'u-g6', nama: 'Ustadzah Aisyah, S.Ag', username: 'guru6', password: '123', role: 'guru', kelas: '6' }
    ],
    students: [
      { id: 's-101', nama: 'Muhammad Abdullah', kelas: '1', orangTua: 'Bapak Rahman', kontak: '081234567890', guruId: 'u-g1' },
      { id: 's-102', nama: 'Khadijah Az-Zahra', kelas: '1', orangTua: 'Bapak Usman', kontak: '081298765432', guruId: 'u-g1' },
      { id: 's-201', nama: 'Aisyah Humaira', kelas: '2', orangTua: 'Bapak Hendra', kontak: '081311223344', guruId: 'u-g2' },
      { id: 's-202', nama: 'Zaid bin Haritsah', kelas: '2', orangTua: 'Bapak Harits', kontak: '081355667788', guruId: 'u-g2' },
      { id: 's-301', nama: 'Umar Al-Farooq', kelas: '3', orangTua: 'Bapak Farooq', kontak: '081412341234', guruId: 'u-g3' },
      { id: 's-302', nama: 'Hafsah binti Umar', kelas: '3', orangTua: 'Bapak Syarif', kontak: '081498769876', guruId: 'u-g3' },
      { id: 's-401', nama: 'Ali bin Abi Thalib', kelas: '4', orangTua: 'Bapak Abu Thalib', kontak: '081511112222', guruId: 'u-g4' },
      { id: 's-402', nama: 'Fatimah Az-Zahra', kelas: '4', orangTua: 'Bapak Ali', kontak: '081533334444', guruId: 'u-g4' },
      { id: 's-501', nama: 'Usman bin Affan', kelas: '5', orangTua: 'Bapak Affan', kontak: '081655556666', guruId: 'u-g5' },
      { id: 's-502', nama: 'Ruqayyah binti Muhammad', kelas: '5', orangTua: 'Bapak Tohir', kontak: '081677778888', guruId: 'u-g5' },
      { id: 's-601', nama: 'Abu Bakr Ash-Shiddiq', kelas: '6', orangTua: 'Bapak Shiddiq', kontak: '081799990000', guruId: 'u-g6' },
      { id: 's-602', nama: 'Asma binti Abu Bakr', kelas: '6', orangTua: 'Bapak Bakr', kontak: '081712123434', guruId: 'u-g6' }
    ],
    tahfidz_records: [
      { id: 'rec-1', studentId: 's-101', guruId: 'u-g1', kelas: '1', tanggal: '2026-07-20', surah: "An-Naba'", ayatDari: 1, ayatSampai: 15, juz: 30, status: 'Lancar', catatan: 'Makhraj dan tajwid sangat fasih.' },
      { id: 'rec-2', studentId: 's-101', guruId: 'u-g1', kelas: '1', tanggal: '2026-07-22', surah: "An-Naba'", ayatDari: 16, ayatSampai: 40, juz: 30, status: 'Lancar', catatan: 'Lancar, tinggal memperhalus ghunnah.' }
    ],    
    announcements: [
      {
        id: 'ann-1',
        judul: 'Persiapan Munaqosyah Tahfidz Semester Ganjil',
        isi: "Assalamu'alaikum Wr. Wb. Diberitahukan kepada seluruh orang tua santri bahwa Munaqosyah Tahfidz Juz 30 & 29 akan dilaksanakan pertengahan bulan depan.",
        tipe: 'text',
        mediaUrl: '',
        tanggal: '2026-07-24',
        status: 'aktif',
        dibuatOleh: 'Administrator'
      }
    ]
  };
}

// Refined initDatabase to ensure seed data is present without overwriting existing user data
function initDatabase() {
  const data = SafeStorage.getItem(DB_KEY);
  let loadedDb = null;
  let shouldSave = false;

  if (data) {
    try {
      loadedDb = JSON.parse(data);
    } catch (e) {
      console.error('Error parsing localStorage database, resetting to seed data:', e);
      loadedDb = getSeedData(); // If corrupted, reset to seed
      shouldSave = true;
    }
  } else {
    loadedDb = getSeedData(); // If no data, initialize with seed
    shouldSave = true;
  }

  // Ensure all top-level properties are arrays, falling back to empty if missing
  db.users = Array.isArray(loadedDb.users) ? loadedDb.users : [];
  db.students = Array.isArray(loadedDb.students) ? loadedDb.students : [];
  db.tahfidz_records = Array.isArray(loadedDb.tahfidz_records) ? loadedDb.tahfidz_records : [];
  db.announcements = Array.isArray(loadedDb.announcements) ? loadedDb.announcements : [];

  const seedData = getSeedData();

  // Ensure seed users exist (admin, guru) without overwriting existing ones
  seedData.users.forEach(seedUser => {
    if (!db.users.some(u => u.id === seedUser.id || u.username === seedUser.username)) {
      db.users.push(seedUser);
      shouldSave = true;
    }
  });

  // Ensure seed students exist without overwriting existing ones
  seedData.students.forEach(seedStudent => {
    if (!db.students.some(s => s.id === seedStudent.id)) {
      db.students.push(seedStudent);
      shouldSave = true;
    }
  });

  // For records and announcements, if they were empty/corrupted, re-add seed data
  // This assumes seed records/announcements are meant to be always present if the array was empty.
  // If the user explicitly clears them, they should stay cleared.
  // For now, we'll just ensure they are arrays.
  if (!db.tahfidz_records.length && seedData.tahfidz_records.length) {
    db.tahfidz_records = seedData.tahfidz_records;
    shouldSave = true;
  }
  if (!db.announcements.length && seedData.announcements.length) {
    db.announcements = seedData.announcements;
    shouldSave = true;
  }

  if (shouldSave) saveDatabase();
}

function saveDatabase(newData) {
  if (newData) db = newData;
  SafeStorage.setItem(DB_KEY, JSON.stringify(db));
}

/* ==========================================================================
   2. AUTHENTICATION & LOGIN
   ========================================================================== */

function checkSession() {
  const session = SafeStorage.getItem(SESSION_KEY);
  if (session) {
    try {
      currentUser = JSON.parse(session);
      showAppScreen();
    } catch (e) {
      handleLogout();
    }
  } else {
    showLoginScreen();
  } 
}

function switchLoginTab(role) {
  document.querySelectorAll('.role-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.role === role);
  });

  const authForm = document.getElementById('form-login-auth');
  const parentForm = document.getElementById('form-login-parent');

  if (role === 'parent') {
    if (authForm) authForm.classList.add('hidden');
    if (parentForm) parentForm.classList.remove('hidden');
    populateParentChildDropdown();
  } else {
    if (authForm) authForm.classList.remove('hidden');
    if (parentForm) parentForm.classList.add('hidden');
  }
}

function handleAuthLogin(e) {
  if (e && e.preventDefault) e.preventDefault();

  const usernameInput = (document.getElementById('login-username')?.value || '').trim();
  const passwordInput = (document.getElementById('login-password')?.value || '').trim();

  if (!usernameInput || !passwordInput) {
    showToast('Silakan masukkan username dan password.', 'warning');
    return;
  }

  if (!db.users || !db.users.length) initDatabase(); // Ensure users are loaded if DB was empty

  const user = (db.users || []).find(u => 
    (u.username || '').toLowerCase() === usernameInput.toLowerCase() && 
    String(u.password).trim() === passwordInput
  );

  if (user) {
    currentUser = user;
    SafeStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    showToast(`Selamat datang kembali, ${user.nama}!`, 'success');
    showAppScreen();
  } else {
    showToast('Username atau password tidak sesuai.', 'error');
  }
}

function populateParentChildDropdown(searchTerm = '') {
  const select = document.getElementById('parent-child-select');
  if (!select) return;
  select.innerHTML = '<option value="">-- Pilih Nama Anak --</option>';

  const term = (searchTerm || '').toLowerCase();
  const filtered = (db.students || []).filter(s => {
    const nama = (s.nama || '').toLowerCase();
    const ortu = (s.orangTua || '').toLowerCase();
    return !term || nama.includes(term) || ortu.includes(term);
  });

  filtered.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.nama || 'Santri'} - Kelas ${s.kelas || '-'} (${s.orangTua || 'Ortu'})`;
    select.appendChild(opt);
  });
}

function filterParentChildOptions(val) {
  populateParentChildDropdown(val);
}

function handleParentLogin(e) {
  if (e && e.preventDefault) e.preventDefault();
  const studentId = document.getElementById('parent-child-select')?.value;
  if (!studentId) {
    showToast('Silakan pilih nama anak terlebih dahulu.', 'warning');
    return;
  }

  const student = (db.students || []).find(s => s.id === studentId);
  if (student) {
    currentUser = {
      id: `p-${student.id}`,
      nama: `Ortu (${student.nama})`,
      role: 'parent',
      studentId: student.id,
      studentName: student.nama
    };
    SafeStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    showToast(`Berhasil masuk sebagai Orang Tua dari ${student.nama}`, 'success');
    showAppScreen();
  }
}

function handleLogout() {
  currentUser = null;
  SafeStorage.removeItem(SESSION_KEY);
  showLoginScreen();
  showToast('Anda telah keluar dari sistem.', 'info');
}

function changeParentChild() {
  currentUser = null;
  SafeStorage.removeItem(SESSION_KEY);
  showLoginScreen();
  switchLoginTab('parent');
  showToast('Silakan pilih nama anak lain.', 'info');
}

function fillDemo(role, username, password) {
  switchLoginTab(role);
  const usernameElem = document.getElementById('login-username');
  const passwordElem = document.getElementById('login-password');
  if (usernameElem) usernameElem.value = username;
  if (passwordElem) passwordElem.value = password;

  setTimeout(() => {
    handleAuthLogin();
  }, 100);
}

function fillDemoParent() {
  switchLoginTab('parent');
  setTimeout(() => { // Use setTimeout for consistency with fillDemo
    if (db.students && db.students.length > 0) {
      const select = document.getElementById('parent-child-select');
      if (select) {
        select.value = db.students[0].id;
        handleParentLogin();
      }
    }
  }, 100);
}

function showLoginScreen() {
  const loginScr = document.getElementById('login-screen');
  const appScr = document.getElementById('app-screen');
  if (loginScr) loginScr.classList.remove('hidden');
  if (appScr) appScr.classList.add('hidden');
}

function showAppScreen() {
  const loginScr = document.getElementById('login-screen');
  const appScr = document.getElementById('app-screen');
  
  if (loginScr) loginScr.classList.add('hidden');
  if (appScr) appScr.classList.remove('hidden');
  
  try {
    const nameElem = document.getElementById('user-display-name');
    const roleElem = document.getElementById('user-display-role');

    if (nameElem && currentUser) nameElem.textContent = currentUser.nama || 'User';
    if (roleElem && currentUser) roleElem.textContent = (currentUser.role || 'USER').toUpperCase();

    renderSidebarMenu();
    
    if (currentUser) {
      if (currentUser.role === 'admin') switchView('admin-dashboard');
      else if (currentUser.role === 'guru') switchView('guru-dashboard');
      else if (currentUser.role === 'parent') switchView('parent-dashboard');
    }

    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateElem = document.getElementById('current-date-text');
    if (dateElem) dateElem.textContent = new Date().toLocaleDateString('id-ID', dateOptions);
  } catch (err) {
    console.error('Error in showAppScreen:', err);
  }
}

/* ==========================================================================
   3. NAVIGATION & ROUTING
   ========================================================================== */

function renderSidebarMenu() {
  const menu = document.getElementById('sidebar-menu');
  if (!menu) return;
  menu.innerHTML = '';

  let links = [];
  if (currentUser && currentUser.role === 'admin') {
    links = [
      { id: 'admin-dashboard', icon: 'fa-gauge', label: 'Dashboard Admin' },
      { id: 'admin-guru', icon: 'fa-chalkboard-user', label: 'Kelola Guru' },
      { id: 'admin-murid', icon: 'fa-graduation-cap', label: 'Kelola Murid' },
      { id: 'admin-setoran', icon: 'fa-book-quran', label: 'Rekap Setoran Global' },
      { id: 'announcements', icon: 'fa-bullhorn', label: 'Pengumuman & Berita' }
    ];
  } else if (currentUser && currentUser.role === 'guru') {
    links = [
      { id: 'guru-dashboard', icon: 'fa-gauge', label: 'Dashboard Saya' },
      { id: 'guru-setoran', icon: 'fa-pen-to-square', label: 'Input & Setoran Saya' },
      { id: 'guru-statistik', icon: 'fa-chart-pie', label: 'Statistik Hafalan' },
      { id: 'announcements', icon: 'fa-bullhorn', label: 'Pengumuman & Berita' }
    ];
  } else if (currentUser && currentUser.role === 'parent') {
    links = [
      { id: 'parent-dashboard', icon: 'fa-book-open-reader', label: 'Hafalan Anak' },
      { id: 'parent-statistik', icon: 'fa-chart-line', label: 'Statistik & Grafis' },
      { id: 'announcements', icon: 'fa-bullhorn', label: 'Pengumuman & Berita' }
    ];
  }

  links.forEach(link => {
    const a = document.createElement('a');
    a.href = '#';
    a.dataset.viewId = link.id;
    a.className = `nav-link ${currentView === link.id ? 'active' : ''}`;
    a.innerHTML = `<i class="fa-solid ${link.icon}"></i> ${link.label}`;
    a.onclick = (e) => {
      e.preventDefault();
      switchView(link.id);
      if (window.innerWidth <= 992) toggleMobileSidebar();
    };
    menu.appendChild(a);
  });
}

function switchView(viewId) {
  currentView = viewId;
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));

  document.querySelectorAll('#sidebar-menu .nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.viewId === viewId);
  });

  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) targetView.classList.remove('hidden');

  try {
    switch (viewId) {
      case 'admin-dashboard': renderAdminDashboard(); break;
      case 'admin-guru': renderAdminGuruTable(); break;
      case 'admin-murid': renderAdminMuridTable(); break;
      case 'admin-setoran': renderAdminSetoranTable(); break;
      case 'guru-dashboard': renderGuruDashboard(); break;
      case 'guru-setoran': renderGuruSetoranTable(); break;
      case 'guru-statistik': renderGuruStatistik(); break;
      case 'parent-dashboard': renderParentDashboard(); break;
      case 'parent-statistik': renderParentStatistik(); break;
      case 'announcements': renderAnnouncements(); break;
    }
  } catch (e) {
    console.error(`Error rendering view ${viewId}:`, e);
  }
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (sidebar) sidebar.classList.toggle('active');
  if (overlay) overlay.classList.toggle('active');
}

/* ==========================================================================
   4. ADMIN CONTROLLER
   ========================================================================== */

function renderAdminDashboard() {
  const teachers = (db.users || []).filter(u => u.role === 'guru');
  const students = db.students || [];
  const records = db.tahfidz_records || [];

  document.getElementById('admin-stat-guru').textContent = teachers.length;
  document.getElementById('admin-stat-murid').textContent = students.length;
  document.getElementById('admin-stat-setoran').textContent = records.length;

  const tbody = document.getElementById('table-admin-recent-setoran');  
  if (tbody) {
    tbody.innerHTML = '';
    const recent = [...records].reverse().slice(0, 5);
    if (recent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">Belum ada setoran recorded.</td></tr>`;
    } else {
      recent.forEach(r => {
        const student = (db.students || []).find(s => s.id === r.studentId) || { nama: 'Unknown' };
        tbody.innerHTML += `
          <tr>
            <td>${r.tanggal || '-'}</td>
            <td><strong>${student.nama}</strong></td>
            <td><span class="badge badge-purple">Kelas ${r.kelas || '-'}</span></td>
            <td>Surah ${r.surah || '-'} (${r.ayatDari || 1}-${r.ayatSampai || 1})</td>
            <td>${getStatusBadge(r.status)}</td>
          </tr>
        `;
      });
    }
  }

  const classCounts = [1, 2, 3, 4, 5, 6].map(cls => records.filter(r => String(r.kelas) === String(cls)).length);
  renderChart('chart-admin-kelas', 'bar', {
    labels: ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'],
    datasets: [{ label: 'Jumlah Setoran Tahfidz', data: classCounts, backgroundColor: '#7c3aed' }]
  });
}

function renderAdminGuruTable() {
  const search = (document.getElementById('search-guru')?.value || '').toLowerCase();
  const teachers = (db.users || []).filter(u => 
    u.role === 'guru' && 
    ((u.nama || '').toLowerCase().includes(search) || (u.username || '').toLowerCase().includes(search))
  );

  const tbody = document.getElementById('table-admin-guru');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (teachers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted p-4">Tidak ada data guru ditemukan.</td></tr>`;
    return;
  }

  teachers.forEach((g, idx) => {
    tbody.innerHTML += `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${g.nama || '-'}</strong></td>
        <td><code>${g.username || '-'}</code></td>
        <td><span class="badge badge-gold">Kelas ${g.kelas || '-'}</span></td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="editGuru('${g.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="btn btn-sm btn-danger" onclick="confirmDeleteGuru('${g.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
        </td>
      </tr>
    `;
  });
}

function openAddGuruModal() {
  document.getElementById('modal-guru-title').textContent = 'Tambah Guru Baru';
  document.getElementById('form-guru').reset();
  document.getElementById('guru-id').value = '';
  openModal('modal-guru');
}

function editGuru(id) {
  const g = (db.users || []).find(u => u.id === id);
  if (!g) return;
  document.getElementById('modal-guru-title').textContent = 'Edit Data Guru';
  document.getElementById('guru-id').value = g.id;
  document.getElementById('guru-nama').value = g.nama || '';
  document.getElementById('guru-username').value = g.username || '';
  document.getElementById('guru-password').value = g.password || '';
  document.getElementById('guru-kelas').value = g.kelas || '1';
  openModal('modal-guru');
}

function handleSaveGuru(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('guru-id').value;
  const nama = (document.getElementById('guru-nama').value || '').trim();
  const username = (document.getElementById('guru-username').value || '').trim();
  const password = (document.getElementById('guru-password').value || '').trim();
  const kelas = document.getElementById('guru-kelas').value;

  if (id) {
    const g = (db.users || []).find(u => u.id === id);
    if (g) {
      g.nama = nama; g.username = username; g.password = password; g.kelas = kelas;
      showToast('Data guru berhasil diperbarui.', 'success');
    }
  } else {
    if ((db.users || []).some(u => (u.username || '').toLowerCase() === username.toLowerCase())) {
      showToast('Username sudah digunakan.', 'error');
      return;
    }
    db.users.push({ id: `u-${Date.now()}`, nama, username, password, role: 'guru', kelas });
    showToast('Guru baru berhasil ditambahkan.', 'success');
  }

  saveDatabase();
  closeModal('modal-guru');
  renderAdminGuruTable();
}

function confirmDeleteGuru(id) {
  const g = (db.users || []).find(u => u.id === id);
  if (!g) return;
  pendingDeleteAction = () => {
    db.users = db.users.filter(u => u.id !== id);
    saveDatabase();
    renderAdminGuruTable();
    showToast('Data guru telah dihapus.', 'info');
  };
  document.getElementById('confirm-message').textContent = `Apakah Anda yakin ingin menghapus data ${g.nama}?`;
  openModal('modal-confirm');
}

function renderAdminMuridTable() {
  const search = (document.getElementById('search-murid')?.value || '').toLowerCase();
  const filterKelas = document.getElementById('filter-murid-kelas')?.value || '';

  const students = (db.students || []).filter(s => {
    const nama = (s.nama || '').toLowerCase();
    const ortu = (s.orangTua || '').toLowerCase();
    return (nama.includes(search) || ortu.includes(search)) && (!filterKelas || String(s.kelas) === String(filterKelas));
  });

  const tbody = document.getElementById('table-admin-murid');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!students.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted p-4">Tidak ada data murid ditemukan.</td></tr>`;
    return;
  }

  students.forEach(s => {
    const guru = (db.users || []).find(u => u.id === s.guruId) || { nama: '-' };
    tbody.innerHTML += `
      <tr>
        <td><code>${s.id}</code></td>
        <td><strong>${s.nama || '-'}</strong></td>
        <td><span class="badge badge-purple">Kelas ${s.kelas || '-'}</span></td>
        <td>${s.orangTua || '-'}</td>
        <td>${s.kontak || '-'}</td>
        <td>${guru.nama}</td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="editMurid('${s.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="btn btn-sm btn-danger" onclick="confirmDeleteMurid('${s.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
        </td>
      </tr>
    `;
  });
}

function openAddMuridModal() {
  document.getElementById('modal-murid-title').textContent = 'Tambah Murid Baru';
  document.getElementById('form-murid').reset();
  document.getElementById('murid-id').value = '';
  populateGuruDropdownForMuridModal();
  openModal('modal-murid');
}

function populateGuruDropdownForMuridModal(selectedId = '') {
  const select = document.getElementById('murid-guru-id');
  if (!select) return;
  select.innerHTML = '';
  (db.users || []).filter(u => u.role === 'guru').forEach(g => {
    const opt = document.createElement('option');
    opt.value = g.id; opt.textContent = `${g.nama} (Kelas ${g.kelas || '-'})`;
    if (g.id === selectedId) opt.selected = true;
    select.appendChild(opt);
  });
}

function editMurid(id) {
  const s = (db.students || []).find(st => st.id === id);
  if (!s) return;
  document.getElementById('modal-murid-title').textContent = 'Edit Data Murid';
  document.getElementById('murid-id').value = s.id;
  document.getElementById('murid-nama').value = s.nama || '';
  document.getElementById('murid-kelas').value = s.kelas || '1';
  document.getElementById('murid-ortu').value = s.orangTua || '';
  document.getElementById('murid-kontak').value = s.kontak || '';
  populateGuruDropdownForMuridModal(s.guruId);
  openModal('modal-murid');
}

function handleSaveMurid(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('murid-id').value;
  const nama = (document.getElementById('murid-nama').value || '').trim();
  const kelas = document.getElementById('murid-kelas').value;
  const orangTua = (document.getElementById('murid-ortu').value || '').trim();
  const kontak = (document.getElementById('murid-kontak').value || '').trim();
  const guruId = document.getElementById('murid-guru-id').value;

  if (id) {
    const s = (db.students || []).find(st => st.id === id);
    if (s) {
      s.nama = nama; s.kelas = kelas; s.orangTua = orangTua; s.kontak = kontak; s.guruId = guruId;
      showToast('Data murid berhasil diperbarui.', 'success');
    } 
  } else {
    db.students.push({ id: `s-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, nama, kelas, orangTua, kontak, guruId });
    showToast('Murid baru berhasil ditambahkan.', 'success');
  }

  saveDatabase();
  closeModal('modal-murid');
  renderAdminMuridTable();
}

function confirmDeleteMurid(id) {
  const s = (db.students || []).find(st => st.id === id);
  if (!s) return;
  pendingDeleteAction = () => {
    db.students = (db.students || []).filter(st => st.id !== id);
    db.tahfidz_records = (db.tahfidz_records || []).filter(r => r.studentId !== id);
    saveDatabase();
    renderAdminMuridTable();
    showToast('Data murid telah dihapus.', 'info');
  };
  document.getElementById('confirm-message').textContent = `Apakah Anda yakin ingin menghapus murid ${s.nama}?`;
  openModal('modal-confirm');
}

function renderAdminSetoranTable() {
  const search = (document.getElementById('admin-setoran-search')?.value || '').toLowerCase();
  const filterKelas = document.getElementById('admin-setoran-filter-kelas')?.value || '';

  const records = (db.tahfidz_records || []).filter(r => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '' };
    return ((student.nama || '').toLowerCase().includes(search) || (r.surah || '').toLowerCase().includes(search)) &&
           (!filterKelas || String(r.kelas) === String(filterKelas));
  });

  const tbody = document.getElementById('table-admin-setoran');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!records.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted p-4">Tidak ada data setoran ditemukan.</td></tr>`;
    return;
  }

  records.forEach(r => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
    const guru = (db.users || []).find(u => u.id === r.guruId) || { nama: '-' };
    tbody.innerHTML += `
      <tr>
        <td>${r.tanggal || '-'}</td>
        <td><strong>${student.nama}</strong></td>
        <td><span class="badge badge-purple">Kelas ${r.kelas || '-'}</span></td>
        <td>Surah ${r.surah || '-'} (${r.ayatDari || 1}-${r.ayatSampai || 1})</td>
        <td>${getStatusBadge(r.status)}</td>
        <td><span class="badge badge-gold">${guru.nama}</span></td>
        <td><small class="text-muted">${r.catatan || '-'}</small></td>
      </tr>
    `;
  });
}

function exportExcelAdminSetoran() {
  if (typeof XLSX === 'undefined') return showToast('Library SheetJS belum siap.', 'error');

  const data = (db.tahfidz_records || []).map((r, idx) => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
    const guru = (db.users || []).find(u => u.id === r.guruId) || { nama: '-' };
    return {
      No: idx + 1, Tanggal: r.tanggal || '', 'Nama Murid': student.nama, Kelas: `Kelas ${r.kelas || '-'}`, Surah: r.surah || '',
      'Ayat Dari': r.ayatDari ?? 1, 'Ayat Sampai': r.ayatSampai ?? 1, Juz: r.juz ?? 30, Status: r.status || '',
      'Penginput (Guru)': guru.nama, Catatan: r.catatan ?? ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Setoran Global");
  XLSX.writeFile(wb, `Rekap_Setoran_Tahfidz_Global_SDIT_Mafatih.xlsx`);
  showToast('File Excel Rekap Global berhasil didownload.', 'success');
}

/* ==========================================================================
   5. GURU CONTROLLER & INPUT SETORAN LOGIC
   ========================================================================== */

function getGuruMyRecords() {
  if (!currentUser || currentUser.role !== 'guru') return [];
  return (db.tahfidz_records || []).filter(r => r.guruId === currentUser.id);
}

function renderGuruDashboard() {
  document.getElementById('guru-welcome-name').textContent = currentUser ? currentUser.nama : '';

  const myRecords = getGuruMyRecords();
  const uniqueStudents = new Set(myRecords.map(r => r.studentId)).size;
  const lancarCount = myRecords.filter(r => r.status === 'Lancar').length;

  document.getElementById('guru-stat-total-setoran').textContent = myRecords.length;
  document.getElementById('guru-stat-total-murid').textContent = uniqueStudents;
  document.getElementById('guru-stat-lancar').textContent = lancarCount;

  const tbody = document.getElementById('table-guru-dashboard-recent');
  if (!tbody) return;
  tbody.innerHTML = '';

  const recent = [...myRecords].reverse().slice(0, 5);
  if (!recent.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted p-4">Anda belum menginput setoran hafalan.</td></tr>`;
  } else {
    recent.forEach(r => {
      const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
      tbody.innerHTML += `
        <tr>
          <td>${r.tanggal || '-'}</td>
          <td><strong>${student.nama}</strong></td>
          <td><span class="badge badge-purple">Kelas ${r.kelas || '-'}</span></td>
          <td>Surah ${r.surah || '-'} (${r.ayatDari || 1}-${r.ayatSampai || 1})</td>
          <td>${getStatusBadge(r.status)}</td>
        </tr>
      `;
    });
  }
}

function renderGuruSetoranTable() {
  const search = (document.getElementById('guru-setoran-search')?.value || '').toLowerCase();
  const filterStatus = document.getElementById('guru-setoran-filter-status')?.value || '';

  const myRecords = getGuruMyRecords().filter(r => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '' };
    return ((student.nama || '').toLowerCase().includes(search) || (r.surah || '').toLowerCase().includes(search)) &&
           (!filterStatus || r.status === filterStatus);
  });

  const tbody = document.getElementById('table-guru-setoran');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!myRecords.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted p-4">Belum ada data setoran yang Anda input.</td></tr>`;
    return;
  }

  myRecords.forEach(r => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
    tbody.innerHTML += `
      <tr>
        <td>${r.tanggal || '-'}</td>
        <td><strong>${student.nama}</strong></td>
        <td><span class="badge badge-purple">Kelas ${r.kelas || '-'}</span></td>
        <td>Surah ${r.surah || '-'} (${r.ayatDari || 1}-${r.ayatSampai || 1})</td>
        <td>${getStatusBadge(r.status)}</td>
        <td><small class="text-muted">${r.catatan || '-'}</small></td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="editSetoran('${r.id}')"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-sm btn-danger" onclick="confirmDeleteSetoran('${r.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  });
}

// 1. Filter Anak Berdasarkan Kelas yang Dipilih
function handleSetoranKelasChange(selectedKelas, selectedStudentId = '') {
  const selectStudent = document.getElementById('setoran-student-id');
  if (!selectStudent) return;

  selectStudent.innerHTML = '';

  if (!selectedKelas) {
    selectStudent.disabled = true;
    selectStudent.innerHTML = '<option value="">-- Pilih Kelas Terlebih Dahulu --</option>';
    return;
  }

  const filteredStudents = (db.students || []).filter(s => String(s.kelas) === String(selectedKelas));

  if (!filteredStudents.length) {
    selectStudent.disabled = true;
    selectStudent.innerHTML = '<option value="">-- Tidak ada santri di kelas ini --</option>';
    return;
  }

  selectStudent.disabled = false;
  selectStudent.innerHTML = '<option value="">-- Pilih Nama Santri --</option>';

  filteredStudents.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.nama;
    if (s.id === selectedStudentId) opt.selected = true;
    selectStudent.appendChild(opt);
  });
}

// 2. Filter Surah Berdasarkan Juz yang Dipilih
function handleSetoranJuzChange(juzNumber, selectedSurah = '') {
  const selectSurah = document.getElementById('setoran-surah');
  if (!selectSurah) return;

  selectSurah.innerHTML = '<option value="">-- Pilih Surah --</option>';
  
  const surahList = JUZ_SURAH_MAP[juzNumber];

  if (surahList && surahList.length > 0) {
    surahList.forEach(surah => {
      const opt = document.createElement('option');
      opt.value = surah;
      opt.textContent = surah;
      if (surah === selectedSurah) opt.selected = true;
      selectSurah.appendChild(opt);
    });
  } else {
    const opt = document.createElement('option');
    opt.value = `Surah di Juz ${juzNumber}`;
    opt.textContent = `Surah di Juz ${juzNumber}`;
    selectSurah.appendChild(opt);
  }
}

// Inisialisasi Dropdown Juz (1-30)
function populateJuzDropdown(selectedJuz = 30) {
  const select = document.getElementById('setoran-juz');
  if (!select) return;
  select.innerHTML = '';
  for (let i = 1; i <= 30; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `Juz ${i}`;
    if (i === parseInt(selectedJuz)) opt.selected = true;
    select.appendChild(opt);
  }
  handleSetoranJuzChange(selectedJuz);
}

// Buka Modal Tambah Setoran Baru
function openAddSetoranModal() {
  document.getElementById('modal-setoran-title').textContent = 'Input Setoran Tahfidz Baru';
  document.getElementById('form-setoran').reset();
  document.getElementById('setoran-id').value = '';
  
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('setoran-tanggal').value = today;

  document.getElementById('setoran-filter-kelas').value = '';
  handleSetoranKelasChange('');
  populateJuzDropdown(30);

  openModal('modal-setoran');
}

// Buka Modal Edit Setoran
function editSetoran(id) {
  const r = (db.tahfidz_records || []).find(rec => rec.id === id);
  if (!r) return;

  document.getElementById('modal-setoran-title').textContent = 'Edit Setoran Tahfidz';
  document.getElementById('setoran-id').value = r.id;
  
  document.getElementById('setoran-filter-kelas').value = r.kelas || '1';
  handleSetoranKelasChange(r.kelas || '1', r.studentId);

  populateJuzDropdown(r.juz || 30);
  handleSetoranJuzChange(r.juz || 30, r.surah);

  document.getElementById('setoran-tanggal').value = r.tanggal || '';
  document.getElementById('setoran-ayat-dari').value = r.ayatDari || 1;
  document.getElementById('setoran-ayat-sampai').value = r.ayatSampai || 1;
  document.getElementById('setoran-status').value = r.status || 'Lancar';
  document.getElementById('setoran-catatan').value = r.catatan || '';

  openModal('modal-setoran');
}

// Simpan Data Setoran
function handleSaveSetoran(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('setoran-id').value;
  const kelas = document.getElementById('setoran-filter-kelas').value;
  const studentId = document.getElementById('setoran-student-id').value;
  const tanggal = document.getElementById('setoran-tanggal').value;
  const juz = parseInt(document.getElementById('setoran-juz').value) || 30;
  const surah = document.getElementById('setoran-surah').value;
  const ayatDari = parseInt(document.getElementById('setoran-ayat-dari').value) || 1;
  const ayatSampai = parseInt(document.getElementById('setoran-ayat-sampai').value) || 1;
  const status = document.getElementById('setoran-status').value;
  const catatan = (document.getElementById('setoran-catatan').value || '').trim();

  if (!studentId || !surah) {
    showToast('Mohon lengkapi data murid dan surah.', 'error');
    return;
  }

  if (id) {
    const r = (db.tahfidz_records || []).find(rec => rec.id === id);
    if (r) {
      r.studentId = studentId; r.kelas = kelas; r.tanggal = tanggal;
      r.juz = juz; r.surah = surah; r.ayatDari = ayatDari;
      r.ayatSampai = ayatSampai; r.status = status; r.catatan = catatan;
      showToast('Data setoran berhasil diperbarui.', 'success');
    }
  } else {
    db.tahfidz_records.push({
      id: `rec-${Date.now()}`,
      studentId, guruId: currentUser ? currentUser.id : 'u-g1',
      kelas, tanggal, surah, ayatDari, ayatSampai, juz, status, catatan
    });
    showToast('Setoran tahfidz berhasil disimpan.', 'success');
  }

  saveDatabase();
  closeModal('modal-setoran');
  
  if (currentView === 'guru-setoran') renderGuruSetoranTable();
  if (currentView === 'guru-dashboard') renderGuruDashboard();
}

function confirmDeleteSetoran(id) {
  const r = (db.tahfidz_records || []).find(rec => rec.id === id);
  if (!r) return;

  pendingDeleteAction = () => {
    db.tahfidz_records = (db.tahfidz_records || []).filter(rec => rec.id !== id);
    saveDatabase();
    renderGuruSetoranTable();
    showToast('Setoran berhasil dihapus.', 'info');
  };
  document.getElementById('confirm-message').textContent = `Apakah Anda yakin ingin menghapus data setoran ini?`;
  openModal('modal-confirm');
}

function renderGuruStatistik() {
  const myRecords = getGuruMyRecords();

  const lancar = myRecords.filter(r => r.status === 'Lancar').length;
  const cukup = myRecords.filter(r => r.status === 'Cukup Lancar').length;
  const ulang = myRecords.filter(r => r.status === 'Perlu Diulang').length;

  renderChart('chart-guru-kualitas', 'doughnut', {
    labels: ['Lancar', 'Cukup Lancar', 'Perlu Diulang'],
    datasets: [{ data: [lancar, cukup, ulang], backgroundColor: ['#10b981', '#f59e0b', '#ef4444'] }]
  });

  const classCounts = [1, 2, 3, 4, 5, 6].map(cls => myRecords.filter(r => String(r.kelas) === String(cls)).length);
  renderChart('chart-guru-perkelas', 'bar', {
    labels: ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'],
    datasets: [{ label: 'Setoran per Kelas (Inputan Anda)', data: classCounts, backgroundColor: '#6d28d9' }]
  });

  const tbody = document.getElementById('table-guru-stat-students');
  if (!tbody) return;
  tbody.innerHTML = '';

  const studentIds = [...new Set(myRecords.map(r => r.studentId))];
  if (!studentIds.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted p-4">Belum ada santri yang disetor ke Anda.</td></tr>`;
    return;
  }

  studentIds.forEach(sid => {
    const student = (db.students || []).find(s => s.id === sid);
    if (!student) return;

    const sRecords = myRecords.filter(r => r.studentId === sid);
    const totalSetoran = sRecords.length;
    const lancarCount = sRecords.filter(r => r.status === 'Lancar').length;
    const lastRecord = [...sRecords].sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''))[0];

    tbody.innerHTML += `
      <tr>
        <td><strong>${student.nama}</strong></td>
        <td><span class="badge badge-purple">Kelas ${student.kelas || '-'}</span></td>
        <td>${totalSetoran} kali</td>
        <td><span class="badge badge-lancar">${lancarCount} Lancar</span></td>        
        <td>Surah ${lastRecord ? lastRecord.surah : '-'} (${lastRecord ? lastRecord.tanggal : '-'})</td>
      </tr>
    `;
  });
}

function exportExcelGuruSetoran() {
  if (typeof XLSX === 'undefined') return showToast('Library SheetJS belum siap.', 'error');

  const myRecords = getGuruMyRecords();
  if (!myRecords.length) return showToast('Tidak ada data setoran milik Anda untuk diexport.', 'warning');

  const data = myRecords.map((r, idx) => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
    return {
      No: idx + 1, Tanggal: r.tanggal || '', 'Nama Murid': student.nama,
      Kelas: `Kelas ${r.kelas || '-'}`, Surah: r.surah || '', 'Ayat Dari': r.ayatDari ?? 1,
      'Ayat Sampai': r.ayatSampai || 1, Juz: r.juz || 30, Status: r.status || '', Catatan: r.catatan || ''
    };
  }); 

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Setoran Guru");
  const teacherName = currentUser && currentUser.nama ? currentUser.nama.replace(/[^a-zA-Z0-9]/g, '_') : 'Guru';
  XLSX.writeFile(wb, `Rekap_Setoran_${teacherName}.xlsx`);
  showToast('File Excel Rekap Setoran Saya berhasil didownload.', 'success');
}

/* ==========================================================================
   6. ORANG TUA CONTROLLER
   ========================================================================== */

function getParentChild() {
  if (!currentUser || currentUser.role !== 'parent') return null;
  return (db.students || []).find(s => s.id === currentUser.studentId);
}

function renderParentDashboard() {
  const child = getParentChild();
  if (!child) return;

  const guruWali = (db.users || []).find(u => u.id === child.guruId) || { nama: '-' };

  document.getElementById('parent-child-name').textContent = child.nama || '-';
  document.getElementById('parent-child-kelas-badge').textContent = `Kelas ${child.kelas || '-'}`;
  document.getElementById('parent-child-ortu').textContent = child.orangTua || '-';
  document.getElementById('parent-child-guru').textContent = guruWali.nama;

  const records = (db.tahfidz_records || [])
    .filter(r => r.studentId === child.id)
    .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));

  document.getElementById('parent-stat-total-setoran').textContent = records.length;
  if (records.length > 0) {
    const latest = records[0];
    document.getElementById('parent-stat-surah-terakhir').textContent = `Surah ${latest.surah ?? '-'}`;
    document.getElementById('parent-stat-ayat-terakhir').textContent = `Ayat ${latest.ayatDari || 1} - ${latest.ayatSampai || 1} (Juz ${latest.juz || 30})`;
  }

  const tbody = document.getElementById('table-parent-setoran-history');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!records.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted p-4">Belum ada riwayat setoran hafalan untuk ${child.nama}.</td></tr>`;
    return;
  }

  records.forEach(r => {
    const guru = (db.users || []).find(u => u.id === r.guruId) || { nama: '-' };
    tbody.innerHTML += `
      <tr>
        <td>${r.tanggal || '-'}</td>
        <td><strong>Surah ${r.surah || '-'}</strong></td>
        <td>Ayat ${r.ayatDari || 1} - ${r.ayatSampai || 1}</td>
        <td>${getStatusBadge(r.status)}</td>
        <td><span class="badge badge-gold">${guru.nama}</span></td>
        <td><small class="text-muted">${r.catatan || '-'}</small></td>
      </tr>
    `;
  });
}

function renderParentStatistik() {
  const child = getParentChild();
  if (!child) return;

  const records = (db.tahfidz_records || []).filter(r => r.studentId === child.id); 

  const lancar = records.filter(r => r.status === 'Lancar').length;
  const cukup = records.filter(r => r.status === 'Cukup Lancar').length;
  const ulang = records.filter(r => r.status === 'Perlu Diulang').length; 

  renderChart('chart-parent-kualitas', 'pie', {
    labels: ['Lancar', 'Cukup Lancar', 'Perlu Diulang'],
    datasets: [{ data: [lancar, cukup, ulang], backgroundColor: ['#10b981', '#f59e0b', '#ef4444'] }]
  });

  const classStudents = (db.students || []).filter(s => String(s.kelas) === String(child.kelas));
  const classRecords = (db.tahfidz_records || []).filter(r => String(r.kelas) === String(child.kelas));

  const { length: totalClassRecords } = classRecords; 
  const avgClassSetoranPerStudent = classStudents.length ? (totalClassRecords / classStudents.length).toFixed(1) : 0;

  document.getElementById('comp-anak-total').textContent = records.length;
  document.getElementById('comp-kelas-avg').textContent = `${avgClassSetoranPerStudent} setoran`;
}

/* ==========================================================================
   7. ANNOUNCEMENTS CONTROLLER
   ========================================================================== */

function renderAnnouncements() {
  const container = document.getElementById('announcement-cards-container');
  if (!container) return;
  container.innerHTML = '';

  const adminAction = document.getElementById('admin-announcement-action');
  if (adminAction) {
    if (currentUser && currentUser.role === 'admin') adminAction.classList.remove('hidden');
    else adminAction.classList.add('hidden');
  }

  const activeAnnouncements = (db.announcements || []).filter(a => a.status === 'aktif' || (currentUser && currentUser.role === 'admin')); 

  if (!activeAnnouncements.length) {
    container.innerHTML = `<div class="card card-body text-center text-muted p-5">Belum ada pengumuman atau berita sekolah.</div>`;
    return;
  }

  activeAnnouncements.forEach(a => {
    let mediaHTML = '';
    if (a.tipe === 'image' && a.mediaUrl) {
      mediaHTML = `<div class="announcement-media"><img src="${a.mediaUrl}" alt="${a.judul || 'Berita'}"></div>`;
    } else if (a.tipe === 'video' && a.mediaUrl) {
      const embedUrl = formatYouTubeEmbed(a.mediaUrl);
      mediaHTML = `<div class="announcement-media"><iframe src="${embedUrl}" allowfullscreen></iframe></div>`;
    }

    const adminButtons = currentUser && currentUser.role === 'admin' ? `
      <div class="announcement-admin-btns">
        <button class="btn btn-sm btn-outline" onclick="editAnnouncement('${a.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn btn-sm btn-danger" onclick="confirmDeleteAnnouncement('${a.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
      </div>
    ` : '';

    container.innerHTML += `
      <div class="announcement-card">
        ${mediaHTML}
        <div class="announcement-content">
          <div class="announcement-meta">
            <span><i class="fa-solid fa-calendar"></i> ${a.tanggal || '-'}</span>
            <span class="badge ${a.status === 'aktif' ? 'badge-lancar' : 'badge-ulang'}">${(a.status ?? 'aktif').toUpperCase()}</span> 
          </div>
          <h3 class="announcement-title">${a.judul || 'Pengumuman'}</h3>
          <p class="announcement-text">${a.isi || ''}</p>
          <div class="announcement-footer">
            <small class="text-muted">Oleh: ${a.dibuatOleh || 'Admin'}</small>
            ${adminButtons}
          </div>
        </div>
      </div>
    `;
  });
}

function formatYouTubeEmbed(url) {
  if (!url) return '';
  if (url.includes('youtube.com/embed/')) return url;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

function openAddAnnouncementModal() {
  document.getElementById('modal-announcement-title').textContent = 'Tambah Pengumuman Baru';
  document.getElementById('form-announcement').reset();
  document.getElementById('announcement-id').value = '';
  handleAnnouncementTypeChange('text');
  openModal('modal-announcement');
}

function handleAnnouncementTypeChange(val) {
  const group = document.getElementById('group-media-url');
  const label = document.getElementById('label-media-url');
  const input = document.getElementById('announcement-media-url');

  if (!group || !label || !input) return;
  
  if (val === 'text') {
    group.classList.add('hidden'); input.required = false;
  } else if (val === 'image') {
    group.classList.remove('hidden'); label.textContent = 'URL Gambar (https://...)'; input.required = true;
  } else if (val === 'video') {
    group.classList.remove('hidden'); label.textContent = 'Link Video YouTube (https://...)'; input.required = true;
  }
}

function editAnnouncement(id) {
  const a = (db.announcements || []).find(item => item.id === id);
  if (!a) return;
  document.getElementById('modal-announcement-title').textContent = 'Edit Pengumuman';
  document.getElementById('announcement-id').value = a.id;
  document.getElementById('announcement-judul').value = a.judul || '';
  document.getElementById('announcement-tipe').value = a.tipe || 'text';
  handleAnnouncementTypeChange(a.tipe || 'text');
  document.getElementById('announcement-media-url').value = a.mediaUrl || '';
  document.getElementById('announcement-isi').value = a.isi || '';
  document.getElementById('announcement-status').value = a.status || 'aktif';
  openModal('modal-announcement');
}

function handleSaveAnnouncement(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('announcement-id').value;
  const judul = (document.getElementById('announcement-judul').value || '').trim();
  const tipe = document.getElementById('announcement-tipe').value;
  const mediaUrl = (document.getElementById('announcement-media-url').value || '').trim();
  const isi = (document.getElementById('announcement-isi').value || '').trim();
  const status = document.getElementById('announcement-status').value;
  const today = new Date().toISOString().split('T')[0];
  
  if (id) {
    const a = (db.announcements || []).find(item => item.id === id);
    if (a) {
      a.judul = judul; a.tipe = tipe; a.mediaUrl = mediaUrl; a.isi = isi; a.status = status;
      showToast('Pengumuman berhasil diperbarui.', 'success');
    }
  } else {
    db.announcements.push({
      id: `ann-${Date.now()}`,
      judul, tipe, mediaUrl, isi, tanggal: today, status,
      dibuatOleh: currentUser ? currentUser.nama : 'Admin'
    });
    showToast('Pengumuman baru berhasil diterbitkan.', 'success');
  }

  saveDatabase();
  closeModal('modal-announcement');
  renderAnnouncements();
}

function confirmDeleteAnnouncement(id) {
  const a = (db.announcements || []).find(item => item.id === id);
  if (!a) return;
  pendingDeleteAction = () => {
    db.announcements = (db.announcements || []).filter(item => item.id !== id);
    saveDatabase();
    renderAnnouncements();
    showToast('Pengumuman telah dihapus.', 'info');
  };
  document.getElementById('confirm-message').textContent = `Apakah Anda yakin ingin menghapus pengumuman "${a.judul}"?`;
  openModal('modal-confirm');
}

/* ==========================================================================
   8. UTILITIES (CHARTS, MODALS, TOASTS)
   ========================================================================== */

function getStatusBadge(status) {
  if (status === 'Lancar') return `<span class="badge badge-lancar"><i class="fa-solid fa-check"></i> Lancar</span>`;
  if (status === 'Cukup Lancar') return `<span class="badge badge-cukup"><i class="fa-solid fa-triangle-exclamation"></i> Cukup Lancar</span>`;
  return `<span class="badge badge-ulang"><i class="fa-solid fa-rotate-left"></i> Perlu Diulang</span>`;
 }

function renderChart(canvasId, type, data, options = {}) {
  if (typeof Chart === 'undefined') return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  if (typeof Chart.getChart === 'function') {
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
  } 

  if (activeCharts[canvasId]) {
    try { activeCharts[canvasId].destroy(); } catch (e) {}
    delete activeCharts[canvasId];
  }

  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } } 
  };

  try {
    activeCharts[canvasId] = new Chart(canvas, {
      type, data, options: { ...defaultOptions, ...options }
    });
  } catch (err) {
    console.error(`Chart.js error rendering on #${canvasId}:`, err);
  }
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-xmark';
  if (type === 'warning') icon = 'fa-triangle-exclamation';

  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(50px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
 }

// Execution Trigger
document.addEventListener('DOMContentLoaded', () => {
  const btnConfirm = document.getElementById('btn-confirm-action');
  if (btnConfirm) {
    btnConfirm.addEventListener('click', () => {
      if (pendingDeleteAction) {
        pendingDeleteAction();
        pendingDeleteAction = null;
      }
      closeModal('modal-confirm');
    });
  } 
  
  initDatabase(); // Initialize the database with seed data if it's empty
  checkSession(); // Check for an active session and route the user accordingly
});

function renderGuruStatistik() {
  const myRecords = getGuruMyRecords(); // Get records specific to the logged-in guru

  // Status Quality Breakdown
  const lancar = myRecords.filter(r => r.status === 'Lancar').length;
  const cukup = myRecords.filter(r => r.status === 'Cukup Lancar').length;
  const ulang = myRecords.filter(r => r.status === 'Perlu Diulang').length;

  renderChart('chart-guru-kualitas', 'doughnut', {
    labels: ['Lancar', 'Cukup Lancar', 'Perlu Diulang'],
    datasets: [{
      data: [lancar, cukup, ulang],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
    }]
  });

  // Records by Student Class
  const classCounts = [1, 2, 3, 4, 5, 6].map(cls => myRecords.filter(r => String(r.kelas) === String(cls)).length);
  renderChart('chart-guru-perkelas', 'bar', {
    labels: ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'],
    datasets: [{
      label: 'Setoran per Kelas (Inputan Anda)',
      data: classCounts,
      backgroundColor: '#6d28d9'
    }]
  });

  // Students Summary Table for this Guru
  const tbody = document.getElementById('table-guru-stat-students');
  if (!tbody) return;
  tbody.innerHTML = '';

  const studentIds = [...new Set(myRecords.map(r => r.studentId))];

  if (!studentIds.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted p-4">Belum ada santri yang disetor ke Anda.</td></tr>`;
    return;
  }

  studentIds.forEach(sid => {
    const student = (db.students || []).find(s => s.id === sid);
    if (!student) return;

    const sRecords = myRecords.filter(r => r.studentId === sid);
    const totalSetoran = sRecords.length;
    const lancarCount = sRecords.filter(r => r.status === 'Lancar').length;
    // const avgScore = totalSetoran > 0 ? Math.round(sRecords.reduce((acc, curr) => acc + (curr.nilai || 0), 0) / totalSetoran) : 0; // Nilai removed
    const lastRecord = [...sRecords].sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''))[0];

    tbody.innerHTML += `
      <tr>
        <td><strong>${student.nama}</strong></td>
        <td><span class="badge badge-purple">Kelas ${student.kelas || '-'}</span></td>
        <td>${totalSetoran} kali</td>
        <td><span class="badge badge-lancar">${lancarCount} Lancar</span></td>        
        <td>Surah ${lastRecord ? lastRecord.surah : '-'} (${lastRecord ? lastRecord.tanggal : '-'})</td>
      </tr>
    `;
  });
}

function exportExcelGuruSetoran() {
  if (typeof XLSX === 'undefined') {
    showToast('Library SheetJS belum siap.', 'error');
    return;
  }

  const myRecords = getGuruMyRecords();

  if (!myRecords.length) {
    showToast('Tidak ada data setoran milik Anda untuk diexport.', 'warning');
    return;
  }

  const data = myRecords.map((r, idx) => {
    const student = (db.students || []).find(s => s.id === r.studentId) || { nama: '-' };
    return {
      No: idx + 1,
      Tanggal: r.tanggal || '',
      'Nama Murid': student.nama,
      Kelas: `Kelas ${r.kelas || '-'}`,
      Surah: r.surah || '',
      'Ayat Dari': r.ayatDari || 1,
      'Ayat Sampai': r.ayatSampai || 1,
      Juz: r.juz || 30,
      // Nilai: r.nilai || 0, // Nilai removed
      Status: r.status || '',
      Catatan: r.catatan || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Setoran Guru");
  const teacherName = currentUser && currentUser.nama ? currentUser.nama.replace(/[^a-zA-Z0-9]/g, '_') : 'Guru';
  XLSX.writeFile(wb, `Rekap_Setoran_${teacherName}.xlsx`);
  showToast('File Excel Rekap Setoran Saya berhasil didownload.', 'success');
}


/* ==========================================================================
   6. ORANG TUA CONTROLLER
   ========================================================================== */

function getParentChild() {
  if (!currentUser || currentUser.role !== 'parent') return null;
  return (db.students || []).find(s => s.id === currentUser.studentId);
}

function renderParentDashboard() {
  const child = getParentChild();
  if (!child) return;

  const guruWali = (db.users || []).find(u => u.id === child.guruId) || { nama: '-' };

  const nameElem = document.getElementById('parent-child-name');
  const badgeElem = document.getElementById('parent-child-kelas-badge');
  const ortuElem = document.getElementById('parent-child-ortu');
  const guruElem = document.getElementById('parent-child-guru');

  if (nameElem) nameElem.textContent = child.nama || '-';
  if (badgeElem) badgeElem.textContent = `Kelas ${child.kelas || '-'}`;
  if (ortuElem) ortuElem.textContent = child.orangTua || '-';
  if (guruElem) guruElem.textContent = guruWali.nama;

  // Records for this child across all teachers
  const records = (db.tahfidz_records || [])
    .filter(r => r.studentId === child.id)
    .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));

  const statTotal = document.getElementById('parent-stat-total-setoran');
  const statSurah = document.getElementById('parent-stat-surah-terakhir');
  const statAyat = document.getElementById('parent-stat-ayat-terakhir');
  const statAvg = document.getElementById('parent-stat-avg-score');

  if (statTotal) statTotal.textContent = records.length;
  
  if (records.length > 0) {
    const latest = records[0];
    if (statSurah) statSurah.textContent = `Surah ${latest.surah || '-'}`;
    if (statAyat) statAyat.textContent = `Ayat ${latest.ayatDari || 1} - ${latest.ayatSampai || 1} (Juz ${latest.juz || 30})`;    
  } else {
    if (statSurah) statSurah.textContent = '-';
    if (statAyat) statAyat.textContent = 'Belum ada setoran';    
  }

  // Setoran History Table
  const tbody = document.getElementById('table-parent-setoran-history');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!records.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted p-4">Belum ada riwayat setoran hafalan untuk ${child.nama}.</td></tr>`;
    return;
  }

  records.forEach(r => {
    const guru = (db.users || []).find(u => u.id === r.guruId) || { nama: '-' };
    tbody.innerHTML += `
      <tr>
        <td>${r.tanggal || '-'}</td>
        <td><strong>Surah ${r.surah || '-'}</strong></td>
        <td>Ayat ${r.ayatDari || 1} - ${r.ayatSampai || 1}</td>
        <td>${getStatusBadge(r.status)}</td>
        <td><span class="badge badge-gold">${guru.nama}</span></td>
        <td><small class="text-muted">${r.catatan || '-'}</small></td>
      </tr>
    `;
  });
}

function renderParentStatistik() {
  const child = getParentChild();
  if (!child) return;

  const records = (db.tahfidz_records || [])
    .filter(r => r.studentId === child.id)
    .sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')); 

  // Progress timeline (date vs score) - REMOVED as 'nilai' is removed

  // Quality Pie Chart
  const lancar = records.filter(r => r.status === 'Lancar').length;
  const cukup = records.filter(r => r.status === 'Cukup Lancar').length;
  const ulang = records.filter(r => r.status === 'Perlu Diulang').length;

  renderChart('chart-parent-kualitas', 'pie', {
    labels: ['Lancar', 'Cukup Lancar', 'Perlu Diulang'],
    datasets: [{
      data: [lancar, cukup, ulang],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
    }]
  });

  // Class Restricted Comparison Stats
  const classStudents = (db.students || []).filter(s => String(s.kelas) === String(child.kelas));
  const classRecords = (db.tahfidz_records || []).filter(r => String(r.kelas) === String(child.kelas));

  const totalClassRecords = classRecords.length;
  const avgClassSetoranPerStudent = classStudents.length ? (totalClassRecords / classStudents.length).toFixed(1) : 0; 

  document.getElementById('comp-anak-total').textContent = records.length;
  document.getElementById('comp-kelas-avg').textContent = `${avgClassSetoranPerStudent} setoran`;
}


/* ==========================================================================
   7. ANNOUNCEMENTS CONTROLLER
   ========================================================================== */

function renderAnnouncements() {
  const container = document.getElementById('announcement-cards-container');
  if (!container) return;
  container.innerHTML = '';

  const adminAction = document.getElementById('admin-announcement-action');
  if (adminAction) {
    if (currentUser && currentUser.role === 'admin') {
      adminAction.classList.remove('hidden');
    } else {
      adminAction.classList.add('hidden');
    }
  }

  const activeAnnouncements = (db.announcements || []).filter(a => a.status === 'aktif' || (currentUser && currentUser.role === 'admin'));

  if (activeAnnouncements.length === 0) {
    container.innerHTML = `<div class="card card-body text-center text-muted p-5">Belum ada pengumuman atau berita sekolah.</div>`;
    return;
  }

  activeAnnouncements.forEach(a => {
    let mediaHTML = '';
    if (a.tipe === 'image' && a.mediaUrl) {
      mediaHTML = `<div class="announcement-media"><img src="${a.mediaUrl}" alt="${a.judul || 'Berita'}"></div>`;
    } else if (a.tipe === 'video' && a.mediaUrl) {
      const embedUrl = formatYouTubeEmbed(a.mediaUrl);
      mediaHTML = `<div class="announcement-media"><iframe src="${embedUrl}" allowfullscreen></iframe></div>`;
    }

    const adminButtons = currentUser && currentUser.role === 'admin' ? `
      <div class="announcement-admin-btns">
        <button class="btn btn-sm btn-outline" onclick="editAnnouncement('${a.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn btn-sm btn-danger" onclick="confirmDeleteAnnouncement('${a.id}')"><i class="fa-solid fa-trash"></i> Hapus</button>
      </div>
    ` : '';

    container.innerHTML += `
      <div class="announcement-card">
        ${mediaHTML}
        <div class="announcement-content">
          <div class="announcement-meta">
            <span><i class="fa-solid fa-calendar"></i> ${a.tanggal || '-'}</span>
            <span class="badge ${a.status === 'aktif' ? 'badge-lancar' : 'badge-ulang'}">${(a.status || 'aktif').toUpperCase()}</span>
          </div>
          <h3 class="announcement-title">${a.judul || 'Pengumuman'}</h3>
          <p class="announcement-text">${a.isi || ''}</p>
          <div class="announcement-footer">
            <small class="text-muted">Oleh: ${a.dibuatOleh || 'Admin'}</small>
            ${adminButtons}
          </div>
        </div>
      </div>
    `;
  });
}

function formatYouTubeEmbed(url) {
  if (!url) return '';
  if (url.includes('youtube.com/embed/')) return url;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

function openAddAnnouncementModal() {
  document.getElementById('modal-announcement-title').textContent = 'Tambah Pengumuman Baru';
  document.getElementById('form-announcement').reset();
  document.getElementById('announcement-id').value = '';
  handleAnnouncementTypeChange('text');
  openModal('modal-announcement');
}

function handleAnnouncementTypeChange(val) {
  const group = document.getElementById('group-media-url');
  const label = document.getElementById('label-media-url');
  const input = document.getElementById('announcement-media-url');

  if (!group || !label || !input) return;

  if (val === 'text') {
    group.classList.add('hidden');
    input.required = false;
  } else if (val === 'image') {
    group.classList.remove('hidden');
    label.textContent = 'URL Gambar (https://...)';
    input.placeholder = 'https://images.unsplash.com/...';
    input.required = true;
  } else if (val === 'video') {
    group.classList.remove('hidden');
    label.textContent = 'Link Video YouTube (https://...)';
    input.placeholder = 'https://www.youtube.com/watch?v=...';
    input.required = true;
  }
}

function editAnnouncement(id) {
  const a = (db.announcements || []).find(item => item.id === id);
  if (!a) return;
  document.getElementById('modal-announcement-title').textContent = 'Edit Pengumuman';
  document.getElementById('announcement-id').value = a.id;
  document.getElementById('announcement-judul').value = a.judul || '';
  document.getElementById('announcement-tipe').value = a.tipe || 'text';
  handleAnnouncementTypeChange(a.tipe || 'text');
  document.getElementById('announcement-media-url').value = a.mediaUrl || '';
  document.getElementById('announcement-isi').value = a.isi || '';
  document.getElementById('announcement-status').value = a.status || 'aktif';
  openModal('modal-announcement'); 
}

function handleSaveAnnouncement(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('announcement-id').value;
  const judul = (document.getElementById('announcement-judul').value || '').trim();
  const tipe = document.getElementById('announcement-tipe').value;
  const mediaUrl = (document.getElementById('announcement-media-url').value || '').trim();
  const isi = (document.getElementById('announcement-isi').value || '').trim();
  const status = document.getElementById('announcement-status').value;

  const today = new Date().toISOString().split('T')[0];

  if (id) {
    const a = (db.announcements || []).find(item => item.id === id);
    if (a) {
      a.judul = judul;
      a.tipe = tipe;
      a.mediaUrl = mediaUrl;
      a.isi = isi;
      a.status = status;
      showToast('Pengumuman berhasil diperbarui.', 'success');
    }
  } else {
    db.announcements.push({
      id: `ann-${Date.now()}`,
      judul,
      tipe,
      mediaUrl,
      isi,
      tanggal: today,
      status,
      dibuatOleh: currentUser ? currentUser.nama : 'Admin'
    });
    showToast('Pengumuman baru berhasil diterbitkan.', 'success');
  }

  saveDatabase();
  closeModal('modal-announcement');
  renderAnnouncements();
 }

function confirmDeleteAnnouncement(id) {
  const a = (db.announcements || []).find(item => item.id === id);
  if (!a) return;
  pendingDeleteAction = () => {
    db.announcements = (db.announcements || []).filter(item => item.id !== id);
    saveDatabase();
    renderAnnouncements();
    showToast('Pengumuman telah dihapus.', 'info');
  };
  document.getElementById('confirm-message').textContent = `Apakah Anda yakin ingin menghapus pengumuman "${a.judul}"?`;
  openModal('modal-confirm');
}


/* ==========================================================================
   8. UTILITIES (CHARTS, MODALS, TOASTS)
   ========================================================================== */

function getStatusBadge(status) {
  if (status === 'Lancar') return `<span class="badge badge-lancar"><i class="fa-solid fa-check"></i> Lancar</span>`;
  if (status === 'Cukup Lancar') return `<span class="badge badge-cukup"><i class="fa-solid fa-triangle-exclamation"></i> Cukup Lancar</span>`;
  return `<span class="badge badge-ulang"><i class="fa-solid fa-rotate-left"></i> Perlu Diulang</span>`;
}

// BUG 3 FIX: Safe Chart cleanup & initialization
function renderChart(canvasId, type, data, options = {}) {
  if (typeof Chart === 'undefined') return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Cleanup chart instance using Chart.getChart or activeCharts map
  if (typeof Chart.getChart === 'function') {
    const existing = Chart.getChart(canvas);
    if (existing) {
      existing.destroy();
    }
  }

  if (activeCharts[canvasId]) {
    try {
      activeCharts[canvasId].destroy();
    } catch (e) {}
    delete activeCharts[canvasId];
  }

  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' }
    }
  };

  try {
    activeCharts[canvasId] = new Chart(canvas, {
      type,
      data,
      options: { ...defaultOptions, ...options }
    });
  } catch (err) {
    console.error(`Chart.js error rendering on #${canvasId}:`, err);
  }
}
 
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}
 
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-xmark';
  if (type === 'warning') icon = 'fa-triangle-exclamation'; 

  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(50px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Global Confirm Delete Action Execution
document.addEventListener('DOMContentLoaded', () => {
  const btnConfirm = document.getElementById('btn-confirm-action');
  if (btnConfirm) {
    btnConfirm.addEventListener('click', () => {
      if (pendingDeleteAction) {
        pendingDeleteAction();
        pendingDeleteAction = null;
      }
      closeModal('modal-confirm');
    });
  }
  
  initDatabase();
  checkSession();
});
