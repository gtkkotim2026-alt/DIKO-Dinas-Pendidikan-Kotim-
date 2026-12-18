'use strict';
/* SIM Disdik — frontend. Semua data diambil dari Google Apps Script (lihat Code.gs). */
const CFG = window.APP_CONFIG || {};
const S = { token: null, user: null, schema: {}, refs: [] };
let V = null, MAP = null, busy = 0;

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ROLE = { superadmin: 'Super Admin', admin_dinas: 'Admin Dinas', pimpinan: 'Pimpinan', guru: 'Guru', sekolah: 'Sekolah', admin_pembinaan: 'Admin Pembinaan', admin_mediasi: 'Admin Mediasi', admin_mutasi: 'Admin Mutasi' };
const RO = () => !!S.user && S.user.role === 'pimpinan';   // Pimpinan: hanya lihat
const READ_OK = new Set(['bootstrap','login','logout','changePassword','requestOtp','resetPassword','list','listSK','refs','analisis','userStats','listPeriode','listPengawas','listWilayah','profilSekolah','listRiwayatGuru','getPenandatangan','mutasiBerkasList','mutasiBerkasFile','pdList','pdFile','mdList','mdFile','mdDetail','mdFotoFile','cari']);
const isAdm = () => !!S.user && ['superadmin', 'admin_dinas'].includes(S.user.role);
const COL = { TK: '#f79009', SD: '#1b5fc4', SMP: '#12805c' };
const MENU = [
  { g: 'Utama', items: [
    { id: 'dashboard', t: 'Dashboard', ico: '📊' },
    { id: 'statistik_user', t: 'Statistik Pengguna', ico: '📈' }
  ]},
  { g: 'Data Kepegawaian', items: [
    { id: 'pegawai', t: 'Pegawai Disdik', ico: '👥' },
    { id: 'guru', t: 'Data Guru', ico: '👨‍🏫' },
    { id: 'update_data', t: 'Update Data Guru & Pegawai', ico: '⬇️' },
    { id: 'riwayat_guru', t: 'Riwayat Perubahan Guru', ico: '📜' },
    { id: 'sinkron_dapodik', t: 'Sinkronisasi Dapodik', ico: '🔄' },
    { id: 'kepsek', t: 'Data Kepala Sekolah', ico: '👨‍💼' }
  ]},
  { g: 'Satuan Pendidikan', items: [
    { id: 'sekolah', t: 'Data Sekolah', ico: '🏫' },
    { id: 'lokasi', t: 'Lokasi Sekolah', ico: '📍' },
    { id: 'rombel', t: 'Data Rombel', ico: '📚' },
    { id: 'kebutuhan', t: 'Kebutuhan Guru', ico: '📋' }
  ]},
  { g: 'Layanan & Proses', items: [
    { id: 'mutasi', t: 'Mutasi', ico: '🔄' },
    { id: 'mediasi', t: 'Mediasi Perceraian', ico: '⚖️' },
    { id: 'disiplin', t: 'Pembinaan Disiplin', ico: '📝' }
  ]},
  { g: 'Manajemen SK', items: [
    { id: 'sk_pemberhentian', t: 'SK Pemberhentian', ico: '📄' },
    { id: 'sk_mutasi', t: 'SK Mutasi', ico: '🔄' },
    { id: 'sk_definitif', t: 'SK Kepala Sekolah Definitif', ico: '🏆' },
    { id: 'sk_plt', t: 'SK Plt Kepala Sekolah', ico: '⭐' }
  ]},
  { g: 'Manajemen Kepala Sekolah', items: [
    { id: 'periode_kepsek', t: 'Periode Kepala Sekolah', ico: '📅' }
  ]},
  { g: 'Manajemen Pengawas', items: [
    { id: 'pengawas', t: 'Data Pengawas Sekolah', ico: '👨‍🏫' },
    { id: 'wilayah_binaan', t: 'Wilayah Binaan Pengawas SMP', ico: '🗺️' },
    { id: 'wilayah_binaan_sd', t: 'Wilayah Binaan Pengawas SD', ico: '🗺️' },
    { id: 'wilayah_binaan_paud', t: 'Wilayah Binaan Pengawas PAUD dan PNF', ico: '🗺️' }
  ]},
  { g: 'Administrasi', items: [
    { id: 'pendaftaran', t: 'Pendaftaran Sekolah', ico: '📄' },
    { id: 'penandatangan', t: 'Penandatangan Dokumen', ico: '✍️' },
    { id: 'users', t: 'Pengguna', ico: '👤' }
  ]},
  { g: 'Modul', items: [
    { id: 'modul_pembinaan', t: 'Modul Pembinaan', ico: '🛡️' },
    { id: 'modul_mediasi', t: 'Modul Mediasi', ico: '⚖️' },
    { id: 'modul_mutasi', t: 'Modul Mutasi', ico: '🔄' },
    { id: 'portal_sekolah', t: 'Modul Sekolah', ico: '🏫' }
  ]},
  { id: 'tentang', t: 'Tentang Pengembang', ico: '👨‍💻' }
];
const REG = [
  { k: 'npsn', l: 'NPSN (8 karakter)', r: 1 }, { k: 'nama', l: 'Nama Sekolah', r: 1 },
  { k: 'jenjang', l: 'Jenjang', t: 'select', o: ['TK', 'SD', 'SMP'], r: 1 },
  { k: 'status_sekolah', l: 'Status Sekolah', t: 'select', o: ['Negeri', 'Swasta'], r: 1 },
  { k: 'alamat', l: 'Alamat', t: 'textarea', r: 1, full: 1 }, { k: 'kecamatan', l: 'Kecamatan', r: 1 },
  { k: 'no_hp', l: 'No. HP', t: 'tel', r: 1 },
  { k: 'lat', l: 'Latitude (opsional)', t: 'number' }, { k: 'lng', l: 'Longitude (opsional)', t: 'number' },
  { k: 'nama_kepsek', l: 'Nama Kepala Sekolah', r: 1 }, { k: 'nip_kepsek', l: 'NIP Kepala Sekolah' },
  { k: 'email', l: 'Email (opsional)', full: 1 }
];

/* ---------- util ---------- */
function toast(msg, type) {
  const d = document.createElement('div');
  d.textContent = msg; if (type) d.className = type;
  $('#toast').appendChild(d); setTimeout(() => d.remove(), 3500);
}
function setBusy(n) { 
  busy += n; 
  $('#bar').style.display = busy > 0 ? 'block' : 'none';
  const ld = $('#loader');
  if (ld) ld.classList.toggle('show', busy > 0);
}
const _cache = new Map();
const CACHE_TTL = 180000; // 90 detik

async function api(action, payload = {}, skipCache = false) {
  if (!CFG.API_URL || CFG.API_URL.indexOf('GANTI') >= 0) throw new Error('API_URL belum diisi di config.js');
  if (RO() && !READ_OK.has(action)) throw new Error('Akun Pimpinan hanya dapat melihat data.');

  // Cache hanya untuk aksi list yang aman
  const cacheable = (action === 'list' || action === 'listSK' || action === 'refs');
  const key = cacheable ? action + ':' + JSON.stringify(payload) : null;
  if (key && !skipCache && _cache.has(key)) {
    const c = _cache.get(key);
    if (Date.now() - c.t < CACHE_TTL) return c.data;
  }

  setBusy(1);
  try {
    let res;
    try {
      res = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, token: S.token }, payload)) });
    } catch (e) { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi & URL Web App.'); }
    const j = await res.json();
    if (!j.ok) { if (j.expired) doLogout(true); throw new Error(j.error || 'Terjadi kesalahan'); }
    if (key) _cache.set(key, { t: Date.now(), data: j });
    return j;
  } finally { setBusy(-1); }
}

function clearCache() { _cache.clear(); }
const fmtDate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : v; };
const refName = npsn => { const s = S.refs.find(x => x.npsn === npsn); return s ? s.nama : (npsn || ''); };
function bcls(v) {
  if (['Disetujui', 'Ditetapkan', 'Selesai', 'Rukun', 'Ya', 'Definitif', 'Ringan'].includes(v)) return 'ok';
  if (['Menunggu', 'Diusulkan', 'Proses', 'Diproses', 'Diverifikasi', 'Dipantau', 'Plt', 'Sedang'].includes(v)) return 'wr';
  if (['Ditolak', 'Berat', 'Tidak', 'Lanjut Izin Cerai'].includes(v)) return 'er';
  return '';
}
function cell(f, v) {
  if (v === '' || v == null) return '<span class="mu">–</span>';
  if (f.t === 'ref') return esc(refName(v));
  if (f.t === 'date') return esc(fmtDate(v));
  if (f.t === 'select') return `<span class="badge ${bcls(v)}">${esc(v)}</span>`;
  return esc(v);
}
function modal(title, body, onSubmit, opt = {}) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<form class="box" novalidate><div class="mh"><b>${esc(title)}</b><button type="button" class="x" aria-label="Tutup">×</button></div><div class="mb">${body}</div><div class="merr" hidden></div><div class="mf"><button type="button" class="btn sec" data-c>${opt.cancel || 'Batal'}</button><button class="btn">${esc(opt.ok || 'Simpan')}</button></div></form>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  $('.x', m).onclick = close; $('[data-c]', m).onclick = close;
  $('form', m).onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const b = $('.mf .btn:not(.sec)', m); b.disabled = true;
    try { await onSubmit(m); close(); }
    catch (er) { const x = $('.merr', m); x.hidden = false; x.textContent = er.message; b.disabled = false; }
  };
  return m;
}
function inputHTML(f, val, req) {
  const id = 'f_' + f.k, rq = req ? ' required' : '', v = val == null ? '' : val;
  if (f.k === 'foto') {
    return `<input id="${id}_file" type="file" accept="image/*" onchange="previewFoto(this,'prev_${id}')"><input id="${id}" type="hidden" value="${esc(v)}"><div id="prev_${id}" style="margin-top:6px">${v ? `<img src="${esc(v)}" style="width:60px;height:60px;border-radius:50%;object-fit:cover">` : ''}</div>`;
  }
  if (f.t === 'textarea') return `<textarea id="${id}" rows="3"${rq}>${esc(v)}</textarea>`;
  if (f.t === 'select') return `<select id="${id}"${rq}><option value="">— pilih —</option>${f.o.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (f.t === 'ref') return `<select id="${id}"${rq}><option value="">— pilih sekolah —</option>${S.refs.map(s => `<option value="${esc(s.npsn)}"${s.npsn === v ? ' selected' : ''}>${esc(s.nama)} (${esc(s.jenjang)}) · ${esc(s.npsn)}</option>`).join('')}</select>`;
  const type = { number: 'number', date: 'date', tel: 'tel', password: 'password' }[f.t] || 'text';
  return `<input id="${id}" type="${type}"${f.t === 'number' ? ' step="any"' : ''}${f.t === 'password' ? ' data-pw autocomplete="new-password"' : ''} value="${esc(v)}"${rq}>`;
}
function previewFoto(inp, prevId) {
  const f = inp.files[0]; if (!f) return;
  const img = new Image();
  const reader = new FileReader();
  reader.onload = async e => { img.src = e.target.result; };
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const max = 200;
    let w = img.width, h = img.height;
    if (w > h) { if (w > max) { h *= max / w; w = max; } }
    else { if (h > max) { w *= max / h; h = max; } }
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const data = canvas.toDataURL('image/jpeg', 0.7);
    $('#' + prevId).innerHTML = `<img src="${data}" style="width:60px;height:60px;border-radius:50%;object-fit:cover">`;
    const hid = inp.id.replace('_file', '');
    $('#' + hid).value = data;
  };
  reader.readAsDataURL(f);
}
function fieldWrap(f, val, req) {
  return `<div id="w_${f.k}" class="${f.t === 'textarea' || f.full ? 'full' : ''}"><label for="f_${f.k}">${esc(f.l)}${req ? ' <i>*</i>' : ''}</label>${inputHTML(f, val, req)}</div>`;
}
function geoBtn() {
  return `<div class="full"><button type="button" class="btn sec sm" id="geo">Gunakan lokasi saya saat ini</button> <span class="mu">atau salin koordinat dari Google Maps (klik kanan pada titik sekolah).</span></div>`;
}
function bindGeo(root) {
  const b = $('#geo', root); if (!b) return;
  b.onclick = () => {
    if (!navigator.geolocation) return toast('Browser tidak mendukung lokasi', 'er');
    navigator.geolocation.getCurrentPosition(p => {
      $('#f_lat', root).value = p.coords.latitude.toFixed(6); $('#f_lng', root).value = p.coords.longitude.toFixed(6);
    }, () => toast('Tidak dapat mengambil lokasi', 'er'), { enableHighAccuracy: true, timeout: 15000 });
  };
}

const SHOWPW = '<label style="font-weight:400;display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-show style="width:auto"> Tampilkan password</label>';
function bindShow(root) {
  const c = $('[data-show]', root); if (!c) return;
  c.onchange = () => $$('[data-pw]', root).forEach(i => { i.type = c.checked ? 'text' : 'password'; });
}

/* ---------- login / daftar ---------- */
function showLogin() {
  S.token = null; S.user = null;
  $('#root').innerHTML = `<div class="auth-modern">
    <div class="auth-left">
      <div class="auth-illustration">
        <div class="logo-big">DIKO</div>
        <p>Sistem Informasi Terintegrasi<br>Tata Kelola Guru & Tenaga Kependidikan</p>
        <p style="margin-top:24px;font-size:13px;opacity:.85">Powered by <strong>Hadvhy Art</strong></p>
      </div>
    </div>
    <div class="auth-right">
      <div class="card authbox">
        <h2>Login</h2>
        <div class="mu">Masukkan username dan password</div>
        <div class="tabs"><button class="on" data-t="l">Masuk</button><button data-t="r">Daftar Sekolah</button><button data-t="g">Daftar Guru</button></div>
        <div id="ab"></div>
      </div>
    </div>
  </div>`;
  $$('.tabs button').forEach(b => b.onclick = () => {
    $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.t === 'l') authLogin();
    else if (b.dataset.t === 'r') authReg();
    else authGuru();
  });
  authLogin();
}
function authLogin(info) {
  $('#ab').innerHTML = `${info ? `<div class="msg ok">${esc(info)}</div>` : ''}<form id="lf"><div class="fg">
    <div class="full"><label>Username</label><input id="lu" autocomplete="username" required></div>
    <div class="full"><label>Password</label><input id="lp" type="password" data-pw autocomplete="current-password" required>${SHOWPW}</div></div>
    <div id="le" class="msg" hidden></div><p><button class="btn" style="width:100%">Masuk</button></p>
    <p style="text-align:center"><a href="#" id="fp">Lupa password?</a></p>
    <p class="mu">Sekolah baru? Gunakan tab <b>Daftar Sekolah</b>. Setelah disetujui admin, login memakai NPSN sebagai username.</p></form>`;
  bindShow($('#lf'));
  $('#fp').onclick = e => { e.preventDefault(); authForgot($('#lu').value); };
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const b = $('#lf .btn'); b.disabled = true; $('#le').hidden = true;
    try { const r = await api('login', { username: $('#lu').value, password: $('#lp').value }); S.token = r.token; sessionStorage.setItem('tk', r.token); clearCache(); init(r); }
    catch (er) { $('#le').hidden = false; $('#le').textContent = er.message; b.disabled = false; }
  };
}
function authReg() {
  $('#ab').innerHTML = `<form id="rf" novalidate><div class="fg">${REG.map(f => fieldWrap(f, '', f.r)).join('')}${geoBtn()}
    <div><label for="f_pw">Password <i>*</i></label><input id="f_pw" type="password" data-pw minlength="8" autocomplete="new-password" required></div>
    <div><label for="f_pw2">Ulangi Password <i>*</i></label><input id="f_pw2" type="password" data-pw minlength="8" autocomplete="new-password" required></div><div class="full">${SHOWPW}</div>
    <div class="hp" aria-hidden="true"><input id="f_website" tabindex="-1" autocomplete="off"></div></div>
    <div id="re" class="msg" hidden></div><p><button class="btn" style="width:100%">Kirim Pendaftaran</button></p>
    <p class="mu">Username login = NPSN. Akun aktif setelah diverifikasi admin Disdik.</p></form>`;
  bindGeo($('#rf')); bindShow($('#rf'));
  $('#rf').onsubmit = async e => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    const re = $('#re'); re.hidden = true;
    if ($('#f_pw').value !== $('#f_pw2').value) { re.hidden = false; re.textContent = 'Konfirmasi password tidak sama'; return; }
    const data = { password: $('#f_pw').value, website: $('#f_website').value }; REG.forEach(x => data[x.k] = $('#f_' + x.k).value);
    const b = $('.btn', f); b.disabled = true;
    try { await api('register', { data }); $$('.tabs button')[0].click(); authLogin('Pendaftaran terkirim. Tunggu verifikasi admin, lalu masuk dengan NPSN sebagai username.'); }
    catch (er) { re.hidden = false; re.textContent = er.message; b.disabled = false; }
  };
}
function authGuru() {
  $('#ab').innerHTML = `<form id="gf" novalidate>
    <p class="mu">Pendaftaran akun Guru. Masukkan NIP, tanggal lahir, dan email. NIP dan tanggal lahir harus sama dengan Data Guru (Dapodik) di sistem.</p>
    <div class="fg">
      <div class="full"><label>NIP <i>*</i></label><input id="g_nip" required pattern="[0-9]{8,18}" placeholder="NIP (angka)"></div>
      <div class="full"><label>Tanggal Lahir <i>*</i></label><input id="g_tl" type="date" required></div>
      <div class="full"><label>Email <i>*</i></label><input id="g_email" type="email" required></div>
      <div class="full"><label>Foto Profil (opsional)</label><input id="g_foto" type="file" accept="image/*"></div>
      <div><label>Password <i>*</i></label><input id="g_pw" type="password" data-pw minlength="8" required></div>
      <div><label>Ulangi Password <i>*</i></label><input id="g_pw2" type="password" data-pw minlength="8" required></div>
    </div>
    <div id="ge" class="msg" hidden></div>
    <p><button class="btn" style="width:100%">Daftar sebagai Guru</button></p>
  </form>`;
  bindShow($('#gf'));
  $('#gf').onsubmit = async e => {
    e.preventDefault();
    const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    const ge = $('#ge'); ge.hidden = true;
    if ($('#g_pw').value !== $('#g_pw2').value) { ge.hidden = false; ge.textContent = 'Password tidak sama'; return; }
    const b = $('.btn', f); b.disabled = true;
    try {
      const r = await api('registerGuru', { nip: $('#g_nip').value, tanggal_lahir: $('#g_tl').value, email: $('#g_email').value, password: $('#g_pw').value });
      $$('.tabs button')[0].click();
      authLogin(r.pesan || 'Pendaftaran guru berhasil. Login dengan NIP sebagai username.');
    } catch (er) { ge.hidden = false; ge.textContent = er.message; b.disabled = false; }
  };
}

function authForgot(un) {
  $('#ab').innerHTML = `<form id="ff"><p class="mu">Masukkan username Anda (untuk sekolah: NPSN). Kode OTP akan dikirim ke email yang terdaftar pada akun.</p>
    <div><label for="fu">Username</label><input id="fu" value="${esc(un || '')}" autocomplete="username" required></div>
    <div id="fe" class="msg" hidden></div><p><button class="btn" style="width:100%">Kirim Kode OTP</button></p>
    <p style="text-align:center"><a href="#" id="fb">Kembali ke login</a></p></form>`;
  $('#fb').onclick = e => { e.preventDefault(); authLogin(); };
  $('#ff').onsubmit = async e => {
    e.preventDefault(); const b = $('#ff .btn'); b.disabled = true; $('#fe').hidden = true;
    try { const r = await api('requestOtp', { username: $('#fu').value }); authReset($('#fu').value.trim().toLowerCase(), r.pesan); }
    catch (er) { const x = $('#fe'); x.hidden = false; x.textContent = er.message; b.disabled = false; }
  };
}
function authReset(un, info) {
  $('#ab').innerHTML = `<form id="rsf" novalidate><div class="msg ok">${esc(info)}</div><div class="fg">
    <div class="full"><label>Username</label><input value="${esc(un)}" disabled></div>
    <div class="full"><label for="ro">Kode OTP (6 digit)</label><input id="ro" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="one-time-code" required></div>
    <div><label for="rp1">Password baru (min. 8)</label><input id="rp1" type="password" data-pw minlength="8" autocomplete="new-password" required></div>
    <div><label for="rp2">Ulangi password baru</label><input id="rp2" type="password" data-pw minlength="8" autocomplete="new-password" required></div>
    <div class="full">${SHOWPW}</div></div><div id="rse" class="msg" hidden></div>
    <p><button class="btn" style="width:100%">Atur Password Baru</button></p>
    <p style="text-align:center"><a href="#" id="rb">Kirim ulang kode / kembali</a></p></form>`;
  bindShow($('#rsf'));
  $('#rb').onclick = e => { e.preventDefault(); authForgot(un); };
  $('#rsf').onsubmit = async e => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    const er = $('#rse'); er.hidden = true;
    if ($('#rp1').value !== $('#rp2').value) { er.hidden = false; er.textContent = 'Konfirmasi password tidak sama'; return; }
    const b = $('.btn', f); b.disabled = true;
    try { await api('resetPassword', { username: un, otp: $('#ro').value, newPassword: $('#rp1').value }); authLogin('Password berhasil diubah. Silakan masuk dengan password baru.'); }
    catch (x) { er.hidden = false; er.textContent = x.message; b.disabled = false; }
  };
}
async function doLogout(expired) {
  if (!expired && S.token) { try { await api('logout'); } catch (e) {} }
  sessionStorage.removeItem('tk'); sessionStorage.removeItem('pdtk'); sessionStorage.removeItem('pdus');
  Object.keys(sessionStorage).filter(k => k.indexOf('gr_') === 0).forEach(k => sessionStorage.removeItem(k));   // cache Modul Guru
  clearCache();
  if (MAP) { MAP.remove(); MAP = null; }
  document.body.classList.remove('nav-open');
  showLogin();
  if (expired) toast('Sesi berakhir, silakan masuk kembali', 'er');
}

/* ---------- shell ---------- */
/* admin_dinas hanya memakai modul Pembinaan Disiplin (halaman terpisah, sesi dibawa lewat sessionStorage) */
function goPembinaan(r, keep) {
  sessionStorage.setItem('pdtk', S.token || r.token || '');
  sessionStorage.setItem('pdus', JSON.stringify(r.user || {}));
  sessionStorage.setItem('pdrf', JSON.stringify(r.refs || []));
  if (keep) location.href = 'pembinaan.html'; else location.replace('pembinaan.html');
}
/* Modul Mediasi: halaman terpisah (mediasi.html), sesi dibawa lewat sessionStorage seperti modul Pembinaan */
function goMediasi(r, keep) {
  sessionStorage.setItem('pdtk', S.token || r.token || '');
  sessionStorage.setItem('pdus', JSON.stringify(r.user || {}));
  sessionStorage.setItem('pdrf', JSON.stringify(r.refs || []));
  if (keep) location.href = 'mediasi.html'; else location.replace('mediasi.html');
}
/* Modul Mutasi: halaman terpisah (mutasi.html), sesi dibawa lewat sessionStorage seperti modul Pembinaan */
function goMutasi(r, keep) {
  sessionStorage.setItem('pdtk', S.token || r.token || '');
  sessionStorage.setItem('pdus', JSON.stringify(r.user || {}));
  sessionStorage.setItem('pdrf', JSON.stringify(r.refs || []));
  if (keep) location.href = 'mutasi.html'; else location.replace('mutasi.html');
}
/* Modul Guru: halaman terpisah (guru.html). Token sudah ada di sessionStorage 'tk'; guru.html memuat sendiri datanya. */
function goGuru() { location.replace('guru.html'); }
function init(r) {
  if (r.user && r.user.role === 'guru') { goGuru(); return; }
  if (r.user && r.user.role === 'admin_pembinaan') { goPembinaan(r); return; }
  if (r.user && r.user.role === 'admin_mediasi') { goMediasi(r); return; }
  if (r.user && r.user.role === 'admin_mutasi') { goMutasi(r); return; }
  S.user = r.user; S.schema = r.schema; S.refs = r.refs;
  $('#root').innerHTML = `<div class="app"><aside id="side">
    <div class="brand">
      <div class="brand-logo">D</div>
      <div class="brand-text">
        <div class="brand-name">DIKO</div>
        <div class="brand-sub" style="font-size:9.5px;line-height:1.35;max-width:180px">Sistem Informasi Terintegrasi untuk Tata Kelola Guru dan Tenaga Kependidikan<br>Dinas Pendidikan Kabupaten Kotawaringin Timur</div>
        <div style="font-size:9px;color:#a78bfa;margin-top:6px;font-weight:600">Versi 1.93.0</div>
      </div>
    </div>
    <div style="padding:12px 14px 16px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:10px">
      <img src="${S.user.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(S.user.nama) + '&background=6366f1&color=fff&size=48'}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.2)" alt="">
      <div>
        <div style="font-weight:600;font-size:13px;color:#fff">${esc(S.user.nama)}</div>
        <div style="font-size:11px;color:#a5b4fc;display:flex;align-items:center;gap:4px"><span style="width:7px;height:7px;background:#22c55e;border-radius:50%;display:inline-block"></span> Online</div>
      </div>
    </div>
    <nav id="nav"></nav></aside>
    <div class="main"><header><button class="btn sec sm" id="burger" aria-label="Menu">☰</button><h1 id="ttl"></h1><div class="sp"></div>
    <span class="who"><img src="${S.user.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(S.user.nama) + '&background=1a56db&color=fff&size=32'}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;margin-right:8px;vertical-align:middle" alt="">${esc(S.user.nama)} <span class="badge">${ROLE[S.user.role]}</span></span>
    <button class="btn sec sm" id="pw">Ubah Password</button><button class="btn sec sm" id="out">Keluar</button></header><main id="view"></main></div></div><div id="scrim"></div>`;
  /* Menu samping: teks panjang (mis. "Wilayah Binaan Pengawas PAUD dan PNF") turun ke baris berikutnya, tidak terpotong */
  if (!document.getElementById('navwrap-css')) {
    const st = document.createElement('style'); st.id = 'navwrap-css';
    st.textContent = '#side{overflow-x:hidden}#nav a{display:flex!important;align-items:flex-start!important;height:auto!important;min-height:40px;white-space:normal!important}#nav a .nav-ico{flex:0 0 auto;margin-top:1px}#nav a .nav-label{flex:1 1 0;min-width:0;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;line-height:1.35}';
    document.head.appendChild(st);
  }
  $('#burger').onclick = () => document.body.classList.toggle('nav-open');
  $('#scrim').onclick = () => document.body.classList.remove('nav-open');
  $('#out').onclick = () => doLogout(false);
  $('#pw').onclick = openPw;
  const role = S.user.role;
  const menus = new Set(S.user.menus || []);   // dari server (matriks akses di Code.gs)
  if (menus.has('wilayah_binaan')) { menus.add('wilayah_binaan_sd'); menus.add('wilayah_binaan_paud'); }   // SD & PAUD/PNF ikut hak akses yang sama dengan Wilayah Binaan (SMP), walau Code.gs belum diperbarui
  if (role !== 'admin_mutasi' && UPD_IDS.some(k => S.schema[k])) menus.add('update_data');   // menu update manual: tampil bila peran punya akses data guru/pegawai
  if (RO()) { menus.delete('sinkron_dapodik'); menus.delete('update_data'); }
  const allowed = id => menus.has(id);
  const link = i => `<a href="#/${i.id}" data-id="${i.id}"><span class="nav-ico">${i.ico || '•'}</span><span class="nav-label">${esc(i.t)}</span></a>`;
  $('#nav').innerHTML = MENU.map(m => {
    if (m.g) { const its = m.items.filter(i => menus.has(i.id)); return its.length ? `<div class="grp">${esc(m.g)}</div>` + its.map(link).join('') : ''; }
    return menus.has(m.id) ? link(m) : '';
  }).join('');
  S.allowed = allowed;
  route();
}
async function route() {
  if (!S.user) return;
  let id = location.hash.replace('#/', '') || S.user.home || 'dashboard';
  if (!S.allowed(id)) id = S.user.home || 'dashboard';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === id));
  document.body.classList.remove('nav-open');
  if (MAP) { MAP.remove(); MAP = null; }
  try { 
    if (id === 'modul_pembinaan') { goPembinaan({ token: S.token, user: S.user, refs: S.refs }, true); return; }
    else if (id === 'dashboard') await pageDash();
    else if (id === 'tentang') await pageTentang();
    else if (id === 'disiplin') await pagePembinaan();
    else if (id === 'mediasi' && S.user.role !== 'guru') await pageMediasi();
    else if (id === 'modul_mediasi') { goMediasi({ token: S.token, user: S.user, refs: S.refs }, true); return; }
    else if (id === 'modul_mutasi') { goMutasi({ token: S.token, user: S.user, refs: S.refs }, true); return; }
    else if (id === 'portal_sekolah') await pagePortalSekolah();
    else if (id === 'lokasi') await pageLokasi();
    else if (id === 'kebutuhan') await pageKebutuhan(); else if (id === 'statistik_user') await pageStatistikUser(); else if (id === 'periode_kepsek') await pagePeriodeKepsek(); else if (id === 'pengawas') await pagePengawas(); else if (id === 'penandatangan') await pagePenandatangan(); else if (id.startsWith('wilayah_binaan')) await pageWilayahBinaan(id); else if (id === 'riwayat_guru') await pageRiwayatGuru(); else if (id === 'sinkron_dapodik') await pageSinkronDapodik(); else if (id === 'update_data') await pageUpdateData();
    else if (id.startsWith('sk_')) await pageSK(id);
    else await pageEntity(id);
  }
  catch (e) { $('#view').innerHTML = `<div class="card err">${esc(e.message)}</div>`; }
}
window.addEventListener('hashchange', route);

function openPw() {
  const m = modal('Ubah Password', `<div class="fg"><div class="full"><label>Password lama</label><input id="p0" type="password" data-pw required></div>
    <div><label>Password baru (min. 8)</label><input id="p1" type="password" data-pw minlength="8" required></div>
    <div><label>Ulangi password baru</label><input id="p2" type="password" data-pw minlength="8" required></div><div class="full">${SHOWPW}</div></div>`, async () => {
    if ($('#p1').value !== $('#p2').value) throw new Error('Konfirmasi password tidak sama');
    await api('changePassword', { oldPassword: $('#p0').value, newPassword: $('#p1').value }); toast('Password diperbarui', 'ok');
  });
  bindShow(m);
}

/* ---------- dashboard ---------- */
async function pageTentang() {
  $('#ttl').textContent = 'Tentang Pengembang';
  $('#view').innerHTML = `
    <div class="card" style="max-width:640px;margin:0 auto;padding:32px 24px;text-align:center">

      <img src="icon-512.png"
           style="display:block;margin:0 auto 12px;height:56px;width:auto;max-width:70%;object-fit:contain">

      <p class="mu" style="margin:0 auto;max-width:420px;line-height:1.5">
        Sistem Informasi Terintegrasi untuk Tata Kelola Guru dan Tenaga Kependidikan
      </p>

      <hr style="border:0;border-top:1px solid #e5e7eb;margin:24px auto;max-width:360px">

      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#667085;margin-bottom:6px">
        Pengembang
      </div>
      <div style="font-size:18px;font-weight:700;color:#101828">ABDUL HADI, S.Kom</div>
      <p style="margin:6px 0 0;font-size:14px;color:#475467">
        Powered by <strong>Hadvhy Art</strong>
      </p>

      <p style="margin:24px 0 0;font-size:12px;color:#98a2b3">
        © ${new Date().getFullYear()} Dinas Pendidikan Kabupaten Kotawaringin Timur
      </p>
    </div>`;
}

async function pageDash() {
  $('#ttl').textContent = 'Dashboard';
  $('#view').innerHTML = '<div class="card mu">Memuat rekap…</div>';
  try {
    const [sekolah, guru, rombel] = await Promise.all([
      api('list', { entity: 'sekolah' }).then(r => r.rows),
      api('list', { entity: 'guru' }).then(r => r.rows),
      api('list', { entity: 'rombel' }).then(r => r.rows)
    ]);

    const isNegeri = s => String(s.status_sekolah || '').toLowerCase().includes('negeri');
    const jenjangOk = j => ['TK', 'SD', 'SMP'].includes(j);

    const kecSet = new Set();
    sekolah.filter(s => isNegeri(s) && jenjangOk(s.jenjang)).forEach(s => kecSet.add(s.kecamatan || 'Tanpa Kecamatan'));
    const kecamatan = Array.from(kecSet).sort();

    const sekMap = {}, guruMap = {}, pdMap = {};
    kecamatan.forEach(k => {
      sekMap[k] = { TK: 0, SD: 0, SMP: 0 };
      guruMap[k] = { PNS: 0, PPPK: 0, PPPK_Paruh: 0 };
      pdMap[k] = { L: 0, P: 0 };
    });

    // 1. Sekolah Negeri
    sekolah.filter(s => isNegeri(s) && jenjangOk(s.jenjang)).forEach(s => {
      const k = s.kecamatan || 'Tanpa Kecamatan';
      if (sekMap[k]) sekMap[k][s.jenjang]++;
    });

    // 2. Guru PNS/PPPK di sekolah negeri
    const sekByNpsn = Object.fromEntries(sekolah.map(s => [s.npsn, s]));
    guru.forEach(g => {
      const st = String(g.status || '').toLowerCase();
      if (!st.includes('pns') && !st.includes('pppk')) return;
      const sek = sekByNpsn[g.npsn_sekolah];
      if (!sek || !isNegeri(sek) || !jenjangOk(sek.jenjang)) return;
      const k = sek.kecamatan || 'Tanpa Kecamatan';
      if (!guruMap[k]) return;
      if (st.includes('paruh')) guruMap[k].PPPK_Paruh++;
      else if (st.includes('pppk')) guruMap[k].PPPK++;
      else guruMap[k].PNS++;
    });

    // 3. Peserta Didik (dari rombel sekolah negeri)
    rombel.forEach(r => {
      const sek = sekByNpsn[r.npsn_sekolah];
      if (!sek || !isNegeri(sek) || !jenjangOk(sek.jenjang)) return;
      const k = sek.kecamatan || 'Tanpa Kecamatan';
      if (!pdMap[k]) return;
      const jml = Number(r.jumlah_siswa) || 0;
      // Estimasi 50:50 jika tidak ada data gender terpisah
      pdMap[k].L += Math.round(jml / 2);
      pdMap[k].P += jml - Math.round(jml / 2);
    });

    const sum = (map, key) => kecamatan.reduce((t, k) => t + (map[k][key] || 0), 0);

    let h = `<div class="dash-welcome">
      <div><div class="eyebrow">DASHBOARD</div><h2>Rekap Data Pendidikan Negeri</h2><p>Kabupaten Kotawaringin Timur</p></div>
      <div class="dash-date">${kecamatan.length} Kecamatan</div>
    </div>`;

    h += `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px">
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#1a56db">Jumlah Sekolah Negeri</h3>
        <div class="tw" style="max-height:540px"><table><thead><tr><th>Kecamatan</th><th>TK</th><th>SD</th><th>SMP</th><th>Total</th></tr></thead><tbody>
        ${kecamatan.map(k => `<tr><td>${esc(k)}</td><td>${sekMap[k].TK}</td><td>${sekMap[k].SD}</td><td>${sekMap[k].SMP}</td><td><b>${sekMap[k].TK + sekMap[k].SD + sekMap[k].SMP}</b></td></tr>`).join('')}
        <tr style="font-weight:700;background:#f1f5f9"><td>TOTAL</td><td>${sum(sekMap,'TK')}</td><td>${sum(sekMap,'SD')}</td><td>${sum(sekMap,'SMP')}</td><td>${sum(sekMap,'TK')+sum(sekMap,'SD')+sum(sekMap,'SMP')}</td></tr>
        </tbody></table></div>
      </div>
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#059669">Jumlah Guru PNS/PPPK (Negeri)</h3>
        <div class="tw" style="max-height:540px"><table><thead><tr><th>Kecamatan</th><th>PNS</th><th>PPPK</th><th>PPPK Paruh</th><th>Total</th></tr></thead><tbody>
        ${kecamatan.map(k => `<tr><td>${esc(k)}</td><td>${guruMap[k].PNS}</td><td>${guruMap[k].PPPK}</td><td>${guruMap[k].PPPK_Paruh}</td><td><b>${guruMap[k].PNS+guruMap[k].PPPK+guruMap[k].PPPK_Paruh}</b></td></tr>`).join('')}
        <tr style="font-weight:700;background:#f1f5f9"><td>TOTAL</td><td>${sum(guruMap,'PNS')}</td><td>${sum(guruMap,'PPPK')}</td><td>${sum(guruMap,'PPPK_Paruh')}</td><td>${sum(guruMap,'PNS')+sum(guruMap,'PPPK')+sum(guruMap,'PPPK_Paruh')}</td></tr>
        </tbody></table></div>
      </div>
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#d97706">Jumlah Peserta Didik (Negeri)</h3>
        <div class="tw" style="max-height:540px"><table><thead><tr><th>Kecamatan</th><th>Laki-laki</th><th>Perempuan</th><th>Total</th></tr></thead><tbody>
        ${kecamatan.map(k => `<tr><td>${esc(k)}</td><td>${pdMap[k].L}</td><td>${pdMap[k].P}</td><td><b>${pdMap[k].L + pdMap[k].P}</b></td></tr>`).join('')}
        <tr style="font-weight:700;background:#f1f5f9"><td>TOTAL</td><td>${sum(pdMap,'L')}</td><td>${sum(pdMap,'P')}</td><td>${sum(pdMap,'L')+sum(pdMap,'P')}</td></tr>
        </tbody></table></div>
      </div>
    </div>`;

    // Charts section
    h += `<div style="margin-top:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px">
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#1a56db">Grafik Sekolah Negeri</h3>
        <div style="position:relative;height:auto;min-height:280px"><canvas id="chartSekolah"></canvas></div>
      </div>
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#059669">Grafik Guru PNS/PPPK</h3>
        <div style="position:relative;height:auto;min-height:280px"><canvas id="chartGuru"></canvas></div>
      </div>
      <div class="card" style="margin:0">
        <h3 style="margin-top:0;color:#d97706">Grafik Peserta Didik</h3>
        <div style="position:relative;height:auto;min-height:280px"><canvas id="chartPD"></canvas></div>
      </div>
    </div>`;

    $('#view').innerHTML = h;

    // Load Chart.js and render
    if (typeof Chart === 'undefined') {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
      s.onload = () => renderDashCharts(kecamatan, sekMap, guruMap, pdMap);
      document.head.appendChild(s);
    } else {
      renderDashCharts(kecamatan, sekMap, guruMap, pdMap);
    }
  } catch (e) {
    $('#view').innerHTML = `<div class="card er">Gagal memuat Dashboard: ${esc(e.message)}</div>`;
  }
}


/* ---------- kebutuhan guru: dihitung otomatis dari data rombel ---------- */
const fnum = n => String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ',');
const taNow = () => { const d = new Date(), y = d.getFullYear(), a = d.getMonth() >= 6 ? y : y - 1; return a + '/' + (a + 1); };
const K = { jenjang: 'SD', tahun: '', hitung: 'asn', q: '', st: '', d: null, honor: false };
const kStatTxt = () => K.honor ? 'Guru PNS, PPPK, PPPK Paruh Waktu, dan Honor (sesuai Jabatan PTK)' : 'Hanya guru status PNS, PPPK, dan PPPK Paruh Waktu';
const HITUNG = { asn: 'Hanya PNS, PPPK, dan PPPK Paruh Waktu' };
const STFLT = { '': 'Semua status', kurang: 'Ada kekurangan guru', lebih: 'Ada kelebihan guru', sesuai: 'Sudah sesuai', kosong: 'Rombel belum diisi' };
const stOk = (r, f) => !f || (f === 'kurang' && r.kurang > 0) || (f === 'lebih' && r.lebih > 0) || (f === 'sesuai' && r.status === 'Sesuai') || (f === 'kosong' && !r.ada_rombel);
const stBadge = s => `<span class="badge ${{ 'Sesuai': 'ok', 'Kurang': 'er', 'Kurang & Lebih': 'er', 'Lebih': 'wr' }[s] || ''}">${esc(s)}</span>`;
const nK = v => v > 0 ? `<b style="color:var(--er)">${fnum(v)}</b>` : '<span class="mu">0</span>';
const nL = v => v > 0 ? `<b style="color:#b54708">${fnum(v)}</b>` : '<span class="mu">0</span>';
const kStd = k => (K.d && K.d.standar && K.d.standar.kat) ? (K.d.standar.kat.find(x => x.k === k) || { n: k, rumus: '' }) : { n: k, rumus: '' };
const ktitle = () => `Analisis Kebutuhan Guru ${K.jenjang} Negeri — Tahun Ajaran ${K.d.tahun}`;

function renderDashCharts(kecamatan, sekMap, guruMap, pdMap) {
  const labels = kecamatan; // tampilkan semua kecamatan
  const height = Math.max(280, labels.length * 28); // tinggi dinamis

  ['chartSekolah','chartGuru','chartPD'].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.parentElement) el.parentElement.style.height = height + 'px';
  });

  new Chart(document.getElementById('chartSekolah'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        { label: 'TK', data: labels.map(k => sekMap[k].TK), backgroundColor: '#f79009' },
        { label: 'SD', data: labels.map(k => sekMap[k].SD), backgroundColor: '#1b5fc4' },
        { label: 'SMP', data: labels.map(k => sekMap[k].SMP), backgroundColor: '#12805c' }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: { x: { stacked: true, beginAtZero: true }, y: { stacked: true } }
    }
  });

  new Chart(document.getElementById('chartGuru'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        { label: 'PNS', data: labels.map(k => guruMap[k].PNS), backgroundColor: '#1a56db' },
        { label: 'PPPK', data: labels.map(k => guruMap[k].PPPK), backgroundColor: '#059669' },
        { label: 'PPPK Paruh', data: labels.map(k => guruMap[k].PPPK_Paruh), backgroundColor: '#8b5cf6' }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: { x: { stacked: true, beginAtZero: true }, y: { stacked: true } }
    }
  });

  new Chart(document.getElementById('chartPD'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        { label: 'Laki-laki', data: labels.map(k => pdMap[k].L), backgroundColor: '#3b82f6' },
        { label: 'Perempuan', data: labels.map(k => pdMap[k].P), backgroundColor: '#ec4899' }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: { x: { stacked: true, beginAtZero: true }, y: { stacked: true } }
    }
  });
}

async function pageStatistikUser() {
  $('#ttl').textContent = 'Statistik Pengguna';
  $('#view').innerHTML = '<div class="card mu">Memuat statistik…</div>';
  try {
    const r = await api('userStats');
    const online = r.online || [];
    const daily = r.daily || [];
    $('#view').innerHTML = `
      <div class="dash-kpis" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
        <div class="kpi-card"><div class="kpi-icon">👤</div><div><b>${online.length}</b><small>Sedang Online</small></div></div>
        <div class="kpi-card"><div class="kpi-icon">📊</div><div><b>${daily.reduce((a,b)=>a+b.login,0)}</b><small>Total Login 7 Hari</small></div></div>
      </div>
      <div class="card">
        <h3>Pengguna Online</h3>
        <div class="tw">${online.length ? `<table><thead><tr><th>Nama</th><th>Role</th><th>Login Terakhir</th></tr></thead><tbody>
          ${online.map(u => `<tr><td>${esc(u.nama)}</td><td>${esc(ROLE[u.role]||u.role)}</td><td>${esc(u.last||'')}</td></tr>`).join('')}
        </tbody></table>` : '<div class="empty">Tidak ada pengguna online saat ini.</div>'}</div>
      </div>
      <div class="card">
        <h3>Grafik Login Harian (7 Hari Terakhir)</h3>
        <div style="height:280px"><canvas id="chartLogin"></canvas></div>
      </div>`;
    if (typeof Chart !== 'undefined') {
      new Chart(document.getElementById('chartLogin'), {
        type: 'line',
        data: {
          labels: daily.map(d => d.date),
          datasets: [{ label: 'Jumlah Login', data: daily.map(d => d.login), borderColor: '#1a56db', backgroundColor: 'rgba(26,86,219,.1)', fill: true, tension: .3 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
      });
    }
  } catch (e) {
    $('#view').innerHTML = `<div class="card er">${esc(e.message)}</div>`;
  }
}

async function pageKebutuhan() {
  $('#ttl').textContent = 'Kebutuhan Guru';
  $('#view').innerHTML = '<div class="card mu">Memuat…</div>';
  await loadK();
}
async function loadK() {
  const d = await api('analisis', { jenjang: K.jenjang, tahun: K.tahun, hitung: K.honor ? 'honor' : 'asn' });
  K.d = d; K.tahun = d.tahun; drawK();
}
const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
const kHonorNote = () => {
  if (!K.honor || !K.d || !K.d.honor) return '';
  const h = K.d.honor;
  return `<p class="mu" style="margin:6px 0 0"><b>Guru Honor</b> ikut dihitung (dikelompokkan dari <b>Jabatan PTK</b>, lalu Mata Pelajaran, sama seperti guru PNS/PPPK): <b>${h.masuk}</b> orang masuk perhitungan${h.tidak ? `, <b>${h.tidak}</b> tidak dihitung (jabatan/mapel tidak dikenali atau rombel belum diisi)` : ''}. Rincian per orang ada di file Excel (sheet “Guru Honor”).</p>`;
};
const kSafe = async fn => { try { await fn(); } catch (e) { toast(e.message, 'er'); } };

function kList() {
  const q = K.q.toLowerCase();
  const isNegeri = r => {
    if (r.status_sekolah) return String(r.status_sekolah).toLowerCase().includes('negeri');
    const n = (r.nama || '').toUpperCase();
    return /\b(TKN|TK\s*NEGERI|SDN|SD\s*NEGERI|SMPN|SMP\s*NEGERI|NEGERI)\b/.test(n);
  };
  return K.d.rows
    .filter(r => isNegeri(r) && stOk(r, K.st) && (!q || (r.nama + ' ' + r.npsn + ' ' + r.kecamatan).toLowerCase().includes(q)))
    .sort((a, b) => b.kurang - a.kurang || String(a.kecamatan).localeCompare(b.kecamatan) || String(a.nama).localeCompare(b.nama));
}

function drawK() {
  const d = K.d, t = d.total;
  const tabs = ['TK', 'SD', 'SMP'].map(j => `<button class="btn${j === K.jenjang ? '' : ' sec'}" data-j="${j}">${j}</button>`).join(' ');
  if (!d.tahunList.length) {
    $('#view').innerHTML = `<div class="card"><div class="tools">${tabs}</div></div><div class="card"><div class="empty">Belum ada data rombel ${esc(K.jenjang)}. Kebutuhan guru dihitung otomatis dari rombel — isi atau impor dulu di menu <a href="#/rombel"><b>Data Rombel</b></a>.</div></div>`;
    return bindK();
  }
  const kurS = (t.status['Kurang'] || 0) + (t.status['Kurang & Lebih'] || 0), lebS = (t.status['Lebih'] || 0) + (t.status['Kurang & Lebih'] || 0);
  const rekap = d.kategori.map(c => `<tr><td>${esc(c.n)}</td><td class="mu">${esc(c.rumus)}</td><td>${fnum(c.butuh)}</td><td>${fnum(c.ada)}</td><td>${nK(c.kurang)}</td><td>${nL(c.lebih)}</td></tr>`).join('');
  $('#view').innerHTML = `
  <div class="card"><div class="tools">${tabs}
    <select id="kth">${d.tahunList.map(x => `<option${x === d.tahun ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
    <select id="khit" disabled style="opacity:.6">${Object.keys(HITUNG).map(k => `<option value="${k}" selected>${K.honor ? 'PNS, PPPK, PPPK Paruh Waktu + Honor' : HITUNG[k]}</option>`).join('')}</select>
    <div class="sp"></div>
    <button class="btn sec" id="kp1">Cetak Rekap</button><button class="btn sec" id="kp2">Cetak + Rincian Sekolah</button><button class="btn sec" id="kcsv">Ekspor CSV</button><button class="btn sec" id="kxls">⬇ Unduh Excel</button></div>
    <div style="margin-top:12px"><label style="display:flex;align-items:center;gap:8px;margin:0;font-weight:600"><input type="checkbox" id="khon" style="width:auto"${K.honor ? ' checked' : ''}> Tambahkan guru Honor (dihitung ulang menurut Jabatan PTK)</label></div>
    <p class="mu" style="margin:10px 0 0">${esc(ktitle())} · Hanya sekolah negeri · ${esc(kStatTxt())}</p></div>
  <div class="cards">
    <div class="stat"><b>${t.sekolah_rombel}<small class="mu"> / ${t.sekolah}</small></b>Sekolah (ada rombel / seluruhnya)</div>
    <div class="stat"><b>${t.rombel}</b>Rombel · ${t.siswa} siswa</div>
    <div class="stat"><b>${fnum(t.butuh)}</b>Guru dibutuhkan</div>
    <div class="stat"><b>${fnum(t.ada)}</b>Guru tersedia</div>
    <div class="stat"><b style="color:var(--er)">${fnum(t.kurang)}</b>KEKURANGAN guru</div>
    <div class="stat"><b style="color:#b54708">${fnum(t.lebih)}</b>KELEBIHAN guru</div>
  </div>
  <div class="card"><p style="margin:0">Sekolah kurang guru: <b>${kurS}</b> · kelebihan guru: <b>${lebS}</b> · sudah sesuai: <b>${t.status['Sesuai'] || 0}</b> · rombel belum diisi: <b>${t.status['Rombel belum diisi'] || 0}</b></p>
    <p class="mu" style="margin:6px 0 0"><b>Kurang</b> = guru yang ada lebih sedikit dari kebutuhan. <b>Lebih</b> = guru yang ada melebihi kebutuhan. Dihitung per jenis guru, jadi kelebihan satu jenis tidak menutup kekurangan jenis lain.</p>${kHonorNote()}</div>
  <div class="card"><h3 style="margin-top:0">Rekap per jenis guru</h3><div class="tw"><table><thead><tr><th>Jenis guru</th><th>Cara menghitung (per sekolah)</th><th>Dibutuhkan</th><th>Ada</th><th>Kurang</th><th>Lebih</th></tr></thead><tbody>${rekap}</tbody></table></div>
    <details style="margin-top:10px"><summary><b>Bagaimana cara menghitungnya?</b></summary>
      <ol class="mu">
        <li>Kebutuhan dihitung dari <b>jumlah rombel</b> tiap sekolah (menu Data Rombel) dengan rumus pada tabel di atas. Beban 1 guru = <b>${d.standar.beban} jam tatap muka</b> per minggu.</li>
        <li>Hasil hitung dibulatkan ke angka terdekat; jenis guru yang diperlukan minimal <b>1 orang</b>.</li>
        <li>Guru yang ada diambil dari <b>Data Guru</b> sekolah tersebut, dikelompokkan dari isian <i>Mata Pelajaran</i>. Guru yang mengampu beberapa mapel dibagi rata.</li>
        <li>Dasar: Juknis Peraturan Bersama 5 Menteri (2011) tentang penataan dan pemerataan guru PNS. Jam pelajaran dan standar TK dapat disesuaikan oleh pengelola aplikasi.</li>
      </ol></details></div>
  <div class="card"><div class="tools"><input id="kq" placeholder="Cari sekolah / NPSN / kecamatan…" value="${esc(K.q)}">
    <select id="kst">${Object.keys(STFLT).map(k => `<option value="${k}"${k === K.st ? ' selected' : ''}>${STFLT[k]}</option>`).join('')}</select></div>
    <div id="ktbl"></div></div>`;
  bindK(); drawKT();
}

function kRowHTML(r, i, print) {
  const st = print ? `<span class="${r.kurang > 0 ? 'k' : r.lebih > 0 ? 'l' : ''}">${esc(r.status)}</span>` : stBadge(r.status);
  const k = print ? (r.kurang > 0 ? `<span class="k">${fnum(r.kurang)}</span>` : '0') : nK(r.kurang);
  const l = print ? (r.lebih > 0 ? `<span class="l">${fnum(r.lebih)}</span>` : '0') : nL(r.lebih);
  const num = v => r.ada_rombel ? v : '–';
  return `<tr><td>${i + 1}</td><td>${esc(r.nama)}<br><span class="${print ? 'note' : 'mu'}">${esc(r.npsn)}</span></td><td>${esc(r.kecamatan)}</td><td>${r.rombel}</td><td>${r.siswa}</td><td>${num(r.butuh)}</td><td>${fnum(r.ada)}${r.honor ? `<br><span class="${print ? 'note' : 'mu'}">termasuk ${fnum(r.honor)} honor</span>` : ''}</td><td>${r.ada_rombel ? k : '–'}</td><td>${r.ada_rombel ? l : '–'}</td><td>${st}</td>${print ? '' : `<td><button class="btn sm sec" data-n="${esc(r.npsn)}">Rincian</button></td>`}</tr>`;
}
const kHead = print => `<thead><tr><th>No</th><th>Sekolah</th><th>Kecamatan</th><th>Rombel</th><th>Siswa</th><th>Dibutuhkan</th><th>Ada</th><th>Kurang</th><th>Lebih</th><th>Status</th>${print ? '' : '<th></th>'}</tr></thead>`;
function drawKT() {
  const list = kList();
  $('#ktbl').innerHTML = list.length
    ? `<p class="mu" style="margin:0 0 8px">${list.length} sekolah</p><div class="tw" style="max-height:560px"><table>${kHead(false)}<tbody>${list.map((r, i) => kRowHTML(r, i, false)).join('')}</tbody></table></div>`
    : '<div class="empty">Tidak ada sekolah yang cocok.</div>';
}
function bindK() {
  $$('[data-j]').forEach(b => b.onclick = () => kSafe(async () => { K.jenjang = b.dataset.j; K.tahun = ''; K.q = ''; K.st = ''; await loadK(); }));
  const on = (id, ev, fn) => { const e = $(id); if (e) e[ev] = fn; };
  on('#kth', 'onchange', e => kSafe(async () => { K.tahun = e.target.value; await loadK(); }));
  on('#khit', 'onchange', e => kSafe(async () => { K.hitung = e.target.value; await loadK(); }));
  on('#kq', 'oninput', e => { K.q = e.target.value; drawKT(); });
  on('#kst', 'onchange', e => { K.st = e.target.value; drawKT(); });
  on('#kp1', 'onclick', () => printK(false));
  on('#kp2', 'onclick', () => printK(true));
  on('#kcsv', 'onclick', exportK);
  on('#kxls', 'onclick', () => kSafe(exportKExcel));
  on('#khon', 'onchange', e => kSafe(async () => { K.honor = e.target.checked; await loadK(); }));
  on('#ktbl', 'onclick', e => { const b = e.target.closest('[data-n]'); if (b) openKDetail(b.dataset.n); });
}

function kSel(a, b, print) {
  const s = Math.round((a - b) * 10) / 10;
  if (s < 0) return print ? `<span class="k">Kurang ${fnum(-s)}</span>` : `<span class="badge er">Kurang ${fnum(-s)}</span>`;
  if (s > 0) return print ? `<span class="l">Lebih ${fnum(s)}</span>` : `<span class="badge wr">Lebih ${fnum(s)}</span>`;
  return print ? 'Sesuai' : '<span class="badge ok">Sesuai</span>';
}
function kDetail(r, print) {
  if (!r.ada_rombel) return `<p>Data rombel sekolah ini belum diisi untuk tahun ajaran ${esc(K.d.tahun)}, sehingga kebutuhan belum dapat dihitung.</p>`;
  const kur = r.detail.filter(x => x.kurang > 0).map(x => `${esc(kStd(x.k).n)} ${fnum(x.kurang)}`);
  const leb = r.detail.filter(x => x.lebih > 0).map(x => `${esc(kStd(x.k).n)} ${fnum(x.lebih)}`);
  let h = `<p>Sekolah ini memiliki <b>${r.rombel} rombel</b> (${r.siswa} siswa). Dibutuhkan <b>${r.butuh} guru</b>, tersedia <b>${fnum(r.ada)}</b> guru.`
    + (kur.length ? ` <b>Kurang:</b> ${kur.join(', ')}.` : '') + (leb.length ? ` <b>Lebih:</b> ${leb.join(', ')}.` : '')
    + (!kur.length && !leb.length ? ' Jumlah guru sudah sesuai kebutuhan.' : '') + '</p>';
  if (K.jenjang === 'SMP' && !r.siswa) h += '<p class="mu">Catatan: jumlah siswa belum terisi di Data Rombel, sehingga kebutuhan guru BK belum terhitung.</p>';
  if (r.lain > 0) h += `<p class="mu">Catatan: ${fnum(r.lain)} guru belum dapat dikelompokkan (isian Mata Pelajaran kosong/tidak dikenali) sehingga tidak masuk perhitungan. Periksa di Data Guru.</p>`;
  h += `<div class="tw"><table><thead><tr><th>Jenis guru</th><th>Cara menghitung</th><th>Hasil hitung</th><th>Dibutuhkan</th><th>Ada</th><th>Selisih</th></tr></thead><tbody>${r.detail.map(x => `<tr><td>${esc(kStd(x.k).n)}</td><td>${esc(kStd(x.k).rumus)}</td><td>${fnum(Math.round(x.des * 100) / 100).replace(/^(\d+)$/, '$1')}</td><td>${x.butuh}</td><td>${fnum(x.ada)}${x.honor ? ` <span class="mu">(${fnum(x.honor)} honor)</span>` : ''}</td><td>${kSel(x.ada, x.butuh, print)}</td></tr>`).join('')}</tbody></table></div>`;
  return h;
}
function openKDetail(npsn) {
  const r = K.d.rows.find(x => x.npsn === npsn); if (!r) return;
  const m = modal(r.nama, `<p class="mu" style="margin-top:0">NPSN ${esc(r.npsn)} · ${esc(r.kecamatan)} · TA ${esc(K.d.tahun)}</p>${kDetail(r, false)}<div style="margin-top:12px"><button type="button" class="btn sec" id="kdp">Cetak rincian sekolah ini</button></div>`, async () => {}, { ok: 'Tutup' });
  $('#kdp', m).onclick = () => printDoc('Rincian Kebutuhan Guru — ' + r.nama, `<h1>RINCIAN KEBUTUHAN GURU</h1><div class="sub">${esc(r.nama)} · NPSN ${esc(r.npsn)} · ${esc(r.kecamatan)}<br>Tahun Ajaran ${esc(K.d.tahun)} · ${esc(kStatTxt())}</div>${kDetail(r, true)}${kSign()}`, false);
}

/* ---------- cetak & ekspor ---------- */
function printDoc(title, body, land = true) {
  const w = window.open('', '_blank');
  if (!w) return toast('Pop-up diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.', 'er');
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:${land ? '330mm 215mm' : '215mm 330mm'};margin:10mm}*{box-sizing:border-box}
body{font:12px/1.45 Arial,Helvetica,sans-serif;color:#111;margin:0}
h1{font-size:16px;margin:0 0 2px;text-align:center}h2{font-size:13px;margin:14px 0 4px}
.sub{text-align:center;margin:0 0 10px;color:#333}
table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #444;padding:4px 6px;vertical-align:top;text-align:left;overflow-wrap:anywhere;word-break:break-word}
th{background:#e9edf3}thead{display:table-header-group}tr{page-break-inside:avoid}
.box{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.box div{flex:1;border:1px solid #444;padding:6px;text-align:center}.box b{display:block;font-size:18px}
.k{color:#b42318;font-weight:bold}.l{color:#b54708;font-weight:bold}.note,.mu{font-size:11px;color:#444}
.blk{page-break-inside:avoid;margin-top:12px}.ttd{margin:26px 0 0 auto;width:260px;text-align:center;page-break-inside:avoid}
</style></head><body>${body}</body></html>`);
  w.document.close(); w.focus();
  setTimeout(() => w.print(), 400);
}
const kSign = () => `<div class="ttd">............................., ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>Mengetahui,<br>Kepala Dinas Pendidikan<br><br><br><br>(................................)</div>`;
function printK(detail) {
  const d = K.d, t = d.total, list = kList();
  let b = `<h1>ANALISIS KEBUTUHAN GURU ${esc(K.jenjang)}</h1><div class="sub">Tahun Ajaran ${esc(d.tahun)} · ${esc(kStatTxt())}${K.st || K.q ? '<br>Daftar dibatasi sesuai filter: ' + esc(STFLT[K.st]) + (K.q ? ' · “' + esc(K.q) + '”' : '') : ''}</div>
  <div class="box"><div><b>${t.sekolah_rombel}/${t.sekolah}</b>Sekolah (ada rombel)</div><div><b>${t.rombel}</b>Rombel</div><div><b>${fnum(t.butuh)}</b>Dibutuhkan</div><div><b>${fnum(t.ada)}</b>Tersedia</div><div><b class="k">${fnum(t.kurang)}</b>Kekurangan</div><div><b class="l">${fnum(t.lebih)}</b>Kelebihan</div></div>
  <h2>Rekap per jenis guru</h2><table><thead><tr><th>Jenis guru</th><th>Cara menghitung (per sekolah)</th><th>Dibutuhkan</th><th>Ada</th><th>Kurang</th><th>Lebih</th></tr></thead><tbody>${d.kategori.map(c => `<tr><td>${esc(c.n)}</td><td>${esc(c.rumus)}</td><td>${fnum(c.butuh)}</td><td>${fnum(c.ada)}</td><td>${c.kurang > 0 ? `<span class="k">${fnum(c.kurang)}</span>` : 0}</td><td>${c.lebih > 0 ? `<span class="l">${fnum(c.lebih)}</span>` : 0}</td></tr>`).join('')}</tbody></table>
  <p class="note">Beban 1 guru = ${d.standar.beban} jam tatap muka/minggu. Hasil hitung dibulatkan ke angka terdekat (minimal 1). Selisih dihitung per jenis guru. Dasar: Juknis Peraturan Bersama 5 Menteri (2011).</p>
  <h2>Daftar sekolah (${list.length})</h2><table>${kHead(true)}<tbody>${list.map((r, i) => kRowHTML(r, i, true)).join('')}</tbody></table>`;
  if (detail) b += `<h2 style="page-break-before:always">Rincian per sekolah</h2>` + list.filter(r => r.ada_rombel).map(r => `<div class="blk"><b>${esc(r.nama)}</b> <span class="note">NPSN ${esc(r.npsn)} · ${esc(r.kecamatan)}</span>${kDetail(r, true)}</div>`).join('');
  printDoc(ktitle(), b + kSign(), true);
}
function exportK() {
  const std = (K.d && K.d.standar && K.d.standar.kat) ? K.d.standar.kat : [];
  const head = ['NPSN', 'Sekolah', 'Kecamatan', 'Rombel', 'Siswa', 'Dibutuhkan', 'Ada', 'Kurang', 'Lebih', 'Status'];
  std.forEach(c => head.push(c.n + ' (dibutuhkan)', c.n + ' (ada)'));
  const lines = [head.map(q).join(',')];
  kList().forEach(r => {
    const row = [r.npsn, r.nama, r.kecamatan, r.rombel, r.siswa, r.ada_rombel ? r.butuh : '', r.ada, r.kurang, r.lebih, r.status];
    r.detail.forEach(x => row.push(r.ada_rombel ? x.butuh : '', x.ada));
    lines.push(row.map(q).join(','));
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `kebutuhan-guru-${K.jenjang}-${K.d.tahun.replace('/', '-')}.csv`; a.click(); URL.revokeObjectURL(a.href);
}

async function exportKExcel() {
  await loadXLSX();
  const d = K.d, t = d.total, list = kList(), kat = (d.standar && d.standar.kat) || [];
  const wb = XLSX.utils.book_new();
  const rk = [['ANALISIS KEBUTUHAN GURU ' + K.jenjang + ' NEGERI'], ['Tahun Ajaran ' + d.tahun], [kStatTxt()], [],
    ['Sekolah (ada rombel)', t.sekolah_rombel], ['Seluruh sekolah', t.sekolah], ['Rombel', t.rombel], ['Siswa', t.siswa],
    ['Guru dibutuhkan', r1(t.butuh)], ['Guru tersedia', r1(t.ada)], ['Kekurangan guru', r1(t.kurang)], ['Kelebihan guru', r1(t.lebih)]];
  if (K.honor && d.honor) rk.push(['Guru Honor yang dihitung (orang)', d.honor.masuk]);
  rk.push([], ['Jenis guru', 'Cara menghitung (per sekolah)', 'Dibutuhkan', 'Ada', 'Kurang', 'Lebih']);
  d.kategori.forEach(c => rk.push([c.n, c.rumus, r1(c.butuh), r1(c.ada), r1(c.kurang), r1(c.lebih)]));
  const w1 = XLSX.utils.aoa_to_sheet(rk); w1['!cols'] = [{ wch: 34 }, { wch: 44 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, w1, 'Rekap');

  const head = ['No', 'NPSN', 'Sekolah', 'Kecamatan', 'Rombel', 'Siswa', 'Dibutuhkan', 'Ada'].concat(K.honor ? ['Termasuk Honor'] : []).concat(['Kurang', 'Lebih', 'Status']);
  kat.forEach(c => head.push(c.n + ' (dibutuhkan)', c.n + ' (ada)', c.n + ' (kurang)', c.n + ' (lebih)'));
  const rows = list.map((r, i) => {
    const row = [i + 1, String(r.npsn || ''), r.nama, r.kecamatan, r.rombel, r.siswa, r.ada_rombel ? r.butuh : '', r1(r.ada)]
      .concat(K.honor ? [r.honor || 0] : []).concat([r.ada_rombel ? r1(r.kurang) : '', r.ada_rombel ? r1(r.lebih) : '', r.status]);
    kat.forEach(c => { const x = (r.detail || []).find(y => y.k === c.k); row.push(x && r.ada_rombel ? x.butuh : '', x ? r1(x.ada) : '', x && r.ada_rombel ? r1(x.kurang) : '', x && r.ada_rombel ? r1(x.lebih) : ''); });
    return row;
  });
  const w2 = XLSX.utils.aoa_to_sheet([head].concat(rows));
  w2['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 36 }, { wch: 20 }].concat(head.slice(4).map(() => ({ wch: 13 })));
  XLSX.utils.book_append_sheet(wb, w2, 'Daftar Sekolah');

  if (K.honor && d.honorList && d.honorList.length) {
    const h3 = ['No', 'Nama', 'NPSN', 'Sekolah', 'Status', 'Jabatan PTK', 'Mata Pelajaran', 'Hasil', 'Dihitung sebagai / Alasan'];
    const w3 = XLSX.utils.aoa_to_sheet([h3].concat(d.honorList.slice().sort((a, b) => String(a.sekolah).localeCompare(b.sekolah) || String(a.nama).localeCompare(b.nama))
      .map((g, i) => [i + 1, g.nama, String(g.npsn || ''), g.sekolah, g.status, g.jabatan, g.mapel, g.hasil, g.ket])));
    w3['!cols'] = [{ wch: 5 }, { wch: 28 }, { wch: 12 }, { wch: 34 }, { wch: 26 }, { wch: 22 }, { wch: 26 }, { wch: 14 }, { wch: 44 }];
    XLSX.utils.book_append_sheet(wb, w3, 'Guru Honor');
  }
  XLSX.writeFile(wb, `Kebutuhan-Guru-${K.jenjang}-${String(d.tahun).replace('/', '-')}${K.honor ? '-dengan-Honor' : ''}.xlsx`);
  toast('File Excel berhasil dibuat', 'ok');
}

/* ---------- halaman data generik ---------- */

function addSearchPrint(containerId, tableSelector) {
  const tools = document.querySelector(containerId + ' .tools') || document.querySelector('.tools');
  if (!tools || tools.querySelector('.search-box')) return;
  const box = document.createElement('div');
  box.className = 'search-box';
  box.style.cssText = 'display:flex;gap:8px;align-items:center';
  box.innerHTML = `<input id="tblSearch" placeholder="Cari..." style="padding:6px 10px;border:1px solid var(--bd);border-radius:8px;width:180px">
    <button class="btn sm sec" id="tblPrint">Cetak</button>`;
  tools.prepend(box);
  const input = box.querySelector('#tblSearch');
  const printBtn = box.querySelector('#tblPrint');
  input.oninput = () => {
    const q = input.value.toLowerCase();
    document.querySelectorAll(tableSelector + ' tbody tr').forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  };
  printBtn.onclick = () => {
    const rows = [...document.querySelectorAll(tableSelector + ' tbody tr')].filter(tr => tr.style.display !== 'none');
    const win = window.open('', '_blank');
    const title = document.getElementById('ttl').textContent;
    const t0 = document.querySelector(tableSelector), nk = t0 && t0.rows[0] ? t0.rows[0].cells.length : 0;
    win.document.write(`<html><head><title>${title}</title><meta charset="utf-8"><style>@page{size:${nk > 7 ? '330mm 215mm' : '215mm 330mm'};margin:10mm}body{font-family:Arial;font-size:12px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:5px;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><h2>${title}</h2><table>${document.querySelector(tableSelector).innerHTML}</table></body></html>`);
    win.document.close();
    win.print();
  };
}

async function pageSK(id) {
  const titles = {
    sk_pemberhentian: 'SK Pemberhentian',
    sk_mutasi: 'SK Mutasi',
    sk_definitif: 'SK Kepala Sekolah Definitif',
    sk_plt: 'SK Plt Kepala Sekolah'
  };
  $('#ttl').textContent = titles[id] || 'SK';
  $('#view').innerHTML = '<div class="card mu">Memuat data SK…</div>';

  let skList = [];
  try {
    const r = await api('listSK', { jenis: id });
    skList = r.rows || [];
  } catch (e) {
    skList = [];
  }

  const html = `<div class="card">
    <div class="tools">
      <div class="sp"></div>
      <button class="btn sec" id="cetakSK">Cetak Laporan</button>
      ${RO() ? '' : '<button class="btn" id="addSK">+ Input SK Baru</button>'}
    </div>
    ${skList.length ? `<div class="tw"><table><thead><tr>
      <th>No</th><th>${id === 'sk_plt' ? 'Nama Plt. Kepala Sekolah' : 'Nama Kepala Sekolah'}</th><th>${id === 'sk_plt' ? 'Sekolah yang Dipimpin' : 'Sekolah Penugasan'}</th><th>Nomor SK</th><th>Tanggal SK</th><th>TMT SK</th><th>Status</th><th>Aksi</th>
    </tr></thead><tbody>
    ${skList.map((r, i) => `<tr>
      <td>${i+1}</td>
      <td>${esc(r.nama || '–')}</td>
      <td>${esc(r.sekolah || '–')}</td>
      <td>${esc(r.no_sk || '–')}</td>
      <td>${esc((r.tgl_sk||'').toString().slice(0,10))}</td>
      <td>${esc((r.tmt||'').toString().slice(0,10))}</td>
      <td><span class="badge ${r.file_name ? 'ok' : 'wr'}">${r.file_name ? 'Dokumen Ada' : 'Belum Upload'}</span></td>
      <td class="act">
        ${r.file_name || RO() ? '' : `<button class="btn sm" data-upload="${esc(r.id)}">Upload SK</button>`}
        ${r.file_name ? `<button class="btn sm sec" data-view="${esc(r.id)}">Lihat SK</button>` : ''}
        ${RO() ? '' : `<button class="btn sm sec" data-edit="${esc(r.id)}">Ubah</button>
        <button class="btn sm dan" data-del="${esc(r.id)}">Hapus</button>`}
      </td>
    </tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">Belum ada dokumen SK yang diinput untuk jenis ini.</div>'}
  </div>`;
  $('#view').innerHTML = html;
  addSearchPrint('#view', '#view table');

  if ($('#addSK')) $('#addSK').onclick = () => openSKForm(id, null);
  $('#cetakSK').onclick = () => cetakLaporanSK(id, skList);
  $('#view').onclick = async e => {
    const up = e.target.closest('[data-upload]');
    const del = e.target.closest('[data-del]');
    const view = e.target.closest('[data-view]');
    if (up) {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.pdf';
      input.onchange = () => {
        const f = input.files[0];
        if (!f) return;
        if (f.size > 1024*1024) return toast('File PDF maksimal 1 MB', 'er');
        const reader = new FileReader();
        reader.onload = () => {
          const url = reader.result;
          const preview = modal('Preview Dokumen SK', `
            <p><b>${esc(f.name)}</b> (${Math.round(f.size/1024)} KB)</p>
            <iframe src="${url}" style="width:100%;height:420px;border:1px solid var(--bd);border-radius:8px"></iframe>
          `, async () => {
            const base64 = url.split(',')[1];
            try {
              await api('uploadSKFile', { id: up.dataset.upload, file_name: f.name, file_base64: base64 });
              toast('Dokumen SK berhasil diunggah', 'ok');
              pageSK(id);
            } catch (err) {
              toast('Gagal upload: ' + err.message + '. Pastikan Code.gs sudah di-deploy ulang (New version) dan file tidak terlalu besar.', 'er');
            }
          }, { ok: 'Upload', cancel: 'Batal' });
        };
        reader.readAsDataURL(f);
      };
      input.click();
    }
    if (del && confirm('Hapus data SK ini?')) {
      await api('deleteSK', { id: del.dataset.del, jenis: id });
      clearCache(); toast('Data dihapus', 'ok');
      pageSK(id);
    }
    if (view) {
      const rec = skList.find(x => x.id === view.dataset.view);
      if (rec && rec.file_url) {
        window.open(rec.file_url, '_blank');
      } else {
        toast('Dokumen belum tersedia atau belum diunggah', 'wr');
      }
    }
    const edit = e.target.closest('[data-edit]');
    if (edit) {
      const rec = skList.find(x => x.id === edit.dataset.edit);
      if (rec) openEditSK(id, rec);
    }
  };
}



function openEditSK(jenis, rec) {
  if (!rec) return toast('Data tidak ditemukan', 'er');
  const isPlt = jenis === 'sk_plt';
  const html = `
    <div class="fg">
      <div class="full"><label>Nama PTK (tidak dapat diubah)</label>
        <input value="${esc(rec.nama || '–')}" disabled style="background:#f1f5f9;font-weight:600">
      </div>
      <div><label>${isPlt ? 'Sekolah yang Dipimpin' : 'Sekolah Penugasan'}</label>
        <select id="ed_sekolah">${S.refs.map(s => `<option value="${esc(s.npsn)}"${s.npsn===rec.sekolah_npsn?' selected':''}>${esc(s.nama)}</option>`).join('')}</select>
      </div>
      <div><label>Nomor SK</label><input id="ed_no" value="${esc(rec.no_sk||'')}" required></div>
      <div><label>Tanggal SK</label><input id="ed_tgl" type="date" value="${esc((rec.tgl_sk||'').toString().slice(0,10))}" required></div>
      <div><label>TMT</label><input id="ed_tmt" type="date" value="${esc((rec.tmt||'').toString().slice(0,10))}" required></div>
      <div class="full"><label>Pejabat yang Menetapkan</label><input id="ed_pejabat" value="${esc(rec.pejabat||'')}" required></div>
      <div class="full"><label>Keterangan</label><textarea id="ed_ket" rows="2">${esc(rec.keterangan||'')}</textarea></div>
      <div class="full"><label>Dokumen SK (opsional — kosongkan jika tidak ingin mengubah)</label>
        <input id="ed_file" type="file" accept=".pdf">
        ${rec.file_name ? `<div class="mu" style="margin-top:4px">Dokumen saat ini: ${esc(rec.file_name)}</div>` : '<div class="mu">Belum ada dokumen</div>'}
      </div>
    </div>
    <p class="mu">Nama PTK tidak dapat diubah. Dokumen SK bisa diganti atau dibiarkan.</p>`;

  const m = modal('Ubah Data SK', html, async (mm) => {
    const data = {
      id: rec.id,
      jenis: jenis,
      no_sk: $('#ed_no', m).value,
      tgl_sk: $('#ed_tgl', m).value,
      tmt: $('#ed_tmt', m).value,
      pejabat: $('#ed_pejabat', m).value,
      sekolah: $('#ed_sekolah', m).value,
      keterangan: $('#ed_ket', m).value
    };
    const fileInput = $('#ed_file', m);
    if (fileInput && fileInput.files[0]) {
      const f = fileInput.files[0];
      if (f.size > 1024*1024) throw new Error('File maksimal 1 MB');
      const base64 = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.readAsDataURL(f); });
      data.file_name = f.name;
      data.file_base64 = base64;
    }
    await api('updateSK', data);
    toast('Data SK berhasil diubah', 'ok');
    pageSK(jenis);
  }, { ok: 'Simpan Perubahan' });
  setTimeout(() => {
    const sel = document.querySelector('#ed_sekolah');
    if (sel && !sel.dataset.searchable) makeSearchableSelect(sel, 'Ketik nama sekolah…');
  }, 200);
}

function makeSearchableSelect(selectEl, placeholder) {
  if (!selectEl || selectEl.dataset.searchable) return;
  selectEl.dataset.searchable = '1';
  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  selectEl.parentNode.insertBefore(wrapper, selectEl);
  wrapper.appendChild(selectEl);
  selectEl.style.display = 'none';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = placeholder || 'Ketik untuk mencari…';
  input.style.width = '100%';
  input.className = 'searchable-input';
  if (selectEl.selectedIndex > 0) input.value = selectEl.options[selectEl.selectedIndex].text;
  wrapper.insertBefore(input, selectEl);

  const list = document.createElement('div');
  list.className = 'searchable-list tw';
  list.style.cssText = 'position:absolute;z-index:50;background:#fff;border:1px solid var(--bd);border-radius:8px;max-height:220px;overflow:auto;width:100%;display:none;box-shadow:var(--shadow)';
  wrapper.appendChild(list);

  const options = [...selectEl.options].map(o => ({ value: o.value, text: o.text }));

  function render(q) {
    const ql = (q || '').toLowerCase();
    const filtered = options.filter(o => o.value && o.text.toLowerCase().includes(ql));
    list.innerHTML = filtered.slice(0, 50).map(o => `<div data-v="${esc(o.value)}" style="padding:8px 12px;cursor:pointer;border-bottom:1px solid #f1f5f9">${esc(o.text)}</div>`).join('') || '<div style="padding:8px 12px;color:var(--mu)">Tidak ditemukan</div>';
    list.style.display = filtered.length || q ? 'block' : 'none';
  }

  input.oninput = () => render(input.value);
  input.onfocus = () => render(input.value);
  list.onclick = e => {
    const d = e.target.closest('[data-v]');
    if (!d) return;
    selectEl.value = d.dataset.v;
    input.value = d.textContent;
    list.style.display = 'none';
    selectEl.dispatchEvent(new Event('change'));
  };
  document.addEventListener('click', e => {
    if (!wrapper.contains(e.target)) list.style.display = 'none';
  });
}

function openSKForm(jenis, guru, editRec) {
  const titles = {
    sk_pemberhentian: 'Input SK Pemberhentian',
    sk_mutasi: 'Input SK Mutasi',
    sk_definitif: 'Input SK Kepala Sekolah Definitif',
    sk_plt: 'Input SK Plt. Kepala Sekolah'
  };

  let fields = '';
  if (jenis === 'sk_pemberhentian') {
    fields = `
      <div class="fg">
        <div class="full"><label>Nama PTK</label><select id="sk_ptk" required>${S.refs.map(s=>'').join('')}</select></div>
        <div><label>Jenis Pemberhentian</label><select id="sk_jenis" required>
          <option>Pemberhentian dari jabatan Kepala Sekolah</option>
          <option>Pemberhentian dari tugas tambahan</option>
          <option>Pemberhentian dari penugasan pada satuan pendidikan</option>
          <option>Pemberhentian sebagai guru/tenaga kependidikan</option>
          <option>Pemberhentian karena pensiun atau sebab lain</option>
        </select></div>
        <div><label>Alasan Pemberhentian</label><select id="sk_alasan" required>
          <option>Masa penugasan berakhir</option>
          <option>Pengangkatan pejabat/pengganti</option>
          <option>Permohonan sendiri</option>
          <option>Pensiun</option>
          <option>Meninggal dunia</option>
          <option>Penataan organisasi</option>
          <option>Hukuman disiplin</option>
          <option>Lainnya</option>
        </select></div>
        <div><label>Nomor SK</label><input id="sk_no" required></div>
        <div><label>Tanggal SK</label><input id="sk_tgl" type="date" required></div>
        <div><label>TMT Pemberhentian</label><input id="sk_tmt" type="date" required></div>
        <div class="full"><label>Pejabat yang Menetapkan</label><input id="sk_pejabat" required></div>
        <div class="full"><label>Keterangan</label><textarea id="sk_ket" rows="2"></textarea></div>
        <div class="full"><label>Upload SK (PDF) — opsional, bisa diunggah nanti</label><input id="sk_file" type="file" accept=".pdf"></div>
      </div>`;
  } else if (jenis === 'sk_mutasi') {
    fields = `
      <div class="fg">
        <div class="full"><label>Nama PTK</label><select id="sk_ptk" required></select></div>
        <div><label>Sekolah Tujuan</label><select id="sk_tujuan" required>${S.refs.map(s => `<option value="${esc(s.npsn)}">${esc(s.nama)} (${esc(s.jenjang)})</option>`).join('')}</select></div>
        <div><label>Jenis Mutasi</label><select id="sk_jenis" required>
          <option>Antar sekolah dalam satu kecamatan</option>
          <option>Antar kecamatan</option>
          <option>Mutasi masuk</option>
          <option>Mutasi keluar</option>
          <option>Lainnya</option>
        </select></div>
        <div><label>Alasan Mutasi</label><select id="sk_alasan" required>
          <option>Permohonan sendiri</option>
          <option>Kebutuhan organisasi</option>
          <option>Pemerataan guru</option>
          <option>Penataan tenaga pendidik</option>
          <option>Mengikuti pasangan</option>
          <option>Lainnya</option>
        </select></div>
        <div><label>Nomor SK</label><input id="sk_no" required></div>
        <div><label>Tanggal SK</label><input id="sk_tgl" type="date" required></div>
        <div><label>TMT Mutasi</label><input id="sk_tmt" type="date" required></div>
        <div class="full"><label>Pejabat yang Menetapkan</label><input id="sk_pejabat" required></div>
        <div class="full"><label>Upload SK (PDF) — opsional, bisa diunggah nanti</label><input id="sk_file" type="file" accept=".pdf"></div>
      </div>`;
  } else if (jenis === 'sk_definitif' || jenis === 'sk_plt') {
    const isPlt = jenis === 'sk_plt';
    fields = `
      <div class="fg">
        <div><label>Nama PTK</label>
          <div style="display:flex;gap:6px">
            <select id="sk_ptk_add" style="flex:1"></select>
            <button type="button" class="btn sm" id="addPtk">+ Tambah</button>
          </div>
        </div>
        <div><label>${isPlt ? 'Sekolah yang Dipimpin sebagai Plt.' : 'Sekolah Penugasan'}</label><select id="sk_sekolah" required>${S.refs.map(s => `<option value="${esc(s.npsn)}">${esc(s.nama)}</option>`).join('')}</select></div>
        <div class="full" id="ptkList" style="border:1px solid var(--bd);border-radius:8px;padding:8px;min-height:36px;margin-top:4px"></div>
        <div class="full" id="ptkSummary" class="tw" style="max-height:180px;overflow:auto;display:none;margin-top:6px">
          <table><thead><tr><th>No</th><th>Nama PTK</th><th>Sekolah</th></tr></thead><tbody id="ptkSummaryBody"></tbody></table>
        </div>
        ${isPlt ? `<div><label>Status Kepala Sekolah Definitif</label><select id="sk_status" required>
          <option>Jabatan kosong</option>
          <option>Pejabat definitif sedang berhalangan</option>
          <option>Pejabat definitif mendapat penugasan lain</option>
          <option>Kondisi lain</option>
        </select></div>` : `<div><label>Jenis Keputusan</label><select id="sk_jenis" required>
          <option>Pengangkatan Kepala Sekolah definitif</option>
          <option>Pengangkatan kembali</option>
          <option>Pengangkatan pada satuan pendidikan lain</option>
        </select></div>`}
        <div><label>Nomor SK</label><input id="sk_no" required></div>
        <div><label>Tanggal SK</label><input id="sk_tgl" type="date" required></div>
        <div><label>TMT</label><input id="sk_tmt" type="date" required></div>
        ${isPlt ? '<div><label>Tanggal Berakhir Plt.</label><input id="sk_akhir" type="date"></div>' : ''}
        
        <div class="full"><label>Pejabat yang Menetapkan</label><input id="sk_pejabat" required></div>
        <p class="mu full">Dokumen SK diunggah nanti di daftar setelah data tersimpan.</p>
      </div>`;
  }

  const m = modal(titles[jenis] || 'Input SK', fields + '<p class="mu" style="margin-top:8px">Untuk SK Definitif & Plt, dokumen diunggah di daftar setelah disimpan.</p>', async (modalEl) => {
    const isMulti = jenis === 'sk_definitif' || jenis === 'sk_plt';
    const isPlt = jenis === 'sk_plt';
    let file = null, base64 = '';
    if (!isMulti) {
      const fileInput = $('#sk_file', modalEl);
      file = fileInput && fileInput.files[0];
      if (file) {
        if (file.size > 1024 * 1024) throw new Error('Ukuran file maksimal 1 MB');
        if (!file.name.toLowerCase().endsWith('.pdf')) throw new Error('File harus berformat PDF');
        base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
    }

    const ptkEl = $('#sk_ptk', modalEl) || $('#sk_ptk_add', modalEl);
    const data = {
      jenis: jenis,
      ptk_id: ptkEl ? ptkEl.value : '',
      no_sk: $('#sk_no', modalEl).value,
      tgl_sk: $('#sk_tgl', modalEl).value,
      tmt: $('#sk_tmt', modalEl).value,
      pejabat: $('#sk_pejabat', modalEl).value,
      keterangan: ($('#sk_ket', modalEl) || {}).value || ''
    };
    // tambahkan field spesifik sesuai jenis
    if (jenis === 'sk_pemberhentian') {
      data.jenis_pemberhentian = $('#sk_jenis', modalEl).value;
      data.alasan = $('#sk_alasan', modalEl).value;
    } else if (jenis === 'sk_mutasi') {
      data.sekolah_tujuan = $('#sk_tujuan', modalEl).value;
      data.jenis_mutasi = $('#sk_jenis', modalEl).value;
      data.alasan = $('#sk_alasan', modalEl).value;
    } else if (jenis === 'sk_definitif') {
      data.sekolah = $('#sk_sekolah', modalEl).value;
      data.jenis_keputusan = $('#sk_jenis', modalEl).value;
      data.mulai = ($('#sk_mulai', modalEl) || {}).value || '';
      data.akhir = ($('#sk_akhir', modalEl) || {}).value || '';
    } else if (jenis === 'sk_plt') {
      data.sekolah = $('#sk_sekolah', modalEl).value;
      data.status_definitif = $('#sk_status', modalEl).value;
      data.akhir = ($('#sk_akhir', modalEl) || {}).value || '';
    }

    if (!isMulti && file) {
      data.file_name = file.name;
      data.file_base64 = base64;
    }
    if (isMulti) {
      const ptkItems = [...document.querySelectorAll('#ptkList .ptk-item')];
      if (!ptkItems.length) throw new Error('Tambahkan minimal satu nama PTK');
      for (const el of ptkItems) {
        const one = Object.assign({}, data, { ptk_id: el.dataset.id, sekolah: el.dataset.sekolah });
        await api('saveSK', one);
      }
      clearCache(); toast(ptkItems.length + ' data SK berhasil disimpan', 'ok');
    } else {
      await api('saveSK', data);
      clearCache(); toast('SK berhasil disimpan', 'ok');
    }
    pageSK(jenis);
  }, { ok: 'Simpan' });

  // Prefill jika mode ubah
  if (editRec) {
    setTimeout(() => {
      const set = (id, val) => { const el = $('#' + id, m); if (el) el.value = val || ''; };
      set('sk_no', editRec.no_sk);
      set('sk_tgl', (editRec.tgl_sk || '').toString().slice(0,10));
      set('sk_tmt', (editRec.tmt || '').toString().slice(0,10));
      set('sk_pejabat', editRec.pejabat);
      set('sk_mulai', editRec.mulai);
      set('sk_akhir', editRec.akhir);
      if (editRec.sekolah_npsn && $('#sk_sekolah', m)) {
        $('#sk_sekolah', m).value = editRec.sekolah_npsn;
      }
      toast('Mode Ubah — data dimuat ke form', 'ok');
    }, 400);
  }

  // Isi dropdown PTK
  setTimeout(() => {
    const sel = document.getElementById('sk_ptk_add') || document.getElementById('sk_ptk');
    if (sel) {
      api('list', { entity: 'guru' }).then(r => {
        sel.innerHTML = '<option value="">— pilih PTK —</option>' + (r.rows||[]).map(g => `<option value="${esc(g.id)}">${esc(g.nama)} (${esc(g.nip||'–')})</option>`).join('');
        if (!sel.dataset.searchable) makeSearchableSelect(sel, 'Ketik nama atau NIP…');
      }).catch(() => {});
    }
    const addBtn = $('#addPtk', m);
    if (addBtn) {
      const updateSummary = () => {
        const items = [...$('#ptkList', m).querySelectorAll('.ptk-item')];
        const body = $('#ptkSummaryBody', m);
        if (!items.length) { $('#ptkSummary', m).style.display = 'none'; return; }
        $('#ptkSummary', m).style.display = '';
        body.innerHTML = items.map((el, i) => `<tr><td>${i+1}</td><td>${esc(el.dataset.nama || el.textContent.replace('×','').trim())}</td><td>${esc(el.dataset.sekolahNama || '–')}</td></tr>`).join('');
      };
      addBtn.onclick = () => {
        const s = $('#sk_ptk_add', m);
        const sekolahSel = $('#sk_sekolah', m);
        if (!s.value) return toast('Pilih nama PTK', 'wr');
        if (!sekolahSel || !sekolahSel.value) return toast('Pilih sekolah penugasan', 'wr');
        const list = $('#ptkList', m);
        if (list.querySelector(`[data-id="${s.value}"]`)) return toast('Nama sudah ditambahkan', 'wr');
        const opt = s.options[s.selectedIndex];
        const sekolahNama = sekolahSel.options[sekolahSel.selectedIndex] ? sekolahSel.options[sekolahSel.selectedIndex].text : '';
        list.insertAdjacentHTML('beforeend', `<span class="ptk-item badge" data-id="${s.value}" data-sekolah="${sekolahSel.value}" data-sekolah-nama="${esc(sekolahNama)}" data-nama="${esc(opt.text)}" style="margin:2px;display:inline-flex;align-items:center;gap:4px">${esc(opt.text)} <button type="button" style="border:0;background:none;cursor:pointer" onclick="this.parentElement.remove();updateSummary()">×</button></span>`);
        s.value = '';
        updateSummary();
      };
    }
    // Buat searchable untuk select sekolah
    ['sk_sekolah','sk_tujuan'].forEach(id => {
      const el = $('#' + id, m);
      if (el) makeSearchableSelect(el, 'Ketik nama sekolah…');
    });
  }, 150);
}


async function pagePenandatangan() {
  $('#ttl').textContent = 'Penandatangan Dokumen';
  $('#view').innerHTML = '<div class="card mu">Memuat…</div>';
  let data = {};
  try { data = (await api('getPenandatangan')).data || {}; } catch(e) {}
  $('#view').innerHTML = `<div class="card" style="max-width:520px">
    <h3>Data Kepala Dinas</h3>
    <div class="fg">
      <div class="full"><label>Nama</label><input id="pt_nama" value="${esc(data.nama||'')}" required></div>
      <div><label>NIP</label><input id="pt_nip" value="${esc(data.nip||'')}" required></div>
      <div><label>Pangkat / Golongan</label><input id="pt_pangkat" value="${esc(data.pangkat||'')}" required></div>
    </div>
    ${RO() ? '' : '<div style="margin-top:12px"><button class="btn" id="savePT">Simpan</button></div>'}
  </div>`;
  if (RO()) $$('#view input').forEach(i => i.disabled = true);
  if ($('#savePT')) $('#savePT').onclick = async () => {
    await api('savePenandatangan', {
      nama: $('#pt_nama').value,
      nip: $('#pt_nip').value,
      pangkat: $('#pt_pangkat').value
    });
    toast('Data penandatangan tersimpan', 'ok');
  };
}

function cetakLaporanSK(jenis, list) {
  const html = `<div class="fg">
    <div><label>Dari Tanggal SK</label><input id="f_dari" type="date"></div>
    <div><label>Sampai Tanggal SK</label><input id="f_sampai" type="date"></div>
    <div><label>Dari TMT</label><input id="t_dari" type="date"></div>
    <div><label>Sampai TMT</label><input id="t_sampai" type="date"></div>
  </div>
  <p class="mu">Kosongkan filter jika ingin mencetak semua data.</p>`;
  modal('Cetak Laporan SK', html, () => {
    const dari = $('#f_dari').value, sampai = $('#f_sampai').value;
    const tdari = $('#t_dari').value, tsampai = $('#t_sampai').value;
    let filtered = list.filter(r => {
      const tgl = (r.tgl_sk||'').toString().slice(0,10);
      const tmt = (r.tmt||'').toString().slice(0,10);
      if (dari && tgl < dari) return false;
      if (sampai && tgl > sampai) return false;
      if (tdari && tmt < tdari) return false;
      if (tsampai && tmt > tsampai) return false;
      return true;
    });
    const title = document.getElementById('ttl').textContent;
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>Laporan ${title}</title>
      <meta charset="utf-8"><style>@page{size:330mm 215mm;margin:10mm}body{font-family:Arial;font-size:12px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}th{background:#f1f5f9}thead{display:table-header-group}tr{page-break-inside:avoid}</style>
      </head><body><h2>${title}</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>
      <table><thead><tr><th>No</th><th>Nama</th><th>Sekolah</th><th>Nomor SK</th><th>Tanggal SK</th><th>TMT</th></tr></thead><tbody>
      ${filtered.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.nama||'')}</td><td>${esc(r.sekolah||'')}</td><td>${esc(r.no_sk||'')}</td><td>${(r.tgl_sk||'').toString().slice(0,10)}</td><td>${(r.tmt||'').toString().slice(0,10)}</td></tr>`).join('')}
      </tbody></table></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 300);
  }, { ok: 'Cetak' });
}



function showColumnMatch(file, targets, onConfirm) {
  const reader = new FileReader();
  reader.onload = async e => {
    await ensureXLSX(); const wb = XLSX.read(e.target.result);
    const sheetNames = wb.SheetNames;
    const pickHtml = `<div><label>Pilih Sheet</label>
      <select id="sheetPick" style="width:100%;margin:8px 0">${sheetNames.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>
      <p class="mu">Pilih sheet yang berisi data, lalu lanjutkan pencocokan kolom.</p></div>`;
    modal('Pilih Sheet', pickHtml, () => {
      const chosen = $('#sheetPick').value;
      const sheet = wb.Sheets[chosen];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      processSheet(rows, targets, onConfirm);
    }, { ok: 'Lanjut' });
  };
  reader.readAsArrayBuffer(file);
}


function processSheet(rows, targets, onConfirm) {
    let hIdx = rows.findIndex(r => {
      const cells = r.map(c => String(c||'').toUpperCase());
      return cells.some(c => c.includes('NAMA')) && cells.filter(c => c.trim()).length >= 4;
    });
    if (hIdx < 0) hIdx = rows.findIndex(r => r.filter(c => String(c||'').trim()).length >= 4);
    if (hIdx < 0) hIdx = 0;
    const headers = rows[hIdx].map((h,i) => String(h||'').trim() || ('Kolom ' + (i+1)));
    const html = `<div class="tw" style="max-height:320px"><table><thead><tr><th>Kolom Aplikasi</th><th>Kolom di Excel</th></tr></thead><tbody>
      ${targets.map(t => {
  const guess = headers.findIndex(h => h.toUpperCase().includes(t.l.toUpperCase().split(/[ \/]/)[0]) || h.toUpperCase().includes(t.k.toUpperCase()));
  return `<tr><td>${esc(t.l)}</td><td><select data-k="${t.k}"><option value="-1">— tidak dipakai —</option>${headers.map((h,i)=>`<option value="${i}"${i===guess?' selected':''}>${esc(h)}</option>`).join('')}</select></td></tr>`;
}).join('')}
    </tbody></table></div>
    <p class="mu">Pilih kolom Excel yang sesuai dengan data aplikasi.</p>`;
    modal('Pencocokan Kolom', html, () => {
      const map = {};
      document.querySelectorAll('select[data-k]').forEach(s => { if (s.value !== '-1') map[s.dataset.k] = parseInt(s.value, 10); });
      const data = [];
      for (let i = hIdx + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || !row.length) continue;
        const obj = {};
        targets.forEach(t => {
          if (map[t.k] != null && map[t.k] >= 0) {
            const val = row[map[t.k]];
            obj[t.k] = val != null ? String(val).trim() : '';
          }
        });
        if (obj.nama && obj.nama.length > 2) data.push(obj);
        else if (obj.nama_pengawas && obj.nama_pengawas.length > 2) data.push(obj);
        else if (obj.npsn) data.push(obj);
      }
      if (!data.length) throw new Error('Tidak ada data yang terbaca. Pastikan kolom Nama sudah dicocokkan.');
      onConfirm(data);
    }, { ok: 'Impor Data' });
}


function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[src="' + src + '"]')) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Gagal memuat ' + src));
    document.head.appendChild(s);
  });
}
function loadCSS(href) {
  if (document.querySelector('link[href="' + href + '"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  document.head.appendChild(l);
}
async function ensureXLSX() {
  if (window.XLSX) return;
  await loadScript('https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js');
}
async function ensureLeaflet() {
  if (window.L) return;
  loadCSS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
  await loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
}

function openImportPeriode() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.xlsx,.xls';
  input.onchange = () => {
    const f = input.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = async e => {
      await ensureXLSX(); const wb = XLSX.read(e.target.result);
      const pick = `<div><label>Pilih Sheet</label>
        <select id="shPick" style="width:100%;margin:8px 0">${wb.SheetNames.map(n=>`<option>${esc(n)}</option>`).join('')}</select>
        <p class="mu">Pilih sheet (TK / SD / SMP), lalu impor.</p></div>`;
      modal('Impor Periode Kepala Sekolah', pick, async () => {
        const name = $('#shPick').value;
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
        // Cari baris header
        let h = rows.findIndex(r => r.some(c => String(c).toUpperCase().trim() === 'NAMA') && r.some(c => String(c).toUpperCase().includes('NIP')));
        if (h < 0) throw new Error('Header tidak ditemukan. Pastikan ada kolom NAMA dan NIP.');
        const hdr = rows[h].map(c => String(c||'').toUpperCase().trim());
        const col = k => hdr.findIndex(x => x.includes(k));
        const data = [];
        for (let i = h + 1; i < rows.length; i++) {
          const r = rows[i];
          const nama = String(r[col('NAMA')]||'').trim();
          if (!nama || nama.length < 3) continue;
          data.push({
            nama: nama,
            nip: String(r[col('NIP')]||'').trim(),
            jabatan: String(r[col('JABATAN')]||'').trim(),
            no_hp: String(r[col('HP')]||r[col('WA')]||'').trim(),
            sekolah: String(r[col('ASAL')]||r[col('SEKOLAH')]||'').trim(),
            kecamatan: String(r[col('KECAMATAN')]||'').trim(),
            tmt: String(r[col('TMT')]||'').trim(),
            keterangan: String(r[col('KETERANGAN')]||'').trim(),
            link_sk: String(r[col('LINK')]||'').trim(),
            periode1: String(r[col('PERIODE 1')]||'').trim(),
            periode2: String(r[col('PERIODE 2')]||'').trim(),
            periode3: String(r[col('PERIODE 3')]||'').trim(),
            periode4: String(r[col('PERIODE 4')]||'').trim()
          });
        }
        if (!data.length) throw new Error('Tidak ada data yang terbaca di sheet ini');
        await api('importPeriode', { rows: data });
        toast(data.length + ' data berhasil diimpor dari sheet ' + name, 'ok');
        pagePeriodeKepsek();
      }, { ok: 'Impor' });
    };
    reader.readAsArrayBuffer(f);
  };
  input.click();
}

async function pagePeriodeKepsek() {
  $('#ttl').textContent = 'Periode Kepala Sekolah';
  $('#view').innerHTML = '<div class="card mu">Memuat data…</div>';
  let rows = [];
  try { rows = (await api('listPeriode')).rows || []; } catch(e) {}
  const html = `<div class="card">
    <div class="tools">
      <div class="sp"></div>
      ${isAdm() ? '<button class="btn sec" id="impPeriode">Impor Excel</button>' : ''}
      ${isAdm() ? '<button class="btn" id="addPeriode">+ Tambah</button>' : ''}
    </div>
    ${rows.length ? `<div class="tw" style="overflow-x:auto"><table><thead><tr>
      <th>No</th><th>Nama</th><th>NIP</th><th>Jabatan</th><th>Asal Sekolah</th><th>Kecamatan</th>
      <th>TMT SK</th><th>Periode 1</th><th>Periode 2</th><th>Periode 3</th><th>Periode 4</th><th>Keterangan</th><th>Link SK</th><th></th>
    </tr></thead><tbody>
    ${rows.map((r,i) => `<tr>
      <td>${i+1}</td>
      <td>${esc(r.nama||'–')}</td>
      <td>${esc(r.nip||'–')}</td>
      <td>${esc(r.jabatan||'–')}</td>
      <td>${esc(r.sekolah||'–')}</td>
      <td>${esc(r.kecamatan||'–')}</td>
      <td>${esc(r.tmt||'–')}</td>
      <td>${esc(r.periode1||'–')}</td>
      <td>${esc(r.periode2||'–')}</td>
      <td>${esc(r.periode3||'–')}</td>
      <td>${esc(r.periode4||'–')}</td>
      <td>${esc(r.keterangan||'–')}</td>
      <td>${r.link_sk ? `<a class="btn sm sec" href="${esc(r.link_sk)}" target="_blank">Lihat SK</a>` : '–'}</td>
      <td>${RO() ? '' : `<button class="btn sm sec" data-edit-periode="${esc(r.id)}">Edit</button>`}</td>
    </tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">Belum ada data. Gunakan Impor Excel atau Tambah.</div>'}
  </div>`;
  $('#view').innerHTML = html;
  addSearchPrint('#view', '#view table');
  if ($('#impPeriode')) $('#impPeriode').onclick = () => openImportPeriode();
  if ($('#addPeriode')) $('#addPeriode').onclick = () => toast('Form tambah periode akan ditambahkan.', 'ok');
  document.querySelectorAll('[data-edit-periode]').forEach(btn => {
    btn.onclick = () => toast('Form edit periode akan dibuka.', 'ok');
  });
}


function openImportPengawas() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.xlsx,.xls';
  input.onchange = () => {
    const targets = [
      {k:'nama',l:'Nama'},{k:'nuptk',l:'NUPTK'},{k:'nip',l:'NIP'},
      {k:'jabatan',l:'Jabatan'},{k:'pangkat_gol',l:'Pangkat/Gol'},{k:'status',l:'Status Keaktifan'}
    ];
    showColumnMatch(input.files[0], targets, async data => {
      const r = await api('importPengawas', { rows: data });
      toast(`${r.baru} pengawas ditambahkan, ${r.ubah} diperbarui`, 'ok');
      pagePengawas();
    });
  };
  input.click();
}

function openFormPengawas(d) {
  const x = d || {};
  const v = k => esc(x[k] || '');
  const html = `<div class="fg">
    <div class="full"><label>Nama <i>*</i></label><input id="p_nama" value="${v('nama')}" required></div>
    <div><label>NUPTK (16 digit)</label><input id="p_nuptk" inputmode="numeric" value="${v('nuptk')}"></div>
    <div><label>NIP (18 digit)</label><input id="p_nip" inputmode="numeric" value="${v('nip')}"></div>
    <div><label>Jabatan</label><input id="p_jabatan" value="${v('jabatan')}"></div>
    <div><label>Pangkat/Gol</label><input id="p_pangkat" value="${v('pangkat_gol')}" placeholder="mis. Pembina, IV/a"></div>
    <div><label>Status Keaktifan</label><select id="p_status">${PENG_STATUS.map(o => `<option${o === (x.status || 'Aktif') ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
  </div>`;
  modal(d ? 'Edit Pengawas' : 'Tambah Pengawas', html, async () => {
    const data = { id: x.id || '', nama: $('#p_nama').value.trim(), nuptk: $('#p_nuptk').value.trim(), nip: $('#p_nip').value.trim(),
      jabatan: $('#p_jabatan').value.trim(), pangkat_gol: $('#p_pangkat').value.trim(), status: $('#p_status').value };
    const res = await api('savePengawas', data);
    toast(d ? 'Perubahan disimpan' : 'Pengawas ditambahkan', 'ok');
    pagePengawas();
    if (data.status === 'Pensiun' && x.status !== 'Pensiun') pengIngatkan(data.nama, res.binaan);
  });
}

/* ---------- Wilayah Binaan (tersinkron dengan Data Pengawas) ---------- */
const WIL = {
  wilayah_binaan:      { kat: 'smp',  t: 'Wilayah Binaan Pengawas SMP', j: ['SMP'] },
  wilayah_binaan_sd:   { kat: 'sd',   t: 'Wilayah Binaan Pengawas SD', j: ['SD'] },
  wilayah_binaan_paud: { kat: 'paud', t: 'Wilayah Binaan Pengawas PAUD dan PNF', j: ['TK', 'KB', 'SPS', 'TPA', 'PAUD', 'PKBM', 'SKB'] }
};
// Nama tanpa gelar, hanya untuk memberi SARAN koreksi.
const namaPokok = v => String(v || '').split(',')[0].toLowerCase()
  .replace(/\b(drs?|dra|dr|hj?|ir|prof)\b\.?/g, ' ').replace(/[^a-z]+/g, ' ').trim();

// Cocokkan satu baris wilayah dengan Data Pengawas: {p: pengawas sah | null, saran: pengawas | null}
function cocokPengawas(r, peng) {
  const byId = r.pengawas_id && peng.find(p => p.id === r.pengawas_id);
  if (byId) return { p: byId, saran: byId };
  const sama = peng.filter(p => namaKey(p.nama) === namaKey(r.nama_pengawas));
  if (sama.length === 1) return { p: sama[0], saran: sama[0] };
  const nip = nipKey(r.nip), pokok = namaPokok(r.nama_pengawas);
  const saran = (nip.length === 18 && (sama.length ? sama : peng).find(p => nipKey(p.nip) === nip))
    || (pokok && peng.find(p => namaPokok(p.nama) === pokok)) || null;
  return { p: null, saran };
}

// Kelompokkan baris per pengawas (yang salah nama dikelompokkan menurut nama yang tertulis).
function kelompokWilayah(rows, peng) {
  const map = new Map();
  rows.forEach(r => {
    const c = cocokPengawas(r, peng);
    const key = c.p ? 'id:' + c.p.id : 'x:' + namaKey(r.nama_pengawas) + '|' + nipKey(r.nip);
    if (!map.has(key)) map.set(key, { p: c.p, saran: c.saran, nama: c.p ? c.p.nama : (r.nama_pengawas || '(tanpa nama)'), nip: c.p ? c.p.nip : r.nip, rows: [] });
    map.get(key).rows.push(r);
  });
  return [...map.values()];
}

async function pageWilayahBinaan(id = 'wilayah_binaan') {
  const W = WIL[id] || WIL.wilayah_binaan;
  $('#ttl').textContent = W.t;
  $('#view').innerHTML = '<div class="card mu">Memuat…</div>';
  let wil, pg;
  try { [wil, pg] = await Promise.all([api('listWilayah', { kat: W.kat }), api('listPengawas')]); }
  catch (e) { $('#view').innerHTML = `<div class="card"><div class="empty" style="color:#b91c1c">${esc(e.message)}</div></div>`; return; }
  if (wil.versi !== 2 || pg.versi !== 2 || wil.kat !== W.kat) {
    $('#view').innerHTML = '<div class="card"><div class="empty" style="color:#b91c1c">Server (Code.gs) belum diperbarui. Pasang Code.gs terbaru lalu deploy versi baru.</div></div>';
    return;
  }
  const peng = pg.rows || [];
  const grup = kelompokWilayah(wil.rows || [], peng);
  const salah = grup.filter(g => !g.p), pensiun = grup.filter(g => g.p && g.p.status === 'Pensiun');
  const kotak = (bg, bd, teks) => `<div style="background:${bg};border:1px solid ${bd};color:#7f1d1d;border-radius:8px;padding:10px 12px;margin-bottom:10px">${teks}</div>`;
  let no = 0;
  const baris = grup.map((g, gi) => {
    const pen = g.p && g.p.status === 'Pensiun';
    const ket = !g.p ? `<div style="color:#b45309;font-size:12px">⚠ Nama tidak sesuai Data Pengawas${g.saran ? '. Mungkin: <b>' + esc(g.saran.nama) + '</b>' : ''}</div>`
      : pen ? '<div style="font-size:12px">⚠ Pengawas sudah pensiun, perlu pengganti</div>'
      : g.p.status === 'Tidak Aktif' ? '<div style="color:#b45309;font-size:12px">Status: Tidak Aktif</div>' : '';
    const tombol = !g.p ? 'Koreksi Nama' : pen ? 'Ganti Pengawas' : 'Edit';
    return g.rows.map((r, i) => `<tr${!g.p ? ' style="background:#fffbeb"' : ''}>
      <td>${++no}</td>
      <td${pen ? ' style="color:#dc2626;font-weight:700"' : ''}>${esc(g.nama)}${i === 0 ? ket : ''}</td>
      <td style="white-space:nowrap">${esc(g.nip||'')}</td><td>${esc(r.npsn||'')}</td><td>${esc(r.nama_sekolah||'')}</td><td>${esc(r.jenjang||'')}</td><td>${esc(r.kecamatan||'')}</td>
      ${isAdm() ? `<td>${i === 0 ? `<button class="btn sm ${g.p && !pen ? 'sec' : ''}" data-grup="${gi}">${tombol}</button>` : ''}</td>` : ''}
    </tr>`).join('');
  }).join('');
  $('#view').innerHTML = `<div class="card">
    ${salah.length ? kotak('#fffbeb', '#f59e0b', `<b>⚠ Peringatan koreksi:</b> ${salah.length} nama pengawas tidak sesuai dengan Data Pengawas Sekolah (${salah.map(g => esc(g.nama)).join('; ')}).${isAdm() ? ' Klik <b>Koreksi Nama</b> untuk memilih ulang.' : ''}`) : ''}
    ${pensiun.length ? kotak('#fef2f2', '#dc2626', `<b>⚠ Pengawas pensiun:</b> ${pensiun.map(g => `${esc(g.nama)} (${g.rows.length} sekolah)`).join('; ')}.${isAdm() ? ' Klik <b>Ganti Pengawas</b>.' : ''}`) : ''}
    <div class="tools"><div class="sp"></div>
      ${isAdm() ? '<button class="btn sec" id="impWilayah">Impor Excel</button> <button class="btn" id="addWilayah">+ Tambah Binaan</button>' : ''}
    </div>
    ${grup.length ? `<div class="tw" style="overflow-x:auto"><table><thead><tr>
      <th>No</th><th>Nama Pengawas</th><th>NIP</th><th>NPSN</th><th>Nama Sekolah</th><th>Jenjang</th><th>Kecamatan</th>${isAdm() ? '<th>Aksi</th>' : ''}
    </tr></thead><tbody>${baris}</tbody></table></div>` : '<div class="empty">Belum ada data. Gunakan Impor Excel atau Tambah Binaan.</div>'}
  </div>`;
  if (grup.length) addSearchPrint('#view', '#view table');
  if ($('#tblPrint')) $('#tblPrint').onclick = () => cetakTabel(isAdm() ? 1 : 0);
  if ($('#impWilayah')) $('#impWilayah').onclick = () => openImportWilayah(id);
  const form = g => openFormWilayah(id, g, peng, grup).catch(e => toast(e.message, 'er'));
  if ($('#addWilayah')) $('#addWilayah').onclick = () => form(null);
  $$('[data-grup]').forEach(b => b.onclick = () => form(grup[+b.dataset.grup]));
}

// Pilih ulang pengawas sekaligus memilih sekolah dari Data Sekolah.
async function openFormWilayah(id, g, peng, grup) {
  const W = WIL[id];
  const aktif = peng.filter(p => p.status !== 'Pensiun');
  if (!aktif.length) throw new Error('Belum ada pengawas yang bisa dipilih. Isi dulu menu Data Pengawas Sekolah.');
  const semua = (await api('list', { entity: 'sekolah' })).rows || [];
  const adaNpsn = new Set(semua.map(s => s.npsn));
  const pilihan = semua.filter(s => W.j.includes(s.jenjang)).map(s => ({ key: s.npsn, nama: s.nama, info: `${s.jenjang} · ${s.kecamatan || '-'} · ${s.npsn}` }))
    .sort((a, b) => a.nama.localeCompare(b.nama));
  const ada = new Set(pilihan.map(s => s.key));
  // sekolah binaan lama yang tidak ada di daftar pilihan tetap ditampilkan agar tidak hilang diam-diam
  grup.forEach(x => x.rows.forEach(r => {
    const key = r.npsn || 'row:' + r.id;
    if (ada.has(key)) return;
    ada.add(key);
    pilihan.push({ key, nama: r.nama_sekolah || '(tanpa nama)', info: adaNpsn.has(r.npsn) ? `${r.jenjang} · ${r.npsn}` : 'tidak ditemukan di Data Sekolah', luar: true });
  }));
  const keyOf = r => r.npsn || 'row:' + r.id;
  const pemilik = {};
  grup.forEach(x => x.rows.forEach(r => pemilik[keyOf(r)] = x));
  const awal = g && g.p && g.p.status !== 'Pensiun' ? g.p : g && g.saran && g.saran.status !== 'Pensiun' ? g.saran : null;
  const html = `${g ? `<p class="mu">Tertulis saat ini: <b>${esc(g.nama)}</b> (${g.rows.length} sekolah)</p>` : ''}
    <div><label for="w_peng">Nama Pengawas <i>*</i></label><select id="w_peng" required style="width:100%"><option value="">— pilih pengawas —</option>
      ${aktif.map(p => `<option value="${esc(p.id)}"${awal && awal.id === p.id ? ' selected' : ''}>${esc(p.nama)}${p.nip ? ' · ' + esc(p.nip) : ''}${p.status === 'Tidak Aktif' ? ' (Tidak Aktif)' : ''}</option>`).join('')}</select></div>
    <div style="margin-top:12px"><label>Sekolah Binaan (dari Data Sekolah) · <span id="w_n">0</span> dipilih</label>
      <input id="w_cari" type="search" placeholder="Cari nama sekolah / kecamatan / NPSN…" style="width:100%;margin:6px 0">
      <div id="w_list" style="max-height:280px;overflow:auto;border:1px solid #cbd5e1;border-radius:8px;padding:6px"></div></div>`;
  let pilih = new Set();
  const grupTujuan = () => grup.find(x => x.p && x.p.id === $('#w_peng').value);
  const m = modal(g ? 'Pilih Ulang Pengawas & Sekolah Binaan' : 'Tambah Wilayah Binaan', html, async () => {
    const pid = $('#w_peng').value;
    const tujuan = grupTujuan();
    const terkait = [...(g ? g.rows : []), ...(tujuan && tujuan !== g ? tujuan.rows : [])];
    const pindah = [...pilih].filter(k => pemilik[k] && pemilik[k] !== g && pemilik[k] !== tujuan);
    const lepas = terkait.filter(r => !pilih.has(keyOf(r)));
    if (!pilih.size && !terkait.length) throw new Error('Pilih minimal satu sekolah');
    const pesan = [];
    if (pindah.length) pesan.push(`${pindah.length} sekolah akan dipindahkan dari pengawas lain.`);
    if (lepas.length) pesan.push(`${lepas.length} sekolah akan dilepas dari binaan.`);
    if (pesan.length && !confirm(pesan.join('\n') + '\n\nLanjutkan?')) throw new Error('Dibatalkan, belum ada yang disimpan.');
    await api('saveWilayah', {
      kat: W.kat, pengawas_id: pid,
      ganti: terkait.map(r => r.id),
      npsn: [...pilih].filter(k => !k.startsWith('row:')),
      tetap: [...pilih].filter(k => k.startsWith('row:')).map(k => k.slice(4))
    });
    toast('Wilayah binaan disimpan', 'ok');
    pageWilayahBinaan(id);
  });
  const hitung = () => { $('#w_n', m).textContent = pilih.size; };
  const gambar = () => {
    const q = $('#w_cari', m).value.toLowerCase(), tujuan = grupTujuan();
    const list = pilihan.filter(s => (!s.luar || pilih.has(s.key) || pemilik[s.key] === g) && (s.nama + ' ' + s.info).toLowerCase().includes(q))
      .sort((a, b) => pilih.has(b.key) - pilih.has(a.key));
    $('#w_list', m).innerHTML = list.map(s => {
      const o = pemilik[s.key];
      return `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;padding:4px 2px"><input type="checkbox" value="${esc(s.key)}"${pilih.has(s.key) ? ' checked' : ''} style="width:auto;margin-top:3px">
        <span>${esc(s.nama)}<br><span class="mu" style="font-size:12px">${esc(s.info)}${o && o !== g && o !== tujuan ? ' · dibina ' + esc(o.nama) : ''}</span></span></label>`;
    }).join('') || '<div class="mu">Tidak ada sekolah yang cocok.</div>';
    hitung();
  };
  const awalPilih = () => {
    const tujuan = grupTujuan();
    pilih = new Set([...(g ? g.rows : []), ...(tujuan ? tujuan.rows : [])].map(keyOf));
    gambar();
  };
  $('#w_peng', m).onchange = awalPilih;
  $('#w_cari', m).oninput = gambar;
  $('#w_cari', m).onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  $('#w_list', m).onchange = e => { const c = e.target; c.checked ? pilih.add(c.value) : pilih.delete(c.value); hitung(); };
  awalPilih();
}

function openImportWilayah(id = 'wilayah_binaan') {
  const W = WIL[id] || WIL.wilayah_binaan;
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.xlsx,.xls';
  input.onchange = () => {
    const targets = [
      {k:'nama_pengawas',l:'Nama Pengawas'},{k:'nip',l:'NIP'},
      {k:'npsn',l:'NPSN'},{k:'nama_sekolah',l:'Nama Sekolah'},
      {k:'jenjang',l:'Jenjang'},{k:'kecamatan',l:'Kecamatan'}
    ];
    showColumnMatch(input.files[0], targets, async data => {
      const r = await api('importWilayah', { rows: data, kat: W.kat });
      toast(r.n + ' data wilayah diimpor ke ' + W.t, 'ok');
      pageWilayahBinaan(id);
    });
  };
  input.click();
}

/* ---------- Data Pengawas Sekolah ---------- */
let PENG_ROWS = [], PENG_SORT = '';   // PENG_SORT: '' (asli) | 'asc' | 'desc'
const PENG_STATUS = ['Aktif', 'Tidak Aktif', 'Pensiun'];
const nipKey = v => String(v || '').replace(/\D/g, '');
const namaKey = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function pengDiurut() {
  const r = PENG_ROWS.slice();
  if (!PENG_SORT) return r;
  const d = PENG_SORT === 'asc' ? 1 : -1;
  return r.sort((a, b) => {
    const x = nipKey(a.nip), y = nipKey(b.nip);
    if (!x && !y) return 0;
    if (!x) return 1;            // NIP kosong selalu di bawah
    if (!y) return -1;
    return d * (x.length - y.length || (x < y ? -1 : x > y ? 1 : 0));
  });
}
function pengBaris() {
  return pengDiurut().map((r, i) => `<tr>
      <td>${i+1}</td>
      <td${r.status === 'Pensiun' ? ' style="color:#dc2626;font-weight:600"' : ''}>${esc(r.nama||'–')}</td>
      <td>${esc(r.nuptk||'–')}</td>
      <td style="white-space:nowrap">${esc(r.nip||'–')}</td>
      <td>${esc(r.jabatan||'–')}</td>
      <td>${esc(r.pangkat_gol||'–')}</td>
      <td>${isAdm()
        ? `<select data-id="${esc(r.id)}" class="st-pengawas">${PENG_STATUS.map(o => `<option${o === r.status ? ' selected' : ''}>${o}</option>`).join('')}</select>`
        : esc(r.status || 'Aktif')}</td>
      ${isAdm() ? `<td style="white-space:nowrap"><button class="btn sm sec" data-ubah="${esc(r.id)}">Edit</button> <button class="btn sm dan" data-hapus="${esc(r.id)}">Hapus</button></td>` : ''}
    </tr>`).join('');
}
function pengIngatkan(nama, n) {
  if (n) alert(`PERINGATAN: ${nama} berstatus Pensiun tetapi masih tercatat membina ${n} sekolah.\n\nNamanya ditandai merah di menu Wilayah Binaan. Silakan pilih pengawas pengganti di sana.`);
}
function pengPasang() {
  $$('.st-pengawas').forEach(sel => {
    sel.onchange = async () => {
      const r = PENG_ROWS.find(x => x.id === sel.dataset.id);
      const lama = r.status || 'Aktif';
      if (sel.value === 'Pensiun' && !confirm(`Tetapkan ${r.nama} sebagai Pensiun?`)) { sel.value = lama; return; }
      sel.disabled = true;
      try {
        const res = await api('updatePengawasStatus', { id: r.id, status: sel.value });
        r.status = sel.value;
        toast('Status diperbarui', 'ok');
        pengIsi();
        if (r.status === 'Pensiun') pengIngatkan(r.nama, res.binaan);
      } catch (e) { sel.value = lama; sel.disabled = false; toast(e.message, 'er'); }
    };
  });
  $$('[data-ubah]').forEach(b => b.onclick = () => openFormPengawas(PENG_ROWS.find(x => x.id === b.dataset.ubah)));
  $$('[data-hapus]').forEach(b => b.onclick = async () => {
    const r = PENG_ROWS.find(x => x.id === b.dataset.hapus);
    if (!confirm(`Hapus data pengawas ${r.nama}?\n\nJika masih punya sekolah binaan, namanya di Wilayah Binaan akan ditandai "perlu koreksi".\nUntuk pengawas yang pensiun, sebaiknya ubah statusnya saja, jangan dihapus.`)) return;
    b.disabled = true;
    try { await api('deletePengawas', { id: r.id }); toast('Data dihapus', 'ok'); pagePengawas(); }
    catch (e) { b.disabled = false; toast(e.message, 'er'); }
  });
}
function pengIsi() {
  const t = $('#view tbody'); if (!t) return;
  t.innerHTML = pengBaris();
  pengPasang();
  const q = $('#tblSearch'); if (q && q.value && q.oninput) q.oninput();      // pertahankan hasil pencarian
}
function pengPanah() { return PENG_SORT === 'asc' ? ' ▲' : PENG_SORT === 'desc' ? ' ▼' : ' ↕'; }
async function pagePengawas() {
  $('#ttl').textContent = 'Data Pengawas Sekolah';
  $('#view').innerHTML = '<div class="card mu">Memuat data…</div>';
  PENG_ROWS = []; PENG_SORT = '';
  let versi = 0;
  try { const r = await api('listPengawas'); PENG_ROWS = r.rows || []; versi = r.versi; }
  catch (e) { $('#view').innerHTML = `<div class="card"><div class="empty" style="color:#b91c1c">${esc(e.message)}</div></div>`; return; }
  const lama = versi !== 2;
  $('#view').innerHTML = `<div class="card">
    ${lama ? '<div class="empty" style="color:#b91c1c">Server (Code.gs) belum diperbarui. Pasang Code.gs terbaru lalu deploy versi baru.</div>' : ''}
    <div class="tools">
      <div class="sp"></div>
      ${isAdm() && !lama ? '<button class="btn sec" id="impPengawas">Impor Excel</button> <button class="btn" id="addPengawas">+ Tambah</button>' : ''}
    </div>
    ${PENG_ROWS.length ? `<div class="tw" style="overflow-x:auto"><table><thead><tr>
      <th>No</th><th>Nama</th><th>NUPTK</th>
      <th id="thNip" style="cursor:pointer;user-select:none;white-space:nowrap" title="Klik untuk mengurutkan berdasarkan NIP">NIP<span id="nipArrow">${pengPanah()}</span></th>
      <th>Jabatan</th><th>Pangkat/Gol</th><th>Status Keaktifan</th>${isAdm() ? '<th>Aksi</th>' : ''}
    </tr></thead><tbody>${pengBaris()}</tbody></table></div>` : '<div class="empty">Belum ada data pengawas. Gunakan Impor Excel atau Tambah.</div>'}
  </div>`;
  if (PENG_ROWS.length) addSearchPrint('#view', '#view table');
  if ($('#tblPrint')) $('#tblPrint').onclick = () => cetakTabel(isAdm() ? 1 : 0);
  if ($('#impPengawas')) $('#impPengawas').onclick = () => openImportPengawas();
  if ($('#addPengawas')) $('#addPengawas').onclick = () => openFormPengawas();
  if ($('#thNip')) $('#thNip').onclick = () => {
    PENG_SORT = PENG_SORT === '' ? 'asc' : PENG_SORT === 'asc' ? 'desc' : '';   // urut naik -> turun -> semula
    $('#nipArrow').textContent = pengPanah();
    pengIsi();
  };
  pengPasang();
}
/* Cetak tabel tanpa kolom Aksi; pilihan status dicetak sebagai teks. */
function cetakTabel(buang) {
  const t = $('#view table').cloneNode(true);
  const asli = $$('#view table select');
  $$('select', t).forEach((s, i) => s.replaceWith(asli[i].value));
  $$('tr', t).forEach(tr => {
    if (tr.style.display === 'none') return tr.remove();
    for (let i = 0; i < buang; i++) tr.lastElementChild.remove();
  });
  const w = window.open('', '_blank');
  if (!w) return toast('Izinkan pop-up untuk mencetak', 'er');
  const judul = esc($('#ttl').textContent);
  const n = t.rows[0] ? t.rows[0].cells.length : 0, fs = n > 14 ? 8 : n > 10 ? 9 : n > 7 ? 10 : 12;
  w.document.write(`<html><head><meta charset="utf-8"><title>${judul}</title><style>@page{size:${n > 7 ? '330mm 215mm' : '215mm 330mm'};margin:10mm}*{box-sizing:border-box}body{font-family:Arial;font-size:${fs}px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:4px 5px;text-align:left;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}th{background:#eef2f7}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><h2>${judul}</h2>${t.outerHTML}</body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 300);
}

/* ---------- update manual data guru & pegawai ---------- */
const UPD_IDS = ['pegawai', 'guru'];
const UPD_META = { pegawai: { t: 'Data Pegawai Disdik', ico: '👥' }, guru: { t: 'Data Guru', ico: '👨‍🏫' } };
const updKey = id => 'diko_upd:' + ((S.user && S.user.username) || '') + ':' + id;
function updInfo(id) { try { return JSON.parse(localStorage.getItem(updKey(id)) || 'null'); } catch (e) { return null; } }
function updText(id) {
  const i = updInfo(id);
  if (!i) return 'Belum pernah diperbarui manual di perangkat ini';
  return i.n.toLocaleString('id-ID') + ' data · diperbarui ' + new Date(i.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}
// Ambil data terbaru dari server (melewati cache), timpa cache lokal, catat waktunya.
async function refreshEntity(id) {
  const rows = (await api('list', { entity: id }, true)).rows || [];
  try { localStorage.setItem(updKey(id), JSON.stringify({ t: Date.now(), n: rows.length })); } catch (e) {}
  return rows;
}
async function pageUpdateData() {
  $('#ttl').textContent = 'Update Data Guru & Pegawai';
  const ids = UPD_IDS.filter(k => S.schema[k]);
  if (!ids.length) { $('#view').innerHTML = '<div class="card err">Anda tidak memiliki akses ke data ini.</div>'; return; }
  $('#view').innerHTML = `<div class="card"><b>Ambil data terbaru dari server</b>
    <p class="mu" style="margin:6px 0 0">Gunakan bila data guru atau pegawai di layar belum sama dengan yang ada di server, misalnya setelah impor Dapodik atau perubahan oleh admin lain. Data lama diganti hanya jika pengambilan berhasil; bila gagal, data lama tetap dipakai.</p>
    ${ids.length > 1 ? '<p style="margin:14px 0 0"><button class="btn" id="updall">↻ Perbarui semua</button></p>' : ''}</div>
    ${ids.map(k => `<div class="card" data-u="${k}"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <div style="font-size:28px">${UPD_META[k].ico}</div>
      <div style="flex:1;min-width:200px"><b>${UPD_META[k].t}</b><div class="mu sm" data-i>${esc(updText(k))}</div></div>
      <button class="btn${ids.length > 1 ? ' sec' : ''}" data-go="${k}">↻ Perbarui</button></div>
      <div class="msg" data-m hidden></div></div>`).join('')}`;
  const run = async list => {
    $$('[data-go],#updall').forEach(b => b.disabled = true);
    for (const k of list) {
      const box = $(`[data-u="${k}"]`), m = $('[data-m]', box), btn = $('[data-go]', box);
      btn.textContent = 'Memperbarui…'; m.hidden = true;
      try {
        const rows = await refreshEntity(k);
        $('[data-i]', box).textContent = updText(k);
        m.className = 'msg ok'; m.textContent = '✓ Berhasil. ' + rows.length.toLocaleString('id-ID') + ' data terbaru sudah dimuat.';
      } catch (x) { m.className = 'msg'; m.textContent = x.message + ' Data lama tetap dipakai.'; }
      m.hidden = false; btn.textContent = '↻ Perbarui';
    }
    $$('[data-go],#updall').forEach(b => b.disabled = false);
  };
  $$('[data-go]').forEach(b => b.onclick = () => run([b.dataset.go]));
  if ($('#updall')) $('#updall').onclick = () => run(ids);
}

/* ---------- kepala sekolah / Plt. pada data guru ---------- */
// Kolom "Jabatan Kepala Sekolah" (nilai Ya/Tidak) dicari dari skema Data Guru berdasarkan label/kunci.
function kepsekCol() {
  const fl = (S.schema.guru && S.schema.guru.fields) || [];
  const f = fl.find(x => !['jenis_ptk', 'jabatan_ptk', 'jabatan'].includes(x.k) && x.t !== 'ref' && (/kepala\s*sekolah|kepsek/i.test(x.l || '') || /kepsek|kepala/i.test(x.k)));
  return f ? f.k : 'jabatan_kepsek';
}
// Sekolah dianggap punya kepala sekolah bila Jabatan/Jenis PTK-nya "Kepala Sekolah".
const isKsPtk = g => /kepala\s*sekolah/i.test(String(g.jabatan_ptk || '') + ' ' + String(g.jenis_ptk || ''));
// Tanpa kepala sekolah di Jabatan PTK: kolom Jabatan Kepala Sekolah bernilai "Ya" = Plt. Kepala Sekolah.
const isKsPlt = g => /^(ya|y|true|1)$/i.test(String(g[kepsekCol()] == null ? '' : g[kepsekCol()]).trim());

async function pageEntity(id) {
  const ent = S.schema[id]; $('#ttl').textContent = ent.title;
  $('#view').innerHTML = '<div class="card mu">Memuat…</div>';
  const rows = (await api('list', { entity: id })).rows.slice().reverse();
  V = { id, ent, rows, q: '', flt: {}, page: 1, reload: async () => { V.rows = (await api('list', { entity: id })).rows.slice().reverse(); drawTable(); } };
  const flts = ent.fields.filter(f => f.flt && f.t === 'select');
  $('#view').innerHTML = `<div id="extra"></div><div class="card"><div class="tools"><input id="q" type="search" placeholder="Cari…">
    ${flts.map(f => `<select data-f="${f.k}"><option value="">Semua ${esc(f.l)}</option>${f.o.map(o => `<option>${esc(o)}</option>`).join('')}</select>`).join('')}
    <div class="sp"></div>${UPD_IDS.includes(id) ? '<button class="btn sec" id="rfr" title="Ambil data terbaru dari server">↻ Perbarui</button>' : ''}${ent.imp && !RO() ? '<button class="btn sec" id="imp">Impor Excel</button>' : ''}${id === 'guru' ? '<button class="btn sec" id="xjn">⬇ Excel Sekolah per Jenjang</button>' : ''}${id === 'sekolah' && S.user.role !== 'sekolah' ? '<button class="btn sec" id="rks">📊 Rekap Sekolah</button>' : ''}<button class="btn sec" id="exp">Ekspor CSV</button>${ent.ops.includes('create') && !RO() ? '<button class="btn" id="add">+ Tambah</button>' : ''}</div><div id="tbl"></div></div>`;
  $('#q').oninput = e => { V.q = e.target.value; V.page = 1; drawTable(); };
  $$('[data-f]').forEach(s => s.onchange = () => { V.flt[s.dataset.f] = s.value; V.page = 1; drawTable(); });
  $('#exp').onclick = exportCSV;
  if ($('#xjn')) $('#xjn').onclick = openExcelJenjang;
  if ($('#rks')) $('#rks').onclick = openRekapSekolah;
  if ($('#imp')) $('#imp').onclick = openImport;
  if ($('#rfr')) $('#rfr').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { V.rows = (await refreshEntity(id)).slice().reverse(); drawTable(); toast('Data diperbarui: ' + V.rows.length + ' data', 'ok'); }
    catch (x) { toast(x.message + ' Data lama tetap dipakai.', 'er'); }
    b.disabled = false;
  };
  if ($('#add')) $('#add').onclick = () => openForm(null);
  $('#tbl').onclick = onTblClick;
  drawTable();
}
function filtered() {
  const q = V.q.toLowerCase();
  return V.rows.filter(r => {
    for (const k in V.flt) if (V.flt[k] && r[k] !== V.flt[k]) return false;
    if (!q) return true;
    return V.ent.fields.some(f => !f.v && String(f.t === 'ref' ? refName(r[f.k]) : (r[f.k] || '')).toLowerCase().includes(q));
  });
}
function drawTable() {
  const ent = V.ent, list = filtered(), can = o => !RO() && ent.ops.includes(o);
  if (V.id === 'rombel') {
    $('#extra').innerHTML = '<div class="card mu" style="margin-bottom:12px">Ringkasan jumlah rombel per sekolah (hanya negeri yang dihitung untuk kebutuhan guru). Impor mendukung format 1 baris per sekolah dengan kolom <b>Jumlah Rombel</b>.</div>';
    // Aggregate by npsn + tahun_ajaran
    const groups = {};
    list.forEach(r => {
      const key = (r.npsn_sekolah || r.npsn || '') + '|' + (r.tahun_ajaran || '');
      if (!groups[key]) {
        groups[key] = {
          npsn: r.npsn_sekolah || r.npsn, nama: refName(r.npsn_sekolah || r.npsn) || r.npsn_sekolah || r.npsn, jenjang: r.jenjang, tahun: r.tahun_ajaran,
          count: 0, siswa: 0, ids: [], rows: []
        };
      }
      groups[key].count++;
      groups[key].siswa += Number(r.jumlah_siswa) || 0;
      groups[key].ids.push(r.id);
      groups[key].rows.push(r);
    });
    const gList = Object.values(groups).sort((a,b) => (a.nama||'').localeCompare(b.nama||''));
    const per = 15, pages = Math.max(1, Math.ceil(gList.length / per));
    if (V.page > pages) V.page = pages;
    const slice = gList.slice((V.page - 1) * per, V.page * per);
    $('#tbl').innerHTML = gList.length ? `<div class="tw"><table><thead><tr>
      <th>#</th><th>Sekolah</th><th>Jenjang</th><th>Tahun Ajaran</th><th>Jumlah Rombel</th><th>Total Siswa</th><th></th>
    </tr></thead><tbody>
    ${slice.map((g, i) => `<tr>
      <td>${(V.page - 1) * per + i + 1}</td>
      <td>${esc(g.nama)}</td>
      <td><span class="badge">${esc(g.jenjang || '–')}</span></td>
      <td>${esc(g.tahun || '–')}</td>
      <td><b>${g.count}</b></td>
      <td>${g.siswa}</td>
      <td class="act"><button class="btn sm sec" data-a="rombel-detail" data-key="${esc(g.npsn + '|' + g.tahun)}">Lihat Rombel</button></td>
    </tr>`).join('')}
    </tbody></table></div>
    <div class="pager"><span>${gList.length} sekolah</span><button class="btn sm sec" data-a="prev"${V.page <= 1 ? ' disabled' : ''}>‹</button><span>${V.page} / ${pages}</span><button class="btn sm sec" data-a="next"${V.page >= pages ? ' disabled' : ''}>›</button></div>`
    : '<div class="empty">Belum ada data rombel.</div>';
    return;
  }
  if (V.id === 'mediasi') {
    $('#extra').innerHTML = '<div class="card" style="margin-bottom:12px;background:#eff6ff;border-color:#bfdbfe"><b>Alur Mediasi Perceraian:</b> Gunakan tombol di kolom aksi untuk mencetak dokumen: <b>Undangan</b>, <b>BA Mediasi</b>, <b>Pernyataan Gagal</b>, dan <b>Pelimpahan</b>.</div>';
  }
  if (V.id === 'pegawai') {
    // Sorting khusus pegawai
    const order = ['kepala dinas', 'sekretaris', 'kepala bidang', 'kepala sub bagian', 'kepala seksi', 'staf pns', 'staf pppk', 'staf pppk paruh waktu', 'jabatan fungsional'];
    const rank = r => {
      const j = (r.jabatan || '').toLowerCase();
      const st = (r.status || '').toLowerCase();
      for (let i = 0; i < order.length; i++) if (j.includes(order[i]) || (order[i].includes('staf') && st.includes(order[i].replace('staf ','')))) return i;
      if (st.includes('pns')) return 5;
      if (st.includes('pppk paruh')) return 7;
      if (st.includes('pppk')) return 6;
      return 99;
    };
    list.sort((a, b) => rank(a) - rank(b) || (a.nama||'').localeCompare(b.nama||''));
    const per = 15;
    const pages = Math.max(1, Math.ceil(list.length / per)); if (V.page > pages) V.page = pages;
    const slice = list.slice((V.page - 1) * per, V.page * per);
    const waBtn = r => {
      const hp = (r.no_hp || '').replace(/\D/g, '');
      if (!hp) return '';
      const num = hp.startsWith('0') ? '62' + hp.slice(1) : hp;
      return `<a class="btn sm" href="https://wa.me/${num}" target="_blank" rel="noopener">📞 WA</a>`;
    };
    $('#tbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr>
      <th>#</th><th>Foto</th><th>Nama</th><th>NIP</th><th>Jabatan</th><th>Status</th><th></th>
    </tr></thead><tbody>
    ${slice.map((r, i) => `<tr>
      <td>${(V.page - 1) * per + i + 1}</td>
      <td><img src="${esc(r.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(r.nama||'') + '&background=1a56db&color=fff&size=40')}" style="width:40px;height:40px;border-radius:50%;object-fit:cover" alt=""></td>
      <td><b>${esc(r.nama||'')}</b></td>
      <td>${esc(r.nip||'–')}</td>
      <td>${esc(r.jabatan||'–')}</td>
      <td>${cell({t:'select'}, r.status)}</td>
      <td class="act">${waBtn(r)} <button class="btn sm sec" data-a="view" data-id="${esc(r.id)}">Detail</button> ${RO() ? '' : `<button class="btn sm sec" data-a="edit" data-id="${esc(r.id)}">Ubah</button>`}</td>
    </tr>`).join('')}
    </tbody></table></div>
    <div class="pager"><span>${list.length} pegawai</span><button class="btn sm sec" data-a="prev"${V.page <= 1 ? ' disabled' : ''}>‹</button><span>${V.page} / ${pages}</span><button class="btn sm sec" data-a="next"${V.page >= pages ? ' disabled' : ''}>›</button></div>`
    : '<div class="empty">Belum ada data pegawai.</div>';
    return;
  }
  // normal table for other entities
  let cols = ent.fields.filter(f => !f.h && !f.v);
  if (V.id === 'kepsek') {
    cols = cols.filter(f => ['nama','npsn_sekolah','status_kepsek','jenjang'].includes(f.k));
  }
  const per = 15;
  const pages = Math.max(1, Math.ceil(list.length / per)); if (V.page > pages) V.page = pages;
  const slice = list.slice((V.page - 1) * per, V.page * per);
  const act = r => {
    let a = `<button class="btn sm sec" data-a="view" data-id="${esc(r.id)}">Detail</button> `;
    if (V.id === 'sekolah') {
      a += `<button class="btn sm" data-a="guru-sekolah" data-npsn="${esc(r.npsn)}">Daftar Guru</button> `;
    }
    if (V.id === 'mediasi' && !RO()) {
      a += `<button class="btn sm" data-a="undangan" data-id="${esc(r.id)}">Undangan</button> `;
      a += `<button class="btn sm" data-a="ba" data-id="${esc(r.id)}">BA Mediasi</button> `;
      a += `<button class="btn sm sec" data-a="pernyataan" data-id="${esc(r.id)}">Pernyataan Gagal</button> `;
      a += `<button class="btn sm" data-a="pelimpahan" data-id="${esc(r.id)}">Pelimpahan</button> `;
    }
    if (V.id === 'mutasi') a += `<button class="btn sm" data-a="berkas" data-id="${esc(r.id)}">Berkas</button> `;
    if (V.id === 'mutasi' && can('update')) a += `<button class="btn sm" data-a="proses" data-id="${esc(r.id)}">Proses</button> `;
    if (V.id === 'pendaftaran' && r.status === 'Menunggu' && !RO()) a += `<button class="btn sm" data-a="ok" data-id="${esc(r.id)}">Setujui</button> <button class="btn sm sec" data-a="no" data-id="${esc(r.id)}">Tolak</button> `;
    if (can('update')) a += `<button class="btn sm sec" data-a="edit" data-id="${esc(r.id)}">Ubah</button> `;
    if (can('delete')) a += `<button class="btn sm dan" data-a="del" data-id="${esc(r.id)}">Hapus</button>`;
    return a;
  };
  $('#tbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th>#</th>${cols.map(f => `<th>${esc(f.l)}</th>`).join('')}<th></th></tr></thead><tbody>
    ${slice.map((r, i) => `<tr><td>${(V.page - 1) * per + i + 1}</td>${cols.map(f => `<td>${cell(f, r[f.k])}</td>`).join('')}<td class="act">${act(r)}</td></tr>`).join('')}</tbody></table></div>
    <div class="pager"><span>${list.length} data</span><button class="btn sm sec" data-a="prev"${V.page <= 1 ? ' disabled' : ''}>‹</button><span>${V.page} / ${pages}</span><button class="btn sm sec" data-a="next"${V.page >= pages ? ' disabled' : ''}>›</button></div>`
    : '<div class="empty">Belum ada data.</div>';
}

/* Berkas persyaratan mutasi yang diunggah guru (lembar "Syarat-syarat": Ada / Tidak Ada) */
async function openBerkasMutasi(rec) {
  const r = await api('mutasiBerkasList', { mutasi_id: rec.id });
  const by = {}; r.files.forEach(f => { by[f.kode] = f; });
  const ada = r.defs.filter(d => by[d.k]).length;
  const m = modal('Berkas Persyaratan — ' + (rec.nama || ''), `<p class="mu" style="margin-top:0">Terunggah <b>${ada}</b> dari ${r.defs.length} syarat.</p>
    <div class="tw"><table><thead><tr><th>NO</th><th>Syarat-syarat</th><th>Ada</th><th>Tidak Ada</th><th></th></tr></thead><tbody>${r.defs.map((d, i) => `<tr><td>${i + 1}.</td><td style="min-width:200px">${esc(d.l)}</td>
      <td style="text-align:center">${by[d.k] ? '✔' : ''}</td><td style="text-align:center">${by[d.k] ? '' : '✔'}</td>
      <td class="act">${by[d.k] ? `<button type="button" class="btn sm sec" data-fid="${esc(by[d.k].id)}">Lihat</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`, async () => {}, { ok: 'Tutup', cancel: 'Tutup' });
  m.addEventListener('click', async e => {
    const b = e.target.closest('[data-fid]'); if (!b) return;
    e.preventDefault();
    const w = window.open('', '_blank');
    try {
      const f = await api('mutasiBerkasFile', { id: b.dataset.fid });
      const bin = atob(f.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
      if (w) w.location = url; else window.open(url, '_blank');
    } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
  });
}
/* Verifikasi / ubah status permohonan mutasi (Admin Mutasi, Admin Dinas, Super Admin) */
function openProsesMutasi(rec) {
  const f = k => (V.ent.fields.find(x => x.k === k) || {});
  const st = f('status').o || [];
  const m = modal('Proses Mutasi — ' + (rec.nama || ''), `
    <p class="mu" style="margin-top:0">${esc(refName(rec.npsn_asal) || rec.npsn_asal || '–')} → <b>${esc(refName(rec.npsn_tujuan) || rec.npsn_tujuan || '–')}</b> · ${esc(rec.jenis || '')}</p>
    <div class="fg">
      <div class="full"><label>Status</label><select id="pm_st">${st.map(o => `<option${o === rec.status ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
      <div class="full"><label>No. SK Mutasi (isi bila sudah terbit)</label><input id="pm_sk" value="${esc(rec.no_sk || '')}"></div>
    </div>
    <p class="mu">Alur: Diusulkan → Diverifikasi (berkas &amp; data guru sudah dicocokkan) → Disetujui → Selesai (SK terbit). Pemohon akan melihat status terbaru di Modul Guru. Lengkapi SK di menu <a href="#/sk_mutasi">SK Mutasi</a>.</p>`,
    async mm => {
      await api('save', { entity: 'mutasi', data: { id: rec.id, status: $('#pm_st', mm).value, no_sk: $('#pm_sk', mm).value.trim() } });
      clearCache(); toast('Status mutasi diperbarui', 'ok');
      await V.reload();
    }, { ok: 'Simpan' });
  return m;
}
async function onTblClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (RO() && ['edit','del','ok','no','undangan','ba','pernyataan','pelimpahan'].includes(a)) return;
  if (a === 'prev') { V.page--; return drawTable(); }
  if (a === 'next') { V.page++; return drawTable(); }
  if (a === 'rombel-detail') {
    const key = b.dataset.key;
    const [npsn, tahun] = key.split('|');
    const detailRows = V.rows.filter(r => r.npsn === npsn && (r.tahun_ajaran || '') === tahun);
    const html = detailRows.length ? `<div class="tw" style="max-height:400px"><table><thead><tr><th>Nama Rombel</th><th>Tingkat</th><th>Jumlah Siswa</th><th></th></tr></thead><tbody>
      ${detailRows.map(r => `<tr><td>${esc(r.nama_rombel || '–')}</td><td>${esc(r.tingkat || '–')}</td><td>${esc(r.jumlah_siswa || '–')}</td>
      <td class="act"><button class="btn sm sec" data-a="view" data-id="${esc(r.id)}">Detail</button> ${RO() ? '' : `<button class="btn sm sec" data-a="edit" data-id="${esc(r.id)}">Ubah</button> <button class="btn sm dan" data-a="del" data-id="${esc(r.id)}">Hapus</button>`}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">Tidak ada rombel.</div>';
    modal('Detail Rombel — ' + esc(refName(npsn) || npsn), html, async () => {}, { ok: 'Tutup', cancel: 'Batal' });
    return;
  }
  const rec = V.rows.find(r => r.id === b.dataset.id);
  try {
    if (a === 'view') return openView(rec);
    if (a === 'berkas') return openBerkasMutasi(rec);
    if (a === 'proses') return openProsesMutasi(rec);
  if (a === 'guru-sekolah') {
    const npsn = b.dataset.npsn;
    const nama = refName(npsn);
    const gurus = (await api('list', { entity: 'guru' })).rows.filter(g => g.npsn_sekolah === npsn);
    // Kepala sekolah di baris 1. Jika Jabatan PTK tidak ada yang Kepala Sekolah,
    // guru dengan kolom Jabatan Kepala Sekolah = Ya dianggap Plt. Kepala Sekolah.
    const adaKepsek = gurus.some(isKsPtk);
    gurus.forEach(g => { g._peran = adaKepsek ? (isKsPtk(g) ? 'Kepala Sekolah' : '') : (isKsPlt(g) ? 'Plt. Kepala Sekolah' : ''); });
    gurus.sort((a, b) => (b._peran ? 1 : 0) - (a._peran ? 1 : 0));   // sort stabil: urutan lain tetap
    const html = gurus.length ? `<div class="tw" style="max-height:400px"><table><thead><tr><th>Nama</th><th>NIP</th><th>Status</th><th>Mapel</th></tr></thead><tbody>
      ${gurus.map(g => `<tr data-gid="${esc(g.id)}" tabindex="0" role="button" style="cursor:pointer" title="Klik untuk melihat profil"><td><a href="#" style="font-weight:600">${esc(g.nama)}</a>${g._peran ? ` <span class="badge ${g._peran === 'Kepala Sekolah' ? 'ok' : 'wr'}">${esc(g._peran)}</span>` : ''}</td><td>${esc(g.nip||'–')}</td><td>${esc(g.status||'–')}</td><td>${esc(g.mapel||'–')}</td></tr>`).join('')}
    </tbody></table></div><p class="mu">${gurus.length} guru · klik nama untuk melihat profil</p>` : '<div class="empty">Belum ada data guru di sekolah ini.</div>';
    const m = modal('Daftar Guru — ' + nama, html, async () => {}, { ok: 'Tutup', cancel: 'Batal' });
    const bukaProfil = e => {
      const tr = e.target.closest('[data-gid]'); if (!tr) return;
      e.preventDefault();
      const g = gurus.find(x => x.id === tr.dataset.gid);
      if (g) openGuruProfile(g);
    };
    m.addEventListener('click', bukaProfil);
    m.addEventListener('keydown', e => { if (e.key === 'Enter') bukaProfil(e); });
    return;
  }
    if (a === 'undangan') return cetakUndangan(rec);
    if (a === 'ba') return cetakBA(rec);
    if (a === 'pernyataan') return cetakPernyataan(rec);
    if (a === 'pelimpahan') return cetakPelimpahan(rec);
    if (a === 'edit') return openForm(rec);
    if (a === 'del') { if (confirm('Hapus data ini? Tindakan tidak dapat dibatalkan.')) { await api('remove', { entity: V.id, id: rec.id }); clearCache(); toast('Data dihapus', 'ok'); await V.reload(); } return; }
    if (a === 'ok') { if (confirm('Setujui pendaftaran ' + rec.nama + '? Data sekolah, kepala sekolah, dan akun login akan dibuat.')) { await api('approve', { id: rec.id }); toast('Pendaftaran disetujui', 'ok'); S.refs = (await api('refs')).refs; await V.reload(); } return; }
    if (a === 'no') { const c = prompt('Alasan penolakan (akan terlihat oleh pendaftar):'); if (c === null) return; await api('reject', { id: rec.id, catatan: c }); toast('Pendaftaran ditolak'); await V.reload(); }
  } catch (er) { toast(er.message, 'er'); }
}

function openView(rec) {
  const body = V.ent.fields.filter(f => !f.v && !f.calc || f.calc).map(f => {
    if (f.k === 'foto' && rec[f.k]) {
      return `<dt>${esc(f.l)}</dt><dd><img src="${esc(rec[f.k])}" style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid #e0e7ff" alt="Foto"></dd>`;
    }
    return `<dt>${esc(f.l)}</dt><dd>${cell(f, rec[f.k])}</dd>`;
  }).join('');
  modal('Detail', `<dl>${body}</dl>`, async () => {}, { ok: 'Tutup', cancel: 'Batal' });
}
function openGuruProfile(g) {
  const ent = S.schema.guru;
  if (!ent) return toast('Skema data guru tidak tersedia', 'er');
  const foto = g.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(g.nama || '') + '&background=1a56db&color=fff&size=120';
  const rows = ent.fields.filter(f => (!f.v || f.calc) && f.k !== 'foto')
    .map(f => `<dt>${esc(f.l)}</dt><dd>${cell(f, g[f.k])}</dd>`).join('');
  modal('Profil Guru', `<div style="text-align:center;margin-bottom:16px">
      <img src="${esc(foto)}" alt="" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:4px solid #e0e7ff">
      <h3 style="margin:10px 0 2px">${esc(g.nama)}</h3>
      <div class="mu">${g.nip ? 'NIP ' + esc(g.nip) : 'Tanpa NIP'}</div></div>
    <dl>${rows}</dl>`, async () => {}, { ok: 'Tutup', cancel: 'Kembali' });
}
function openForm(rec) {
  const ent = V.ent, isNew = !rec, r = rec || {}, sek = S.user.role === 'sekolah';
  const flds = ent.fields.filter(f => !f.calc && !(sek && (f.k === ent.scope || f.adm)) && !((V.id === 'rombel' || V.id === 'guru') && f.k === 'jenjang'));
  const hasGeo = flds.some(f => f.k === 'lat') && flds.some(f => f.k === 'lng');
  let body = (ent.pick ? pickerHTML() : '') + flds.map(f => fieldWrap(f, isNew ? (f.def || '') : r[f.k], f.t === 'password' ? isNew : f.r)).join('');
  if (hasGeo) body += geoBtn();
  const m = modal((isNew ? 'Tambah ' : 'Ubah ') + ent.title, `<div class="fg">${body}</div>`, async mm => {
    const data = isNew ? {} : { id: r.id };
    flds.forEach(f => data[f.k] = $('#f_' + f.k, mm).value);
    if (sek && ent.scope && isNew) data[ent.scope] = S.user.npsn;
    await api('save', { entity: V.id, data });
    clearCache(); toast('Data tersimpan', 'ok');
    if (V.id === 'sekolah') S.refs = (await api('refs')).refs;
    await V.reload();
  });
  bindGeo(m);
  if (ent.pick) bindPicker(m, ent);
  // Buat semua select ref (sekolah) bisa diketik
  setTimeout(() => {
    $$('select', m).forEach(sel => {
      if (sel.id && sel.id.startsWith('f_') && sel.options.length > 8) {
        makeSearchableSelect(sel, 'Ketik untuk mencari…');
      }
    });
  }, 100);
  if (V.id === 'users') {
    const rs = $('#f_role', m), t = () => { $('#w_npsn_sekolah', m).style.display = rs.value === 'sekolah' ? '' : 'none'; };
    rs.onchange = t; t();
    if (!isNew) $('#f_password', m).placeholder = 'Kosongkan jika tidak diubah';
    $('#w_password', m).insertAdjacentHTML('beforeend', SHOWPW + '<button type="button" class="btn sec sm" id="gen" style="margin-top:6px">Buat password acak</button><div class="mu" style="font-size:12px;margin-top:4px">Password asli tidak bisa dilihat (disimpan sebagai hash). Jika pengguna lupa, buat password baru di sini lalu sampaikan kepadanya.</div>');
    bindShow(m);
    $('#gen', m).onclick = () => {
      const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
      const p = [...crypto.getRandomValues(new Uint32Array(12))].map(x => a[x % a.length]).join('');
      const i = $('#f_password', m); i.type = 'text'; i.value = p; $('[data-show]', m).checked = true;
    };

    // Tambahan: tarik dari Pegawai Disdik + foto
    const extra = `<div class="full" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
      <label>Tarik data dari Pegawai Disdik (opsional)</label>
      <select id="pickPegawai"><option value="">— isi manual —</option></select>
      <div style="margin-top:8px"><label>Foto Profil (opsional)</label>
        <input type="file" id="userFoto" accept="image/*">
        <div id="fotoPrev" style="margin-top:6px"></div>
      </div>
    </div>`;
    $('.fg', m).insertAdjacentHTML('beforeend', extra);

    // Load pegawai list
    api('list', { entity: 'pegawai' }).then(r => {
      const sel = $('#pickPegawai', m);
      sel.innerHTML = '<option value="">— isi manual —</option>' + r.rows.map(p => `<option value="${esc(p.id)}">${esc(p.nama)} (${esc(p.nip||'–')})</option>`).join('');
      makeSearchableSelect(sel, 'Ketik nama atau NIP pegawai…');
    });
    $('#pickPegawai', m).onchange = async e => {
      if (!e.target.value) {
        $('#fotoPrev', m).innerHTML = '';
        return;
      }
      const peg = (await api('list', { entity: 'pegawai' })).rows.find(x => x.id === e.target.value);
      if (peg) {
        if ($('#f_nama', m)) $('#f_nama', m).value = peg.nama || '';
        if ($('#f_username', m) && isNew) $('#f_username', m).value = (peg.nip || '').replace(/\D/g,'') || '';
        if (peg.foto) {
          $('#fotoPrev', m).innerHTML = `<img src="${peg.foto}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #e2e8f0">`;
          let hid = $('#f_foto', m);
          if (!hid) {
            hid = document.createElement('input');
            hid.type = 'hidden';
            hid.id = 'f_foto';
            $('.fg', m).appendChild(hid);
          }
          hid.value = peg.foto;
        } else {
          $('#fotoPrev', m).innerHTML = '<span class="mu">Pegawai ini belum memiliki foto</span>';
        }
      }
    };
    $('#userFoto', m).onchange = function() {
      const f = this.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = async e => {
        $('#fotoPrev', m).innerHTML = `<img src="${e.target.result}" style="width:64px;height:64px;border-radius:50%;object-fit:cover">`;
        // simpan base64 sementara (bisa dikirim ke backend jika didukung)
      };
      reader.readAsDataURL(f);
    };
  }
}
/* ---------- cari pegawai/guru -> profil terisi otomatis ---------- */
function pickerHTML() {
  return `<div class="full" id="pk"><label for="pkq">Cari pegawai / guru (ketik nama, NIP, atau NIK)</label>
    <input id="pkq" type="search" autocomplete="off" placeholder="Ketik minimal 2 huruf nama…">
    <div id="pkr" class="tw" style="max-height:230px;display:none;margin-top:6px"></div>
    <div id="pki" class="mu" style="font-size:12px;margin-top:4px">Pilih dari hasil pencarian agar profil terisi otomatis (masih bisa diubah). Jika tidak ditemukan, isi manual di bawah.</div></div>`;
}
function bindPicker(m, ent) {
  const q = $('#pkq', m), box = $('#pkr', m), info = $('#pki', m);
  let timer = 0, seq = 0, rows = [];
  const fill = p => {
    Object.keys(ent.pick).forEach(fk => {
      const el = $('#f_' + fk, m), val = p[ent.pick[fk]] || '';
      if (!el || (val === '' && fk !== 'nama')) return;
      if (el.tagName === 'SELECT') { if ([...el.options].some(o => o.value === val)) el.value = val; }
      else el.value = val;
    });
    info.innerHTML = `Terisi dari <b>${esc(p.src)}</b>: ${esc(p.nama)}. Periksa kembali isiannya, lalu simpan.`;
    box.style.display = 'none'; q.value = '';
  };
  q.oninput = () => {
    clearTimeout(timer);
    const v = q.value.trim();
    if (v.length < 2) { box.style.display = 'none'; return; }
    timer = setTimeout(async () => {
      const my = ++seq;
      box.style.display = ''; box.innerHTML = '<div class="mu" style="padding:8px">Mencari…</div>';
      try {
        const r = await api('cari', { entity: V.id, q: v });
        if (my !== seq) return;
        rows = r.rows;
        box.innerHTML = rows.length
          ? `<table><tbody>${rows.map((p, i) => `<tr><td><b>${esc(p.nama)}</b><br><span class="mu">${esc(p.nip || p.nik || p.nuptk || 'tanpa NIP')} · ${esc(p.src)}${p.info ? ' · ' + esc(p.info) : ''}</span></td><td>${esc(p.jabatan)}<br><span class="mu">${esc(p.unit)}</span></td><td><button type="button" class="btn sm" data-i="${i}">Pilih</button></td></tr>`).join('')}</tbody></table>`
          : '<div class="empty">Tidak ditemukan. Isi data secara manual di bawah.</div>';
      } catch (e) { if (my === seq) box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    }, 300);
  };
  q.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  box.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) fill(rows[Number(b.dataset.i)]); };
}

function exportCSV() {
  const fl = V.ent.fields.filter(f => !f.v), list = filtered();
  const q = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v) && isNaN(Number(v))) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const lines = [fl.map(f => q(f.l)).join(',')].concat(list.map(r => fl.map(f => q(f.t === 'ref' ? refName(r[f.k]) : r[f.k])).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = V.id + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- impor Excel (mis. Dapodik) ---------- */
const NORM = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Nama kolom yang dikenali otomatis (urutan = prioritas). Kolom lain bisa dipilih manual di layar pemetaan.
const ALIAS = {
  npsn: ['npsn'], npsn_sekolah: ['npsn sekolah', 'npsn'],
  nama: ['nama', 'nama lengkap', 'nama gtk', 'nama ptk', 'nama pegawai', 'nama guru', 'nama kepala sekolah'],
  jenjang: ['bentuk pendidikan', 'jenjang', 'bentuk pendidikan id str'],
  status_sekolah: ['status sekolah', 'status sekolah id str', 'status'],
  kecamatan: ['kecamatan'], alamat: ['alamat jalan', 'alamat', 'alamat sekolah'],
  desa: ['desa kelurahan', 'kelurahan', 'desa'],
  no_telp: ['nomor telepon', 'no telepon', 'telepon', 'no telp', 'nomor telp', 'telp'],
  jumlah_siswa: ['jumlah siswa', 'jml siswa', 'jumlah anggota rombel', 'anggota rombel', 'jumlah peserta didik', 'peserta didik'],
  lat: ['lintang', 'latitude', 'lat'], lng: ['bujur', 'longitude', 'lng', 'long'],
  akreditasi: ['akreditasi'],
  nip: ['nip', 'nip nuptk'], nuptk: ['nuptk'], nik: ['nik'],
  jenis_kelamin: ['jenis kelamin', 'jk', 'l p'],
  jabatan: ['jabatan', 'jabatan ptk'], golongan: ['pangkat golongan', 'pangkat gol', 'golongan', 'pangkat', 'gol'],
  unit_kerja: ['unit kerja', 'bidang unit kerja', 'bidang'],
  status: ['status kepegawaian', 'status pegawai', 'status kepegawaian id str', 'status'],
  no_hp: ['no hp', 'nomor hp', 'hp', 'no handphone', 'nomor handphone', 'telepon', 'nomor telepon', 'no telepon'],
  mapel: ['mata pelajaran diajarkan', 'mata pelajaran', 'mapel'],
  pendidikan: ['pendidikan terakhir', 'pendidikan', 'jenjang pendidikan'],
  tmt_tugas: ['tanggal surat tugas', 'tmt tugas', 'tmt', 'tanggal tugas'],
  status_kepsek: ['status jabatan', 'status kepsek'], no_sk: ['nomor sk', 'no sk', 'sk'], tmt: ['tmt jabatan', 'tmt', 'tmt sk'],
  nama_rombel: ['nama rombel', 'nama rombongan belajar', 'rombel', 'rombongan belajar', 'nama kelas'],
  jumlah_rombel: ['jumlah rombel', 'jml rombel', 'jumlah rombongan belajar'],
  jumlah_siswa: ['jumlah siswa', 'jml siswa', 'jumlah anggota rombel', 'anggota rombel', 'jumlah peserta didik', 'peserta didik', 'pd_total', 'pd total', 'total pd', 'jumlah pd'],
  tingkat: ['tingkat', 'tingkat pendidikan', 'tingkat kelas', 'kelas'],
  tahun_ajaran: ['tahun ajaran', 'tahun pelajaran'],
  _sekolah_nama: ['nama sekolah', 'sekolah', 'satuan pendidikan', 'nama satuan pendidikan']
};
const ALIAS_ENT = { sekolah: { nama: ['nama sekolah', 'nama', 'nama satuan pendidikan'] } };
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function normDate(v) {
  v = String(v || '').trim(); let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v))) return Number(m[1]) < 1901 ? '' : m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(v))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function loadXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = res; s.onerror = () => rej(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.'));
    document.head.appendChild(s);
  });
}

/* ---------- unduh Excel seluruh sekolah per jenjang (TK, SD, SMP) + opsi guru Honor ---------- */
const isHonorStatus = st => /honor|gtt|ptt|kontrak/.test(st);
async function openExcelJenjang() {
  try { await loadXLSX(); } catch (e) { return toast(e.message, 'er'); }
  const body = `<p class="mu" style="margin-top:0">Satu file Excel berisi satu sheet per jenjang (seluruh sekolah), ditambah sheet Rekap.</p>
    <div class="fg">
      <div class="full"><label>Jenjang</label>
        <div style="display:flex;gap:18px;flex-wrap:wrap">${['TK', 'SD', 'SMP'].map(j => `<label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:600"><input type="checkbox" id="xj_${j}" checked style="width:auto"> ${j}</label>`).join('')}</div></div>
      <div class="full"><label>Status Sekolah</label>
        <select id="xj_st"><option value="">Semua (Negeri &amp; Swasta)</option><option value="negeri">Hanya Negeri</option><option value="swasta">Hanya Swasta</option></select></div>
      <div class="full"><label style="display:flex;align-items:center;gap:8px;margin:0;font-weight:600"><input type="checkbox" id="xj_honor" style="width:auto"> Tambahkan guru <b>Honor</b> (kolom “Honor” dan “Total Guru”)</label>
        <div class="mu" style="margin-top:4px;font-size:12px">Bila tidak dicentang, hanya guru PNS, PPPK, dan PPPK Paruh Waktu yang dihitung.</div></div>
    </div>`;
  modal('Unduh Excel Sekolah per Jenjang', body, async m => {
    const jj = ['TK', 'SD', 'SMP'].filter(j => $('#xj_' + j, m).checked);
    if (!jj.length) throw new Error('Pilih minimal satu jenjang.');
    await buildExcelJenjang({ jenjang: jj, status: $('#xj_st', m).value, honor: $('#xj_honor', m).checked });
    toast('File Excel berhasil dibuat', 'ok');
  }, { ok: '⬇ Unduh Excel' });
}
async function buildExcelJenjang(o) {
  const [sekolah, guru, rombel] = await Promise.all([
    api('list', { entity: 'sekolah' }).then(r => r.rows),
    api('list', { entity: 'guru' }).then(r => r.rows),
    api('list', { entity: 'rombel' }).then(r => r.rows)
  ]);
  const stSek = s => String(s.status_sekolah || '').toLowerCase();
  const sekList = sekolah.filter(s => o.jenjang.includes(s.jenjang) && (!o.status || stSek(s).includes(o.status)));
  const tahun = rombel.map(r => String(r.tahun_ajaran || '')).filter(Boolean).sort().pop() || '';

  const agg = {};
  sekList.forEach(s => { agg[s.npsn] = { rombel: 0, siswa: 0, pns: 0, pppk: 0, paruh: 0, honor: 0, lain: 0 }; });
  rombel.forEach(r => {
    const a = agg[r.npsn_sekolah || r.npsn]; if (!a) return;
    if (tahun && r.tahun_ajaran && String(r.tahun_ajaran) !== tahun) return;
    a.rombel += Number(r.jumlah_rombel) || 1;
    a.siswa += Number(r.jumlah_siswa) || 0;
  });
  guru.forEach(g => {
    const a = agg[g.npsn_sekolah]; if (!a) return;
    const st = String(g.status || '').toLowerCase();
    if (st.includes('pppk')) { if (st.includes('paruh')) a.paruh++; else a.pppk++; }
    else if (st.includes('pns')) a.pns++;
    else if (isHonorStatus(st)) a.honor++;
    else a.lain++;
  });

  const showLain = sekList.some(s => agg[s.npsn].lain > 0);
  const head = ['No', 'NPSN', 'Nama Sekolah', 'Status', 'Kecamatan', 'Jml Rombel', 'Jml Siswa', 'PNS', 'PPPK', 'PPPK Paruh Waktu', 'Jumlah ASN']
    .concat(o.honor ? ['Honor'] : []).concat(showLain ? ['Status Lain'] : []).concat(o.honor ? ['Total Guru'] : []);
  const rowOf = (a) => {
    const asn = a.pns + a.pppk + a.paruh;
    return [a.rombel, a.siswa, a.pns, a.pppk, a.paruh, asn]
      .concat(o.honor ? [a.honor] : []).concat(showLain ? [a.lain] : [])
      .concat(o.honor ? [asn + a.honor + (showLain ? a.lain : 0)] : []);
  };
  const addUp = list => list.reduce((t, a) => { Object.keys(t).forEach(k => t[k] += a[k]); return t; },
    { rombel: 0, siswa: 0, pns: 0, pppk: 0, paruh: 0, honor: 0, lain: 0 });
  const widths = [5, 12, 38, 10, 22, 11, 11, 8, 8, 18, 13].concat(o.honor ? [9] : []).concat(showLain ? [12] : []).concat(o.honor ? [12] : []).map(w => ({ wch: w }));

  const wb = XLSX.utils.book_new();
  const rekap = [['REKAP DATA SEKOLAH, ROMBEL, DAN GURU PER JENJANG'], ['Kabupaten Kotawaringin Timur' + (tahun ? ' · Tahun Ajaran ' + tahun : '')],
    ['Status sekolah: ' + (o.status ? (o.status === 'negeri' ? 'Negeri' : 'Swasta') : 'Negeri & Swasta') + ' · ' + (o.honor ? 'termasuk guru Honor' : 'tanpa guru Honor')], [],
    ['Jenjang', 'Jumlah Sekolah'].concat(head.slice(5))];
  const grand = [];
  const sheets = [];
  o.jenjang.forEach(j => {
    const list = sekList.filter(s => s.jenjang === j)
      .sort((x, y) => String(x.kecamatan || '').localeCompare(String(y.kecamatan || '')) || String(x.nama || '').localeCompare(String(y.nama || '')));
    const aggs = list.map(s => agg[s.npsn]);
    const t = addUp(aggs); grand.push(...aggs);
    const rows = list.map((s, i) => [i + 1, String(s.npsn || ''), s.nama || '', s.status_sekolah || '', s.kecamatan || ''].concat(rowOf(agg[s.npsn])));
    rows.push(['', '', 'TOTAL ' + j + ' (' + list.length + ' sekolah)', '', ''].concat(rowOf(t)));
    const ws = XLSX.utils.aoa_to_sheet([head].concat(rows));
    ws['!cols'] = widths; ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    sheets.push([j, ws]);
    rekap.push([j, list.length].concat(rowOf(t)));
  });
  rekap.push(['TOTAL', sekList.length].concat(rowOf(addUp(grand))));
  const wsR = XLSX.utils.aoa_to_sheet(rekap);
  wsR['!cols'] = [{ wch: 12 }, { wch: 15 }].concat(widths.slice(5));
  XLSX.utils.book_append_sheet(wb, wsR, 'Rekap');
  sheets.forEach(([j, ws]) => XLSX.utils.book_append_sheet(wb, ws, j));
  const tgl = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `DIKO-Sekolah-per-Jenjang${o.honor ? '-dengan-Honor' : ''}-${tgl}.xlsx`);
}

/* ---------- Rekap Sekolah (Word / Excel) – berdasarkan data Dapodik yang sudah diimpor ke DIKO ---------- */
const RK_STATUS = ['PNS', 'CPNS', 'PNS Depag', 'PPPK', 'PPPK Paruh Waktu', 'GTY/PTY', 'Guru Honor Sekolah', 'Tenaga Honor Sekolah', 'Honor Daerah TK.II Kab/Kota', 'Honor Daerah TK.I Provinsi', 'Honorer', 'Lainnya'];
const RK_JORD = ['KB', 'TPA', 'SPS', 'TK', 'PAUD', 'SD', 'SMP', 'PKBM', 'SKB'];
const RK_BLN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const rkS = v => String(v == null ? '' : v).trim();
const rkN = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; };
const rkPct = (a, b) => b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '–';
const rkRasio = (siswa, guru) => guru && siswa ? (siswa / guru).toFixed(1).replace('.', ',') + ' : 1' : '–';
const rkAsn = st => /^(pns|cpns|pppk)/i.test(rkS(st));
const rkKey = s => rkS(s).replace(/\s+/g, ' ').toLowerCase();
const rkJOrd = a => a.slice().sort((x, y) => { const i = RK_JORD.indexOf(x), j = RK_JORD.indexOf(y); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || x.localeCompare(y, 'id'); });
const rkSum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const rkTop = (map, n = 1) => [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'id')).slice(0, n);


/* ----- penamaan baku mata pelajaran & rumpun (mengacu pada nama mapel Dapodik / Kurikulum Merdeka) ----- */
const RK_R = { agama: 'Pendidikan Agama dan Budi Pekerti', pkn: 'Pendidikan Pancasila dan Kewarganegaraan', bhs: 'Bahasa', mtk: 'Matematika', ipa: 'IPA / IPAS', ips: 'IPS', seni: 'Seni, Budaya, dan Prakarya', pjok: 'PJOK', inf: 'Informatika', mulok: 'Muatan Lokal', bk: 'Bimbingan dan Konseling', kls: 'Guru Kelas dan Guru PAUD', lain: 'Lainnya', kosong: '(Belum diisi)' };
const RK_ROD = Object.values(RK_R);
const rkCap = s => s.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
function rkMapel(raw) {
  const s = rkS(raw).replace(/\s+/g, ' '); if (!s) return null;
  const tl = /\s*tingkat lanjut$/i.test(s) ? ' Tingkat Lanjut' : '', b = s.toLowerCase().replace(/\s*tingkat lanjut$/, '');
  const R = (n, r) => ({ nama: n + tl, rumpun: RK_R[r] });
  if (/^guru kelas/.test(b)) return R('Guru Kelas SD/MI/SLB', 'kls');
  if (/^guru paud/.test(b)) return R('Guru PAUD', 'kls');
  if (/agama islam/.test(b)) return R('Pendidikan Agama Islam dan Budi Pekerti', 'agama');
  if (/agama (kristen|protestan)/.test(b)) return R('Pendidikan Agama Kristen dan Budi Pekerti', 'agama');
  if (/agama kat[h]?olik/.test(b)) return R('Pendidikan Agama Katolik dan Budi Pekerti', 'agama');
  if (/agama hindu/.test(b)) return R('Pendidikan Agama Hindu dan Budi Pekerti', 'agama');
  if (/agama bu?dd?ha/.test(b)) return R('Pendidikan Agama Buddha dan Budi Pekerti', 'agama');
  if (/agama kong/.test(b)) return R('Pendidikan Agama Konghucu dan Budi Pekerti', 'agama');
  if (/kepercayaan/.test(b)) return R('Pendidikan Kepercayaan terhadap Tuhan YME dan Budi Pekerti', 'agama');
  if (/^pendidikan agama( dan budi pekerti)?$/.test(b)) return R('Pendidikan Agama (agama belum dirinci)', 'agama');
  if (/pancasila|kewarganegaraan|^ppkn$/.test(b)) return R('Pendidikan Pancasila', 'pkn');
  if (/jasmani|olahraga|^pjok$|penjas/.test(b)) return R('Pendidikan Jasmani, Olahraga, dan Kesehatan', 'pjok');
  if (/^bahasa indonesia/.test(b)) return R('Bahasa Indonesia', 'bhs');
  if (/^bahasa inggris/.test(b)) return R('Bahasa Inggris', 'bhs');
  if (/^bahasa /.test(b)) return R(rkCap(b), 'bhs');
  if (/^matematika/.test(b)) return R('Matematika', 'mtk');
  if (/^ilmu pengetahuan alam dan sosial|^ipas$/.test(b)) return R('Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'ipa');
  if (/^ilmu pengetahuan alam|^ipa$/.test(b)) return R('Ilmu Pengetahuan Alam (IPA)', 'ipa');
  if (/^ilmu pengetahuan sosial|^ips$/.test(b)) return R('Ilmu Pengetahuan Sosial (IPS)', 'ips');
  if (/^(fisika|kimia|biologi)$/.test(b)) return R(rkCap(b), 'ipa');
  if (/^(ekonomi|geografi|sosiologi|sejarah|sejarah indonesia|antropologi)$/.test(b)) return R(rkCap(b), 'ips');
  if (/^seni,? budaya,? dan prakarya|^sbdp$/.test(b)) return R('Seni, Budaya dan Prakarya', 'seni');
  if (/^seni,? (dan )?budaya$/.test(b)) return R('Seni dan Budaya', 'seni');
  if (/^seni |^prakarya|^keterampilan/.test(b)) return R(s.replace(/\s*tingkat lanjut$/i, ''), 'seni');
  if (/^informatika$|^tik$/.test(b)) return R('Informatika', 'inf');
  if (/koding|kecerdasan artifisial/.test(b)) return R(s.replace(/\s*tingkat lanjut$/i, ''), 'inf');
  if (/muatan lokal/.test(b)) return R(s.replace(/\s*tingkat lanjut$/i, ''), 'mulok');
  if (/bimbingan|konseling|^bk$/.test(b)) return R('Bimbingan dan Konseling/Konselor (BP/BK)', 'bk');
  return R(s.replace(/\s*tingkat lanjut$/i, ''), 'lain');
}
/* mapel kosong → perkiraan dari Jabatan PTK (mis. "Guru Kelas", "Guru Bahasa Inggris") */
function rkMapelDariJabatan(jab) {
  const j = rkS(jab).replace(/\s+/g, ' '); if (!/^guru /i.test(j)) return '';
  const k = j.slice(5).toLowerCase();
  const T = { kelas: 'Guru Kelas', paud: 'Guru PAUD', 'agama islam': 'Pendidikan Agama Islam', 'agama kristen': 'Pendidikan Agama Kristen', 'agama katolik': 'Pendidikan Agama Katolik', 'agama hindu': 'Pendidikan Agama Hindu', 'agama budha': 'Pendidikan Agama Buddha', 'agama buddha': 'Pendidikan Agama Buddha', penjasorkes: 'Pendidikan Jasmani Olahraga', ppkn: 'Pendidikan Pancasila', tik: 'Informatika', 'bimbingan konseling': 'Bimbingan dan Konseling', 'prakarya dan kewirausahaan': 'Prakarya', 'seni budaya': 'Seni dan Budaya' };
  if (T[k]) return T[k];
  return /^(bahasa|matematika|ipa$|ips$|fisika|kimia|biologi|geografi|sosiologi|sejarah|ekonomi)/.test(k) ? j.slice(5) : '';
}
const rkJabBlank = '(Belum diisi)';

/* ----- hitung seluruh rekap menjadi model (sections → blocks) ----- */
function rkBuildReport(sek, guru, o) {
  const jj = s => rkS(s.jenjang) || '(Belum diisi)';
  const stS = s => { const v = rkS(s.status_sekolah).toLowerCase(); return v.includes('negeri') ? 'Negeri' : v.includes('swasta') ? 'Swasta' : 'Belum diisi'; };
  const kc = s => rkS(s.kecamatan) || '(Belum diisi)';
  const list = sek.filter(s => o.jenjang.includes(jj(s)) && (!o.status || stS(s) === o.status) && (!o.kec || kc(s) === o.kec));
  const M = {};
  list.forEach(s => { M[rkS(s.npsn)] = { npsn: rkS(s.npsn), nama: rkS(s.nama), j: jj(s), st: stS(s), kec: kc(s), ak: rkS(s.akreditasi) || '-', siswa: rkN(s.jumlah_siswa), ptk: 0, gur: 0, kep: 0, tdk: 0, lain: 0, gasn: 0 }; });
  let nonInduk = 0;
  const P = [];
  guru.forEach(g => {
    const m = M[rkS(g.npsn_sekolah)]; if (!m) return;
    if (o.noInduk && /non/i.test(rkS(g.status_tugas))) { nonInduk++; return; }
    const jenis = rkS(g.jenis_ptk) || 'Belum diisi';
    m.ptk++;
    if (jenis === 'Guru') { m.gur++; if (rkAsn(g.status)) m.gasn++; } else if (jenis === 'Kepala Sekolah') m.kep++; else if (jenis === 'Tenaga Kependidikan') m.tdk++; else m.lain++;
    const jabR = rkS(g.jabatan_ptk), jab = /^(tidak diisi|-)?$/i.test(jabR) ? '' : jabR;
    let mps = [], infer = false, rawM = rkS(g.mapel);
    const seen = new Set();
    rawM.split(/[;\n|]+/).forEach(v => { const r = rkMapel(v); if (r && !seen.has(r.nama)) { seen.add(r.nama); mps.push(Object.assign({ raw: rkS(v).replace(/\s+/g, ' ') }, r)); } });
    if (!mps.length) { const r = rkMapel(rkMapelDariJabatan(jab)); if (r) { mps = [Object.assign({ raw: '' }, r)]; infer = true; } }
    if (!mps.length && jenis === 'Guru') mps = [{ raw: '', nama: '(Belum diisi)', rumpun: RK_R.kosong }];
    P.push({ g, m, jenis, st: rkS(g.status) || 'Belum diisi', jk: /^l/i.test(rkS(g.jenis_kelamin)) ? 'L' : /^p/i.test(rkS(g.jenis_kelamin)) ? 'P' : '', jab, mapel: rawM, mps, infer, jam: rkN(g.jam_mengajar) });
  });
  const C = P.filter(x => o.cak === 'guru' ? x.jenis === 'Guru' : o.cak === 'guru_kepsek' ? (x.jenis === 'Guru' || x.jenis === 'Kepala Sekolah') : true);
  const cakTxt = { semua: 'Semua PTK (guru, kepala sekolah, tenaga kependidikan)', guru_kepsek: 'Guru dan Kepala Sekolah', guru: 'Guru saja' }[o.cak];
  const S = Object.values(M);
  const N = S.length;
  const JL = rkJOrd([...new Set(S.map(m => m.j))]);
  const ag = arr => ({ n: arr.length, neg: arr.filter(m => m.st === 'Negeri').length, sw: arr.filter(m => m.st === 'Swasta').length, bl: arr.filter(m => m.st === 'Belum diisi').length, siswa: rkSum(arr, m => m.siswa), ptk: rkSum(arr, m => m.ptk), gur: rkSum(arr, m => m.gur), kep: rkSum(arr, m => m.kep), tdk: rkSum(arr, m => m.tdk), lain: rkSum(arr, m => m.lain), gasn: rkSum(arr, m => m.gasn) });
  const T = ag(S);
  const sorted = a => a.slice().sort((x, y) => x.nama.localeCompare(y.nama, 'id'));
  const sections = [];
  const insight = [];

  /* periode Dapodik */
  let per = null;
  guru.forEach(g => {
    const t = rkN(g.tahun_dapodik); if (!t) return;
    const b = rkS(g.bulan_dapodik).toLowerCase(); let bi = RK_BLN.indexOf(b); if (bi < 0 && rkN(b) >= 1 && rkN(b) <= 12) bi = rkN(b) - 1;
    const key = t * 100 + bi + 1; if (!per || key > per.key) per = { key, t, b: bi >= 0 ? RK_BLN[bi][0].toUpperCase() + RK_BLN[bi].slice(1) : rkS(g.bulan_dapodik) };
  });
  const perTxt = per ? `periode impor Dapodik ${per.b} ${per.t}`.replace('  ', ' ') : 'periode impor Dapodik belum tercatat';

  /* ===== 1. Jenjang ===== */
  if (o.sec.includes(1)) {
    const rows = JL.map((j, i) => { const a = ag(S.filter(m => m.j === j)); return [i + 1, j, a.n, rkPct(a.n, N), a.neg, a.sw, a.siswa, a.ptk, a.gur, a.kep, a.tdk]; });
    rows.push(['', 'JUMLAH', T.n, N ? '100%' : '–', T.neg, T.sw, T.siswa, T.ptk, T.gur, T.kep, T.tdk]);
    const blocks = [{ caption: 'Tabel 1.1 Jumlah Sekolah per Jenjang', head: ['No', 'Jenjang', 'Jumlah Sekolah', '% Sekolah', 'Negeri', 'Swasta', 'Jumlah Siswa', 'Jumlah PTK', 'Guru', 'Kepala Sekolah', 'Tenaga Kependidikan'], rows, total: 1 }];
    if (o.rinci) JL.forEach((j, k) => {
      const a = sorted(S.filter(m => m.j === j));
      blocks.push({ caption: `Tabel 1.${k + 2} Daftar Sekolah Jenjang ${j} (${a.length} sekolah)`, head: ['No', 'NPSN', 'Nama Sekolah', 'Status', 'Kecamatan', 'Akreditasi', 'Jumlah Siswa', 'Guru', 'Jumlah PTK'], rows: a.map((m, i) => [i + 1, m.npsn, m.nama, m.st, m.kec, m.ak, m.siswa, m.gur, m.ptk]).concat([['', '', 'JUMLAH', '', '', '', rkSum(a, m => m.siswa), rkSum(a, m => m.gur), rkSum(a, m => m.ptk)]]), total: 1 });
    });
    sections.push({ id: 1, sheet: '1 Jenjang', title: '1. Rekap Sekolah per Jenjang', intro: 'Jumlah satuan pendidikan menurut jenjang, beserta jumlah siswa dan pendidik/tenaga kependidikan (PTK) yang terdata di Dapodik.', blocks });
  }
  /* ===== 2. Status sekolah ===== */
  if (o.sec.includes(2)) {
    const showBl = T.bl > 0;
    const rowsA = JL.map((j, i) => { const a = ag(S.filter(m => m.j === j)); return [i + 1, j, a.neg, a.sw].concat(showBl ? [a.bl] : []).concat([a.n, rkPct(a.neg, a.n), rkPct(a.sw, a.n)]); });
    rowsA.push(['', 'JUMLAH', T.neg, T.sw].concat(showBl ? [T.bl] : []).concat([T.n, rkPct(T.neg, T.n), rkPct(T.sw, T.n)]));
    const stList = ['Negeri', 'Swasta'].concat(showBl ? ['Belum diisi'] : []);
    const rowsB = stList.map(st => { const a = ag(S.filter(m => m.st === st)); return [st, a.n, a.siswa, a.ptk, a.gur, a.gasn, a.gur - a.gasn, rkRasio(a.siswa, a.gur), a.n ? Math.round(a.siswa / a.n) : 0]; });
    rowsB.push(['JUMLAH', T.n, T.siswa, T.ptk, T.gur, T.gasn, T.gur - T.gasn, rkRasio(T.siswa, T.gur), T.n ? Math.round(T.siswa / T.n) : 0]);
    const rowsC = [];
    JL.forEach(j => stList.forEach(st => { const a = ag(S.filter(m => m.j === j && m.st === st)); if (a.n) rowsC.push([j, st, a.n, a.siswa, a.ptk, a.gur, rkRasio(a.siswa, a.gur), Math.round(a.siswa / a.n)]); }));
    sections.push({ id: 2, sheet: '2 Status Sekolah', title: '2. Rekap Status Sekolah (Negeri / Swasta)', intro: 'Sebaran sekolah negeri dan swasta pada tiap jenjang, serta perbandingan jumlah siswa, guru, dan rasio siswa terhadap guru.', blocks: [
      { caption: 'Tabel 2.1 Jumlah Sekolah menurut Jenjang dan Status', head: ['No', 'Jenjang', 'Negeri', 'Swasta'].concat(showBl ? ['Belum diisi'] : []).concat(['Jumlah', '% Negeri', '% Swasta']), rows: rowsA, total: 1 },
      { caption: 'Tabel 2.2 Perbandingan Sekolah Negeri dan Swasta', head: ['Status', 'Jumlah Sekolah', 'Jumlah Siswa', 'Jumlah PTK', 'Guru', 'Guru ASN', 'Guru Non-ASN', 'Rasio Siswa : Guru', 'Rata-rata Siswa/Sekolah'], rows: rowsB, total: 1 },
      { caption: 'Tabel 2.3 Rincian per Jenjang dan Status', head: ['Jenjang', 'Status', 'Sekolah', 'Siswa', 'PTK', 'Guru', 'Rasio Siswa : Guru', 'Rata-rata Siswa/Sekolah'], rows: rowsC }] });
  }
  /* ===== 3. Status kepegawaian ===== */
  const stCnt = new Map(); C.forEach(x => stCnt.set(x.st, (stCnt.get(x.st) || 0) + 1));
  const stCols = RK_STATUS.filter(s => stCnt.has(s)).concat([...stCnt.keys()].filter(s => !RK_STATUS.includes(s) && s !== 'Belum diisi').sort()).concat(stCnt.has('Belum diisi') ? ['Belum diisi'] : []);
  if (o.sec.includes(3)) {
    const NC = C.length, asn = C.filter(x => rkAsn(x.st)).length;
    const rowsA = stCols.map((s, i) => { const a = C.filter(x => x.st === s); return [i + 1, s, rkAsn(s) ? 'ASN' : 'Non-ASN', a.filter(x => x.jk === 'L').length, a.filter(x => x.jk === 'P').length, a.length, rkPct(a.length, NC)]; });
    rowsA.push(['', 'JUMLAH', '', C.filter(x => x.jk === 'L').length, C.filter(x => x.jk === 'P').length, NC, NC ? '100%' : '–']);
    const matrix = (keys, keyFn, label) => { const rows = keys.map(k => { const a = C.filter(x => keyFn(x) === k); return [k].concat(stCols.map(s => a.filter(x => x.st === s).length)).concat([a.length, a.filter(x => rkAsn(x.st)).length, a.filter(x => !rkAsn(x.st)).length]); });
      rows.push(['JUMLAH'].concat(stCols.map(s => C.filter(x => x.st === s).length)).concat([NC, asn, NC - asn])); return { head: [label].concat(stCols).concat(['Jumlah', 'ASN', 'Non-ASN']), rows, total: 1 }; };
    const blocks = [
      { caption: `Tabel 3.1 Jumlah ${cakTxt.split(' (')[0]} menurut Status Kepegawaian`, head: ['No', 'Status Kepegawaian', 'Kelompok', 'Laki-laki', 'Perempuan', 'Jumlah', '%'], rows: rowsA, total: 1 },
      Object.assign({ caption: 'Tabel 3.2 Status Kepegawaian menurut Jenjang' }, matrix(JL, x => x.m.j, 'Jenjang')),
      Object.assign({ caption: 'Tabel 3.3 Status Kepegawaian menurut Status Sekolah' }, matrix(['Negeri', 'Swasta'].concat(S.some(m => m.st === 'Belum diisi') ? ['Belum diisi'] : []), x => x.m.st, 'Status Sekolah'))];
    const jenisL = [...new Set(C.map(x => x.jenis))].sort((a, b) => ['Guru', 'Kepala Sekolah', 'Tenaga Kependidikan'].indexOf(a) - ['Guru', 'Kepala Sekolah', 'Tenaga Kependidikan'].indexOf(b));
    if (o.cak !== 'guru') blocks.push(Object.assign({ caption: 'Tabel 3.4 Status Kepegawaian menurut Jenis PTK' }, matrix(jenisL, x => x.jenis, 'Jenis PTK')));
    if (o.rinci) JL.forEach((j, k) => {
      const a = sorted(S.filter(m => m.j === j)); const rows = a.map((m, i) => { const c = C.filter(x => x.m === m); return [i + 1, m.nama, m.st].concat(stCols.map(s => c.filter(x => x.st === s).length)).concat([c.length]); });
      rows.push(['', 'JUMLAH', ''].concat(stCols.map(s => C.filter(x => x.m.j === j && x.st === s).length)).concat([C.filter(x => x.m.j === j).length]));
      blocks.push({ caption: `Tabel 3.${blocks.length + 1} Status Kepegawaian per Sekolah – Jenjang ${j}`, head: ['No', 'Nama Sekolah', 'Status'].concat(stCols).concat(['Jumlah']), rows, total: 1 });
    });
    sections.push({ id: 3, sheet: '3 Status Kepegawaian', title: '3. Rekap Guru menurut Status Kepegawaian', intro: `Cakupan: ${cakTxt}. ASN = PNS, CPNS, PNS Depag, PPPK, dan PPPK Paruh Waktu; selebihnya dikelompokkan Non-ASN.`, blocks });
  }
  /* ===== 4. Jabatan PTK + mapel ===== */
  const jabMap = new Map(), jabLabel = {};
  const jabOf = x => { const k = rkKey(x.jab) || '(belum diisi)'; const lb = rkS(x.jab).replace(/\s+/g, ' ') || rkJabBlank; if (!jabLabel[k] || (/^[a-z]/.test(jabLabel[k]) && /^[A-Z]/.test(lb))) jabLabel[k] = lb; return k; };
  C.forEach(x => { x.jk4 = jabOf(x); jabMap.set(x.jk4, (jabMap.get(x.jk4) || 0) + 1); });
  const jabKeys = [...jabMap.keys()].sort((a, b) => (a === '(belum diisi)') - (b === '(belum diisi)') || jabMap.get(b) - jabMap.get(a) || jabLabel[a].localeCompare(jabLabel[b], 'id'));
  const mapelCnt = new Map(), mapelInfo = {};
  C.forEach(x => x.mps.forEach(m => { mapelCnt.set(m.nama, (mapelCnt.get(m.nama) || 0) + 1); mapelInfo[m.nama] = m.rumpun; }));
  const rOrd = r => { const i = RK_ROD.indexOf(r); return i < 0 ? 98 : i; };
  const mapelKeys = [...mapelCnt.keys()].sort((a, b) => (a === '(Belum diisi)') - (b === '(Belum diisi)') || rOrd(mapelInfo[a]) - rOrd(mapelInfo[b]) || mapelCnt.get(b) - mapelCnt.get(a) || a.localeCompare(b, 'id'));
  const pengajar = C.filter(x => x.mps.length);
  if (o.sec.includes(4)) {
    const NC = C.length, NP = pengajar.length;
    const ASN = a => a.filter(x => rkAsn(x.st)).length, JK = (a, k) => a.filter(x => x.jk === k).length, JAM = a => rkSum(a, x => x.jam);
    const hasMp = (x, n) => x.mps.some(m => m.nama === n);
    const rowsA = jabKeys.map((k, i) => { const a = C.filter(x => x.jk4 === k); return [i + 1, jabLabel[k], JK(a, 'L'), JK(a, 'P'), a.length, ASN(a), a.length - ASN(a), rkPct(a.length, NC)]; });
    rowsA.push(['', 'JUMLAH', JK(C, 'L'), JK(C, 'P'), NC, ASN(C), NC - ASN(C), NC ? '100%' : '–']);
    const rowsB = [];
    jabKeys.forEach(k => { const a = C.filter(x => x.jk4 === k); const mm = new Map();
      a.forEach(x => (x.mps.length ? x.mps.map(m => m.nama) : ['(Tidak mengajar / tugas non-mengajar)']).forEach(n => mm.set(n, (mm.get(n) || 0) + 1)));
      [...mm.entries()].sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0], 'id')).forEach(([n, c]) => { const b = a.filter(x => x.mps.length ? hasMp(x, n) : n.startsWith('(Tidak')); rowsB.push([jabLabel[k], n, c, ASN(b), b.length - ASN(b), JAM(b)]); }); });
    const rumpunL = [...new Set(mapelKeys.map(n => mapelInfo[n]))].sort((a, b) => rOrd(a) - rOrd(b));
    const rowsR = rumpunL.map((r, i) => { const a = pengajar.filter(x => x.mps.some(m => m.rumpun === r)); return [i + 1, r, mapelKeys.filter(n => mapelInfo[n] === r).length, a.length, ASN(a), a.length - ASN(a), JAM(a), rkPct(a.length, NP)]; });
    rowsR.push(['', 'JUMLAH PTK PENGAJAR', mapelKeys.length, NP, ASN(pengajar), NP - ASN(pengajar), JAM(pengajar), NP ? '100%' : '–']);
    const rowsC = mapelKeys.map((n, i) => { const a = pengajar.filter(x => hasMp(x, n)); const inf = a.filter(x => x.infer).length;
      return [i + 1, mapelInfo[n], n, a.length, ASN(a), a.length - ASN(a), JK(a, 'L'), JK(a, 'P'), JAM(a), inf || '']; });
    const matJ = (keys, lab, fn, rowLead) => { const rows = keys.map(k => { const a = C.filter(x => fn(x, k)); return [lab(k)].concat(JL.map(j => a.filter(x => x.m.j === j).length)).concat([a.length]); }); return rows; };
    const rowsJ = matJ(jabKeys, k => jabLabel[k], (x, k) => x.jk4 === k); rowsJ.push(['JUMLAH PTK'].concat(JL.map(j => C.filter(x => x.m.j === j).length)).concat([NC]));
    const rowsM = matJ(mapelKeys, n => n, (x, n) => hasMp(x, n)); rowsM.push(['JUMLAH PTK PENGAJAR'].concat(JL.map(j => pengajar.filter(x => x.m.j === j).length)).concat([NP]));
    const pet = new Map(); pengajar.forEach(x => x.mps.forEach(m => { if (m.raw && m.raw !== m.nama) { const k = m.raw + '||' + m.nama; pet.set(k, (pet.get(k) || 0) + 1); } }));
    const rowsPet = [...pet.entries()].map(([k, c]) => { const [raw, nama] = k.split('||'); return [raw, nama, mapelInfo[nama], c]; }).sort((a, b) => b[3] - a[3]);
    const blocks = [];
    const add = (cap, b) => blocks.push(Object.assign({ caption: `Tabel 4.${blocks.length + 1} ${cap}` }, b));
    add('Jumlah PTK menurut Jabatan PTK', { head: ['No', 'Jabatan PTK', 'Laki-laki', 'Perempuan', 'Jumlah', 'ASN', 'Non-ASN', '%'], rows: rowsA, total: 1 });
    add('Jumlah PTK menurut Jabatan PTK dan Mata Pelajaran yang Diajarkan', { head: ['Jabatan PTK', 'Mata Pelajaran', 'Jumlah', 'ASN', 'Non-ASN', 'Jam Mengajar/Minggu'], rows: rowsB });
    add('Jumlah Guru menurut Rumpun Mata Pelajaran', { head: ['No', 'Rumpun Mata Pelajaran', 'Jumlah Mapel', 'Jumlah PTK Pengajar', 'ASN', 'Non-ASN', 'Jam Mengajar/Minggu', '%'], rows: rowsR, total: 1 });
    add('Jumlah Guru menurut Mata Pelajaran yang Diajarkan', { head: ['No', 'Rumpun', 'Mata Pelajaran', 'Jumlah Guru', 'ASN', 'Non-ASN', 'Laki-laki', 'Perempuan', 'Jam Mengajar/Minggu', 'Mapel dari Jabatan*'], rows: rowsC });
    add('Jabatan PTK menurut Jenjang', { head: ['Jabatan PTK'].concat(JL).concat(['Jumlah']), rows: rowsJ, total: 1 });
    add('Mata Pelajaran menurut Jenjang', { head: ['Mata Pelajaran'].concat(JL).concat(['Jumlah']), rows: rowsM, total: 1 });
    if (rowsPet.length) add('Penyeragaman Nama Mata Pelajaran (nama di Dapodik → nama baku rekap)', { head: ['Nama di Dapodik', 'Nama Baku di Rekap', 'Rumpun', 'Jumlah'], rows: rowsPet });
    /* Rekap per sekolah: satu tabel per sekolah — Jabatan PTK x Mata Pelajaran menurut status kepegawaian */
    if (o.rinci) {
      const katSt = st => /^(pns|cpns)/i.test(st) ? 0 : /^pppk/i.test(st) ? 1 : /gty|pty/i.test(st) ? 2 : 3;   // 0 PNS · 1 PPPK · 2 GTY/PTY · 3 Honor (termasuk status lainnya/belum diisi)
      const hit = a => { const c = [0, 0, 0, 0]; a.forEach(x => { c[katSt(x.st)]++; }); return c.concat([a.length]); };
      const TIDAK = '–';
      JL.forEach(j => sorted(S.filter(m => m.j === j)).forEach(m => {
        const all = C.filter(x => x.m === m); if (!all.length) return;
        const g = new Map();
        // Kepala sekolah di baris 1; bila Jabatan PTK tidak ada Kepala Sekolah, kolom Jabatan Kepala Sekolah = Ya berarti Plt.
        const adaKs = all.some(x => isKsPtk(x.g));
        const ksPri = x => isKsPtk(x.g) ? 0 : (!adaKs && isKsPlt(x.g)) ? 1 : 2;
        all.forEach(x => (x.mps.length ? x.mps.map(p => p.nama) : [TIDAK]).forEach(n => { const k = x.jk4 + '||' + n; if (!g.has(k)) g.set(k, { jk: x.jk4, n, a: [] }); g.get(k).a.push(x); }));
        g.forEach(r => { r.ks = Math.min(...r.a.map(ksPri)); });
        const rows = [...g.values()].sort((p, q) => (p.ks > 1) - (q.ks > 1) || p.ks - q.ks || jabKeys.indexOf(p.jk) - jabKeys.indexOf(q.jk) || (p.n === TIDAK) - (q.n === TIDAK) || rOrd(mapelInfo[p.n]) - rOrd(mapelInfo[q.n]) || p.n.localeCompare(q.n, 'id'))
          .map((r, i) => [i + 1, (r.ks === 1 && !/^plt/i.test(jabLabel[r.jk]) ? 'Plt. ' : '') + jabLabel[r.jk], r.n].concat(hit(r.a)));
        rows.push(['', 'JUMLAH PTK', ''].concat(hit(all)));
        add(`Rekap PTK ${m.nama} (NPSN ${m.npsn}) – ${m.j}${m.kec && !m.kec.startsWith('(') ? ', Kec. ' + m.kec : ''}`, { head: ['No', 'Jabatan PTK', 'Mata Pelajaran', 'PNS', 'PPPK', 'GTY/PTY', 'Honor', 'Jumlah'], cols: [5, 27, 31, 7.5, 7.5, 7.5, 7.5, 7], group: [['', 3], ['ASN', 2], ['', 3]], headX: ['No', 'Jabatan PTK', 'Mata Pelajaran', 'ASN - PNS', 'ASN - PPPK', 'GTY/PTY', 'Honor', 'Jumlah'], rows, total: 1 });
      }));
    }
    sections.push({ id: 4, sheet: '4 Jabatan & Mapel', title: '4. Rekap PTK menurut Jabatan dan Mata Pelajaran', intro: `Cakupan: ${cakTxt}. Nama mata pelajaran mengikuti nama baku Dapodik; variasi penulisan disatukan dan dikelompokkan ke dalam rumpun. Guru yang mengampu lebih dari satu mapel dihitung pada tiap mapelnya, sehingga jumlah orang sebenarnya adalah ${NP.toLocaleString('id-ID')} PTK pengajar. *Mapel dari Jabatan = mapel tidak diisi di Dapodik dan diperkirakan dari Jabatan PTK (mis. Guru Kelas).${o.rinci ? ' Tabel per sekolah: kolom ASN dirinci PNS (PNS/CPNS) dan PPPK (termasuk paruh waktu); kolom Honor mencakup honor sekolah/daerah, honorer, serta status lainnya/belum diisi; baris JUMLAH PTK menghitung orang sebenarnya (guru dengan lebih dari satu mapel dihitung sekali).' : ''}`, blocks });
  }
  /* ===== 5. Per kecamatan ===== */
  const KL = [...new Set(S.map(m => m.kec))].sort((a, b) => (a.startsWith('(') - b.startsWith('(')) || a.localeCompare(b, 'id'));
  if (o.sec.includes(5)) {
    const rows = KL.map((k, i) => { const arr = S.filter(m => m.kec === k), a = ag(arr); return [i + 1, k].concat(JL.map(j => arr.filter(m => m.j === j).length)).concat([a.n, a.neg, a.sw, a.siswa, a.ptk, a.gur]); });
    rows.push(['', 'JUMLAH'].concat(JL.map(j => S.filter(m => m.j === j).length)).concat([T.n, T.neg, T.sw, T.siswa, T.ptk, T.gur]));
    const blocks = [{ caption: 'Tabel 5.1 Jumlah Sekolah per Kecamatan', head: ['No', 'Kecamatan'].concat(JL).concat(['Jumlah Sekolah', 'Negeri', 'Swasta', 'Jumlah Siswa', 'Jumlah PTK', 'Guru']), rows, total: 1 }];
    if (o.rinci) KL.forEach((k, i) => { const a = sorted(S.filter(m => m.kec === k)).sort((x, y) => JL.indexOf(x.j) - JL.indexOf(y.j) || x.nama.localeCompare(y.nama, 'id'));
      blocks.push({ caption: `Tabel 5.${i + 2} Daftar Sekolah Kecamatan ${k} (${a.length} sekolah)`, head: ['No', 'NPSN', 'Nama Sekolah', 'Jenjang', 'Status', 'Akreditasi', 'Jumlah Siswa', 'Guru', 'Jumlah PTK'], rows: a.map((m, n) => [n + 1, m.npsn, m.nama, m.j, m.st, m.ak, m.siswa, m.gur, m.ptk]).concat([['', '', 'JUMLAH', '', '', '', rkSum(a, m => m.siswa), rkSum(a, m => m.gur), rkSum(a, m => m.ptk)]]), total: 1 }); });
    sections.push({ id: 5, sheet: '5 Per Kecamatan', title: '5. Rekap Sekolah per Kecamatan', intro: 'Sebaran satuan pendidikan menurut kecamatan, jenjang, dan status sekolah.', blocks });
  }

  /* ===== Ringkasan, informasi penting & catatan kualitas data ===== */
  const topJ = rkTop(new Map(JL.map(j => [j, S.filter(m => m.j === j).length])));
  const topK = rkTop(new Map(KL.map(k => [k, S.filter(m => m.kec === k).length])), 3);
  if (N) {
    if (topJ.length) insight.push(`Jenjang dengan sekolah terbanyak adalah ${topJ[0][0]} (${topJ[0][1].toLocaleString('id-ID')} sekolah, ${rkPct(topJ[0][1], N)} dari seluruh sekolah).`);
    insight.push(`Terdapat ${T.neg.toLocaleString('id-ID')} sekolah negeri (${rkPct(T.neg, N)}) dan ${T.sw.toLocaleString('id-ID')} sekolah swasta (${rkPct(T.sw, N)})${T.bl ? `; ${T.bl} sekolah belum diisi status negeri/swasta` : ''}.`);
    const kk = topK.filter(x => !x[0].startsWith('(')); if (kk.length) insight.push('Kecamatan dengan sekolah terbanyak: ' + kk.map(x => `${x[0]} (${x[1]})`).join(', ') + '.');
    if (T.gur) insight.push(`Rasio siswa terhadap guru secara keseluruhan ${rkRasio(T.siswa, T.gur)}; rata-rata ${Math.round(T.siswa / N).toLocaleString('id-ID')} siswa per sekolah.`);
  }
  const stReal = new Map([...stCnt].filter(e => e[0] !== 'Belum diisi'));
  if (C.length && stReal.size) { const ts = rkTop(stReal)[0]; const asn = C.filter(x => rkAsn(x.st)).length;
    insight.push(`Dari ${C.length.toLocaleString('id-ID')} PTK (${cakTxt.split(' (')[0]}), ${asn.toLocaleString('id-ID')} orang (${rkPct(asn, C.length)}) berstatus ASN dan ${(C.length - asn).toLocaleString('id-ID')} orang (${rkPct(C.length - asn, C.length)}) Non-ASN. Status kepegawaian terbanyak: ${ts[0]} (${ts[1].toLocaleString('id-ID')} orang).`); }
  const tj = jabKeys.filter(k => jabLabel[k] !== rkJabBlank)[0]; if (tj) insight.push(`Jabatan PTK terbanyak: ${jabLabel[tj]} (${jabMap.get(tj).toLocaleString('id-ID')} orang).`);
  const tm = [...mapelCnt.entries()].filter(e => e[0] !== '(Belum diisi)').sort((a, b) => b[1] - a[1])[0]; if (tm) insight.push(`Mata pelajaran dengan guru terbanyak: ${tm[0]} (${tm[1].toLocaleString('id-ID')} guru).`);
  const notes = [];
  const q1 = S.filter(m => m.kec === '(Belum diisi)').length, q2 = T.bl, q3 = S.filter(m => !m.siswa).length, q4 = S.filter(m => !m.ptk).length;
  const q5 = P.filter(x => x.st === 'Belum diisi').length, q6 = P.filter(x => x.jenis === 'Guru' && !x.mapel).length, q6i = P.filter(x => x.jenis === 'Guru' && !x.mapel && x.infer).length, q7 = P.filter(x => !x.jab).length;
  if (q1) notes.push(`${q1} sekolah belum memiliki data kecamatan.`); if (q2) notes.push(`${q2} sekolah belum diisi status negeri/swasta.`);
  if (q3) notes.push(`${q3} sekolah belum memiliki jumlah siswa (rasio siswa : guru dapat tidak akurat).`); if (q4) notes.push(`${q4} sekolah belum memiliki data PTK yang terimpor dari Dapodik.`);
  if (q5) notes.push(`${q5} PTK belum diisi status kepegawaian.`); if (q6) notes.push(`${q6} guru belum diisi mata pelajaran yang diajarkan; ${q6i} di antaranya diperkirakan dari Jabatan PTK (mis. Guru Kelas), ${q6 - q6i} tetap tercatat "Belum diisi".`); if (q7) notes.push(`${q7} PTK belum diisi jabatan PTK.`);
  if (nonInduk) notes.push(`${nonInduk} PTK berstatus tugas Non Induk tidak dihitung agar tidak terjadi hitungan ganda.`);
  if (!notes.length) notes.push('Tidak ditemukan data penting yang kosong pada cakupan rekap ini.');
  const figs = [['Jumlah sekolah', T.n], ['Sekolah negeri', T.neg], ['Sekolah swasta', T.sw], ['Jumlah jenjang', JL.length], ['Jumlah kecamatan', KL.filter(k => !k.startsWith('(')).length], ['Jumlah siswa', T.siswa], ['Jumlah PTK', T.ptk], ['Guru', T.gur], ['Kepala sekolah', T.kep], ['Tenaga kependidikan', T.tdk], ['Guru ASN', T.gasn], ['Guru Non-ASN', T.gur - T.gasn], ['Rasio siswa : guru', rkRasio(T.siswa, T.gur)]];
  sections.unshift({ id: 0, sheet: 'Ringkasan', title: 'Ringkasan', intro: '', blocks: [
    { caption: 'Angka Utama', head: ['Indikator', 'Nilai'], rows: figs },
    { caption: 'Informasi Penting', text: insight.length ? insight : ['Tidak ada data pada cakupan yang dipilih.'] },
    { caption: 'Catatan Kualitas Data', text: notes }] });

  const filt = [`Jenjang: ${o.jenjang.join(', ')}`, `Status sekolah: ${o.status || 'Negeri dan Swasta'}`, `Kecamatan: ${o.kec || 'Semua kecamatan'}`, `Cakupan PTK: ${cakTxt}`];
  return { title: 'REKAPITULASI DATA SEKOLAH DAN PENDIDIK / TENAGA KEPENDIDIKAN', sub: 'Dinas Pendidikan Kabupaten Kotawaringin Timur', source: `Sumber data: Dapodik (diimpor ke DIKO), ${perTxt}`, filt, date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), sections };
}

/* ----- keluaran Word (.doc, kertas 21,5 x 33 cm lanskap, margin 1 cm) ----- */
function rkWordHtml(rep) {
  const f = v => typeof v === 'number' ? v.toLocaleString('id-ID') : esc(v == null ? '' : v);
  const isNum = v => typeof v === 'number' || /^[\d.,]+%$|^[\d.,]+ : 1$/.test(String(v));
  // Lebar kolom dihitung dari isi (kata terpanjang pada judul & panjang isi sel) lalu dikunci (table-layout:fixed),
  // sehingga tabel selalu muat di lebar halaman dan tidak terpotong di sisi kanan. Tabel dengan banyak kolom memakai huruf lebih kecil.
  const colPct = b => {
    if (b.cols) return b.cols;   // lebar kolom tetap (agar tabel per sekolah seragam)
    const w = b.head.map((h, j) => {
      const hw = Math.max(...String(h).split(/[\s\/]+/).map(x => x.length), 2);
      let mx = 0; b.rows.forEach(r => { mx = Math.max(mx, String(r[j] == null ? '' : r[j]).length); });
      const teks = b.rows.some(r => typeof r[j] === 'string' && /[A-Za-z]{3}/.test(r[j]));
      return Math.max(hw, Math.min(mx, teks ? 34 : 9), 3);
    });
    const tot = w.reduce((a, c) => a + c, 0);
    return w.map(x => Math.round(x / tot * 1000) / 10);
  };
  const tbl = b => {
    const n = b.head.length, pct = colPct(b), sz = n > 15 ? 7 : n > 11 ? 8 : 9, st = `font-size:${sz}pt;word-wrap:break-word`;
    const th = (j, ex = '') => `<th align="center" width="${pct[j]}%" ${ex} style="width:${pct[j]}%;${st}">${esc(b.head[j])}</th>`;
    let hd;
    if (b.group) {   // judul kolom dua tingkat (mis. ASN -> PNS | PPPK)
      let c = 0, r1 = '', r2 = '';
      b.group.forEach(([lab, span]) => { if (lab) { r1 += `<th align="center" colspan="${span}" style="${st}">${esc(lab)}</th>`; for (let i = 0; i < span; i++) r2 += th(c + i); } else for (let i = 0; i < span; i++) r1 += th(c + i, 'rowspan="2"'); c += span; });
      hd = `<tr style="page-break-inside:avoid">${r1}</tr><tr style="page-break-inside:avoid">${r2}</tr>`;
    } else hd = `<tr style="page-break-inside:avoid">${b.head.map((h, j) => th(j)).join('')}</tr>`;
    return `<p class="cap" align="left">${esc(b.caption)}</p><table width="100%" cellspacing="0" cellpadding="2" style="table-layout:fixed;width:100%;border-collapse:collapse"><colgroup>${pct.map(p => `<col width="${p}%" style="width:${p}%">`).join('')}</colgroup><thead>${hd}</thead><tbody>${b.rows.map((r, i) => { const tot = b.total && i === b.rows.length - 1; return `<tr${tot ? ' class="tot"' : ''} style="page-break-inside:avoid">${r.map(v => `<td align="${isNum(v) ? 'right' : 'left'}" style="${st}${tot ? ';font-weight:bold;background:#eef3fb' : ''}">${f(v)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
  };
  const body = rep.sections.map(s => `<h2 align="left">${esc(s.title)}</h2>${s.intro ? `<p class="in" align="left">${esc(s.intro)}</p>` : ''}${s.blocks.map(b => b.text ? `<p class="cap" align="left">${esc(b.caption)}</p><ul>${b.text.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : tbl(b)).join('')}`).join('');
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Rekap Sekolah</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>@page Section1{size:935.4pt 609.4pt;mso-page-orientation:landscape;margin:1cm 1cm 1cm 1cm}div.Section1{page:Section1}
body{font-family:Calibri,Arial,sans-serif;font-size:10pt;color:#111}h1{font-size:15pt;text-align:center;margin:0}p.c{text-align:center;margin:2pt 0}
h2{font-size:12.5pt;color:#1e3a8a;border-bottom:1.5pt solid #1e3a8a;padding-bottom:2pt;margin:16pt 0 6pt}.in{margin:2pt 0 6pt;color:#333}
.cap{font-weight:bold;margin:10pt 0 3pt;font-size:10pt}table{border-collapse:collapse;width:100%;table-layout:fixed;margin-bottom:6pt}tr{page-break-inside:avoid}th{background:#dbe7ff;border:.75pt solid #7f93b8;padding:3pt 4pt;font-size:9pt;text-align:center}
td{border:.75pt solid #9aa7bd;padding:2.5pt 4pt;font-size:9pt;vertical-align:top}td.n{text-align:right}tr.tot td{font-weight:bold;background:#eef3fb}
.meta td{border:0;padding:1pt 4pt;font-size:9.5pt}li{margin:2pt 0}</style></head><body><div class="Section1">
<h1 align="center">${esc(rep.title)}</h1><p class="c" align="center" style="font-size:11pt"><b>${esc(rep.sub)}</b></p><p class="c" align="center" style="font-size:9.5pt">${esc(rep.source)}</p><p class="c" align="center" style="font-size:9.5pt">${rep.filt.map(esc).join(' &nbsp;|&nbsp; ')}</p><p class="c" align="center" style="font-size:9pt;color:#555">Dicetak pada ${esc(rep.date)} melalui DIKO</p>${body}</div></body></html>`;
}

/* ----- keluaran Excel ----- */
function rkExcelWb(rep) {
  const wb = XLSX.utils.book_new();
  rep.sections.forEach(s => {
    const aoa = [[s.id ? s.title : rep.title], [rep.sub], [rep.source], [rep.filt.join(' | ')]]; if (s.intro) aoa.push([s.intro]); aoa.push([]);
    const w = [];
    const track = r => r.forEach((v, i) => { w[i] = Math.max(w[i] || 6, Math.min(48, String(v == null ? '' : v).length + 2)); });
    s.blocks.forEach(b => { aoa.push([b.caption]);
      if (b.text) b.text.forEach(t => aoa.push(['• ' + t])); else { const hx = b.headX || b.head; aoa.push(hx); track(hx); b.rows.forEach(r => { aoa.push(r); track(r); }); }
      aoa.push([]); });
    const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = w.map(x => ({ wch: x }));
    XLSX.utils.book_append_sheet(wb, ws, s.sheet.slice(0, 31));
  });
  return wb;
}

/* ----- dialog pilihan ----- */
async function openRekapSekolah() {
  const btn = $('#rks'); if (btn) btn.disabled = true;
  let sek, guru;
  try { [sek, guru] = await Promise.all([api('list', { entity: 'sekolah' }).then(r => r.rows || []), api('list', { entity: 'guru' }).then(r => r.rows || [])]); }
  catch (e) { if (btn) btn.disabled = false; return toast(e.message, 'er'); }
  if (btn) btn.disabled = false;
  if (!sek.length) return toast('Belum ada data sekolah.', 'er');
  const JL = rkJOrd([...new Set(sek.map(s => rkS(s.jenjang) || '(Belum diisi)'))]);
  const KC = [...new Set(sek.map(s => rkS(s.kecamatan)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  const SEC = [[1, 'Jenjang Sekolah', 'Jumlah sekolah, siswa, dan PTK per jenjang'], [2, 'Status Sekolah (Negeri / Swasta)', 'Perbandingan negeri-swasta per jenjang, rasio siswa : guru'], [3, 'Jumlah Guru per Status Kepegawaian', 'PNS, PPPK, honor, dll. per jenjang, status sekolah, dan jenis PTK'], [4, 'Jabatan PTK dan Mata Pelajaran', 'Jumlah PTK per jabatan, mapel yang diajarkan, dan sebarannya per jenjang'], [5, 'Sekolah per Kecamatan', 'Sebaran sekolah menurut kecamatan, jenjang, dan status']];
  const chk = (id, label, sub, on = true) => `<label style="display:flex;align-items:flex-start;gap:8px;margin:0 0 8px;font-weight:600"><input type="checkbox" id="${id}"${on ? ' checked' : ''} style="width:auto;margin-top:3px"><span>${label}${sub ? `<span class="mu" style="display:block;font-weight:400;font-size:12px">${sub}</span>` : ''}</span></label>`;
  const body = `<p class="mu" style="margin-top:0">Rekap dibuat dari data Dapodik yang sudah diimpor ke DIKO (Data Sekolah dan Data Guru/PTK). Pilih data yang ingin dimuat.</p>
  <div class="fg">
    <div class="full"><label>Data yang dimuat</label>${SEC.map(s => chk('rk_s' + s[0], `${s[0]}. ${s[1]}`, s[2])).join('')}</div>
    <div class="full"><label>Jenjang</label><div style="display:flex;gap:16px;flex-wrap:wrap">${JL.map((j, i) => `<label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:600"><input type="checkbox" class="rk_j" value="${esc(j)}" checked style="width:auto"> ${esc(j)}</label>`).join('')}</div></div>
    <div><label>Status Sekolah</label><select id="rk_st"><option value="">Negeri &amp; Swasta</option><option>Negeri</option><option>Swasta</option></select></div>
    <div><label>Kecamatan</label><select id="rk_kc"><option value="">Semua kecamatan</option>${KC.map(k => `<option>${esc(k)}</option>`).join('')}</select></div>
    <div class="full"><label>Cakupan PTK (untuk bagian 3 dan 4)</label><select id="rk_cak"><option value="semua">Semua PTK (guru, kepala sekolah, tenaga kependidikan)</option><option value="guru_kepsek">Guru dan Kepala Sekolah</option><option value="guru">Guru saja</option></select></div>
    <div class="full">${chk('rk_ni', 'Jangan hitung PTK berstatus tugas Non Induk', 'Mencegah hitungan ganda untuk PTK yang tercatat di lebih dari satu sekolah.')}${chk('rk_rinci', 'Sertakan daftar rinci per sekolah', 'Daftar sekolah per jenjang dan per kecamatan, status kepegawaian per sekolah, serta mata pelajaran dan jumlah guru per sekolah (dokumen menjadi lebih panjang).')}</div>
    <div class="full"><label>Format file</label><div style="display:flex;gap:22px;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:600"><input type="radio" name="rk_fmt" value="word" checked style="width:auto"> Word (.doc)</label><label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:600"><input type="radio" name="rk_fmt" value="excel" style="width:auto"> Excel (.xlsx)</label></div></div>
  </div>`;
  modal('Rekap Sekolah', body, async m => {
    const sec = SEC.map(s => s[0]).filter(i => $('#rk_s' + i, m).checked);
    if (!sec.length) throw new Error('Pilih minimal satu data yang akan dimuat.');
    const jenjang = $$('.rk_j', m).filter(c => c.checked).map(c => c.value);
    if (!jenjang.length) throw new Error('Pilih minimal satu jenjang.');
    const fmt = $('input[name=rk_fmt]:checked', m).value;
    const rep = rkBuildReport(sek, guru, { sec, jenjang, status: $('#rk_st', m).value, kec: $('#rk_kc', m).value, cak: $('#rk_cak', m).value, noInduk: $('#rk_ni', m).checked, rinci: $('#rk_rinci', m).checked });
    if (!rep.sections.some(s => s.id) || rep.sections[0].blocks[0].rows[0][1] === 0) throw new Error('Tidak ada sekolah yang cocok dengan pilihan tersebut.');
    const tgl = new Date().toISOString().slice(0, 10);
    if (fmt === 'excel') { await loadXLSX(); XLSX.writeFile(rkExcelWb(rep), `DIKO-Rekap-Sekolah-${tgl}.xlsx`); }
    else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rkWordHtml(rep)], { type: 'application/msword' }));
      a.download = `DIKO-Rekap-Sekolah-${tgl}.doc`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }
    toast('Rekap sekolah berhasil dibuat', 'ok');
  }, { ok: '⬇ Unduh Rekap' });
}

async function openImport() {
  try { await loadXLSX(); } catch (e) { return toast(e.message, 'er'); }
  const ent = V.ent, id = V.id;
  const fields = ent.fields.filter(f => !f.v && !f.calc);
  const refF = fields.find(f => f.t === 'ref');
  const dateKeys = new Set(fields.filter(f => f.t === 'date').map(f => f.k));
  let targets = fields.map(f => ({ k: f.k, l: f.l, r: f.r, t: f.t }));
  if (id === 'rombel') {
    // Replace Nama Rombel with Jumlah Rombel for rekap import
    targets = targets.filter(t => t.k !== 'nama_rombel');
    targets.push({ k: 'jumlah_rombel', l: 'Jumlah Rombel', r: 1, t: 'number' });
  }
  targets = targets.concat(refF ? [{ k: '_sekolah_nama', l: 'Nama Sekolah (untuk mencari sekolah bila tidak ada kolom NPSN)' }] : []);
  const KEYTXT = { sekolah: 'NPSN', guru: 'NIK (bila kosong: NIP/NUPTK, atau nama + tanggal lahir + sekolah). Satu orang yang bertugas di dua sekolah (Induk & Non Induk) tersimpan sebagai dua baris', kepsek: 'sekolah (satu kepala sekolah per sekolah)', pegawai: 'NIP', rombel: 'NPSN + jumlah rombel + tahun ajaran (format rekap 1 baris per sekolah)' }[id] || 'kunci data';
  const aliasOf = t => ((ALIAS_ENT[id] || {})[t.k] || ALIAS[t.k] || []).map(NORM).concat([NORM(t.l)]);
  const st = { wb: null, sheet: '', grid: [], hdr: 0, map: {}, dirty: false };

  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box" style="max-width:900px"><div class="mh"><b>Impor Excel — ${esc(ent.title)}</b><button type="button" class="x" aria-label="Tutup">×</button></div>
    <div class="mb"><p class="mu" style="margin-top:0">Unggah file Excel (.xlsx / .xls / .csv), misalnya hasil ekspor Dapodik. Data dicocokkan berdasarkan <b>${esc(KEYTXT)}</b>: yang sudah ada <b>diperbarui</b>, yang belum ada <b>ditambahkan</b>. Data yang tidak ada di file <b>tidak dihapus</b>. Untuk memperbarui di lain waktu, cukup impor file terbaru.</p>
    <div class="tools"><input type="file" id="ifile" accept=".xlsx,.xls,.csv" style="max-width:340px"><button type="button" class="btn sec sm" id="itpl">Unduh template kosong</button></div>
    <div id="iopt"></div><div id="ires"></div></div>
    <div class="mf"><button type="button" class="btn sec" id="icl">Tutup</button><button type="button" class="btn" id="irun" disabled>Mulai Impor</button></div></div>`;
  document.body.appendChild(m);
  const close = async () => {
    m.remove();
    if (st.dirty) { clearCache(); try { if (id === 'sekolah') S.refs = (await api('refs')).refs; await V.reload(); } catch (e) {} }
  };
  $('.x', m).onclick = close; $('#icl', m).onclick = close;

  $('#itpl', m).onclick = () => {
    const head = targets.filter(t => t.k[0] !== '_').map(t => t.t === 'ref' ? 'NPSN Sekolah' : t.l);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head]), 'Data');
    XLSX.writeFile(wb, 'template-' + id + '.xlsx');
  };

  const allAlias = new Set(); targets.forEach(t => aliasOf(t).forEach(a => allAlias.add(a)));
  const detect = grid => {
    let best = 0, bs = -1;
    grid.slice(0, 15).forEach((r, i) => { const s = r.filter(c => allAlias.has(NORM(c))).length; if (s > bs) { bs = s; best = i; } });
    return best;
  };
  const automap = headers => {
    const used = new Set(), hn = headers.map(NORM), map = {};
    targets.forEach(t => {
      map[t.k] = -1;
      for (const a of aliasOf(t)) { const i = hn.findIndex((h, j) => h === a && !used.has(j)); if (i >= 0) { map[t.k] = i; used.add(i); break; } }
    });
    return map;
  };
  const mapRow = r => {
    const o = {};
    targets.forEach(t => {
      const c = st.map[t.k];
      if (c >= 0) { let v = String(r[c] == null ? '' : r[c]).replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '').trim(); if (/^(null|nan|undefined)$/i.test(v)) v = ''; if (dateKeys.has(t.k)) v = normDate(v); o[t.k] = v; }
    });
    return o;
  };
  const dataRows = () => {
    const out = [];
    for (let i = st.hdr + 1; i < st.grid.length; i++) {
      const r = st.grid[i];
      if (!r.some(c => String(c).trim() !== '')) continue;
      const o = mapRow(r); o._n = i + 1; out.push(o);
    }
    return out;
  };

  const renderPrev = () => {
    const rows = dataRows(), cols = targets.filter(t => st.map[t.k] >= 0), sci = [];
    ['nip', 'nik', 'npsn', 'nuptk', 'npsn_sekolah'].forEach(k => { if (rows.some(r => /e\+/i.test(r[k] || ''))) sci.push(k.toUpperCase()); });
    $('#iprev', m).innerHTML = (sci.length ? `<div class="msg">Kolom ${sci.join(', ')} berisi angka berbentuk ilmiah (contoh 1.98E+17), sehingga digitnya sudah hilang. Ubah kolom itu menjadi format <b>Teks</b> di Excel (atau ambil ulang dari Dapodik), simpan, lalu unggah ulang.</div>` : '')
      + (rows.length ? `<div class="tw"><table><thead><tr><th>Baris</th>${cols.map(t => `<th>${esc(t.l)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 5).map(r => `<tr><td>${r._n}</td>${cols.map(t => `<td>${esc(r[t.k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="mu" style="margin-top:6px">${rows.length} baris data akan diproses (5 baris pertama ditampilkan).</div>` : '<div class="empty">Tidak ada baris data di bawah baris judul.</div>');
    $('#irun', m).disabled = !rows.length || sci.length > 0;
  };
  const renderMap = () => {
    const headers = (st.grid[st.hdr] || []).map(h => String(h == null ? '' : h));
    st.map = automap(headers);
    $('#imap', m).innerHTML = `<div class="tw" style="max-height:300px"><table><thead><tr><th>Data di aplikasi</th><th>Kolom di file Excel</th></tr></thead><tbody>${targets.map(t => `<tr><td>${esc(t.l)}${t.r ? ' <i style="color:var(--er)">*</i>' : ''}</td><td><select data-k="${esc(t.k)}"><option value="-1">— tidak diimpor —</option>${headers.map((h, j) => h.trim() ? `<option value="${j}"${st.map[t.k] === j ? ' selected' : ''}>${colName(j)}: ${esc(h)}</option>` : '').join('')}</select></td></tr>`).join('')}</tbody></table></div>`;
    $$('#imap select', m).forEach(s => s.onchange = () => { st.map[s.dataset.k] = Number(s.value); renderPrev(); });
    renderPrev();
  };
  const buildUI = () => {
    const sheets = st.wb.SheetNames;
    $('#iopt', m).innerHTML = `<div class="fg" style="margin:12px 0">
      ${sheets.length > 1 ? `<div><label>Lembar (sheet)</label><select id="ish">${sheets.map(s => `<option${s === st.sheet ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` : ''}
      <div><label>Baris judul kolom (terdeteksi otomatis)</label><input id="ihd" type="number" min="1" value="${st.hdr + 1}"></div>
      ${id === 'rombel' ? `<div class="full"><label>Tahun ajaran untuk semua baris (diisi bila file tidak memuat kolom Tahun Ajaran)</label><input id="ita" value="${taNow()}" placeholder="2026/2027"></div>` : ''}
      ${refF ? `<div class="full"><label>Sekolah untuk semua baris (isi bila file tidak memuat kolom NPSN)</label><select id="idef"><option value="">— tidak ada —</option>${S.refs.map(s => `<option value="${esc(s.npsn)}">${esc(s.nama)} (${esc(s.jenjang)}) · ${esc(s.npsn)}</option>`).join('')}</select></div>` : ''}
      <div class="full"><label style="font-weight:400"><input type="checkbox" id="ise" checked style="width:auto"> Kolom yang kosong di file tidak menimpa data yang sudah ada (disarankan)</label></div></div>
      <h3>Pemetaan kolom</h3><div id="imap"></div><h3 style="margin-top:14px">Pratinjau</h3><div id="iprev"></div>`;
    if ($('#ish', m)) $('#ish', m).onchange = e => setSheet(e.target.value);
    $('#ihd', m).onchange = e => { st.hdr = Math.max(0, (parseInt(e.target.value, 10) || 1) - 1); renderMap(); };
    renderMap();
  };
  const setSheet = name => {
    st.sheet = name;
    st.grid = XLSX.utils.sheet_to_json(st.wb.Sheets[name], { header: 1, raw: false, defval: '', dateNF: 'yyyy-mm-dd' });
    if (st.grid.length > 50000) { toast('File terlalu besar (maks. 50.000 baris). Pecah menjadi beberapa file.', 'er'); st.grid = []; }
    st.hdr = detect(st.grid);
    buildUI();
  };
  $('#ifile', m).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#ires', m).innerHTML = '';
    try { st.wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true, dateNF: 'yyyy-mm-dd' }); }
    catch (er) { return toast('File tidak dapat dibaca. Pastikan formatnya Excel atau CSV.', 'er'); }
    setSheet(st.wb.SheetNames[0]);
  };

  const result = (tot, errs, msg) => {
    $('#ires', m).innerHTML = `<div class="msg ${msg ? '' : 'ok'}">${msg ? esc(msg) + '<br>' : 'Selesai. '}Baru: <b>${tot.baru}</b> · Diperbarui: <b>${tot.upd}</b> · Tanpa perubahan: <b>${tot.sama}</b> · Gagal: <b>${tot.gagal}</b></div>`
      + (errs.length ? `<h3>Baris yang gagal${tot.gagal > errs.length ? ' (' + errs.length + ' pertama)' : ''}</h3><div class="tw" style="max-height:240px"><table><thead><tr><th>Baris Excel</th><th>Alasan</th></tr></thead><tbody>${errs.map(x => `<tr><td>${esc(x.n)}</td><td>${esc(x.msg)}</td></tr>`).join('')}</tbody></table></div>` : '');
  };
  $('#irun', m).onclick = async () => {
    const def = refF ? $('#idef', m).value : '';
    const ta = id === 'rombel' ? $('#ita', m).value.trim() : '';
    const miss = targets.filter(t => t.r && st.map[t.k] < 0 && !(t.t === 'ref' && (def || st.map._sekolah_nama >= 0)) && !(t.k === 'tahun_ajaran' && ta));
    if (miss.length) return toast('Kolom wajib belum dipetakan: ' + miss.map(t => t.l.replace(/ \(.*/, '')).join(', '), 'er');
    let rows = dataRows(), tot = { baru: 0, upd: 0, sama: 0, gagal: 0 }, errs = [];
    // Special for rombel: expand Jumlah Rombel into individual records
    if (id === 'rombel' && rows.some(r => r.jumlah_rombel)) {
      const expanded = [];
      rows.forEach(r => {
        const n = Math.max(1, parseInt(r.jumlah_rombel, 10) || 1);
        const totalSiswa = parseInt(r.jumlah_siswa || r.pd_total || 0, 10) || 0;
        const per = Math.floor(totalSiswa / n);
        const rem = totalSiswa % n;
        for (let k = 0; k < n; k++) {
          const nr = Object.assign({}, r);
          nr.nama_rombel = 'Rombel ' + (k + 1);
          nr.jumlah_siswa = String(per + (k < rem ? 1 : 0));
          nr.tingkat = nr.tingkat || '';
          delete nr.jumlah_rombel;
          expanded.push(nr);
        }
      });
      rows = expanded;
      toast('Mode rekap: ' + rows.length + ' rombel dibuat dari jumlah rombel', 'ok');
    }
    $('#irun', m).disabled = true; $('#ifile', m).disabled = true;
    try {
      for (let i = 0; i < rows.length; i += 200) {
        $('#ires', m).innerHTML = `<div class="msg ok">Mengimpor… ${Math.min(i + 200, rows.length)} / ${rows.length} baris. Jangan tutup halaman ini.</div>`;
        const r = await api('importData', { entity: id, rows: rows.slice(i, i + 200), skipEmpty: $('#ise', m).checked, defaultNpsn: def, defaultTahun: ta });
        st.dirty = true;
        tot.baru += r.baru; tot.upd += r.upd; tot.sama += r.sama; tot.gagal += r.gagal;
        r.errors.forEach(x => errs.push(x));
      }
      result(tot, errs.slice(0, 100));
      $('#iopt', m).hidden = true; $('#icl', m).textContent = 'Selesai';
    } catch (er) {
      st.dirty = true;
      result(tot, errs.slice(0, 100), 'Impor terhenti: ' + er.message + ' Sebagian data mungkin sudah masuk; mengimpor ulang file yang sama aman (tidak menggandakan data).');
      $('#ifile', m).disabled = false; $('#irun', m).disabled = false;
    }
  };
}

/* ---------- lokasi sekolah ---------- */
async function pageLokasi() {
  await ensureLeaflet();
  const ent = S.schema.sekolah; $('#ttl').textContent = 'Lokasi Sekolah';
  $('#view').innerHTML = '<div class="card mu">Memuat…</div>';
  const rows = (await api('list', { entity: 'sekolah' })).rows.filter(r => r.status_sekolah === 'Negeri');   // hanya sekolah negeri
  V = { id: 'sekolah', ent, rows, q: '', flt: {}, page: 1, reload: pageLokasi };
  $('#view').innerHTML = `<div class="card"><div class="tools"><input id="q" type="search" placeholder="Cari sekolah / kecamatan…">
    <select id="jf"><option value="">Semua Jenjang</option>${['TK', 'SD', 'SMP'].map(j => `<option>${j}</option>`).join('')}</select>
    <div class="sp"></div><span class="mu">Hanya sekolah negeri · ${['TK', 'SD', 'SMP'].map(j => `<span class="dot" style="background:${COL[j]}"></span>${j}`).join('')}</span></div>
    <div id="map"></div><div id="ltbl"></div></div>`;
  const draw = () => {
    const q = $('#q').value.toLowerCase(), jf = $('#jf').value;
    const list = rows.filter(r => (!jf || r.jenjang === jf) && (!q || (r.nama + ' ' + r.kecamatan + ' ' + r.npsn).toLowerCase().includes(q)));
    drawMap(list);
    $('#ltbl').innerHTML = list.length ? `<div class="tw" style="max-height:360px"><table><thead><tr><th>Sekolah</th><th>Jenjang</th><th>Kecamatan</th><th>Koordinat</th><th></th></tr></thead><tbody>${list.map(r => {
      const ok = isFinite(parseFloat(r.lat)) && isFinite(parseFloat(r.lng)) && r.lat !== '' && r.lng !== '';
      return `<tr><td>${esc(r.nama)}</td><td>${cell({ t: 'select' }, r.jenjang)}</td><td>${esc(r.kecamatan)}</td><td>${ok ? esc(r.lat + ', ' + r.lng) : '<span class="mu">belum diisi</span>'}</td>
      <td class="act">${ok ? `<a class="btn sm sec" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${encodeURIComponent(r.lat + ',' + r.lng)}">Google Maps</a> ` : ''}${ent.ops.includes('update') && !RO() ? `<button class="btn sm sec" data-id="${esc(r.id)}">Ubah lokasi</button>` : ''}</td></tr>`;
    }).join('')}</tbody></table></div>` : '<div class="empty">Tidak ada sekolah negeri yang cocok. Pastikan kolom Status Sekolah di Data Sekolah sudah terisi \"Negeri\".</div>';
  };
  $('#q').oninput = draw; $('#jf').onchange = draw;
  $('#ltbl').onclick = e => { const b = e.target.closest('button[data-id]'); if (b) openForm(rows.find(r => r.id === b.dataset.id)); };
  draw();
}
function drawMap(list) {
  if (typeof L === 'undefined') { $('#map').innerHTML = '<div class="empty">Peta tidak dapat dimuat (periksa koneksi internet).</div>'; return; }
  if (!MAP) {
    MAP = L.map('map').setView([-2.5, 118], 5);
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    const satelit = L.tileLayer(esri + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics' });
    const label = L.tileLayer(esri + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: '&copy; Esri' });
    const jalan = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' });
    satelit.addTo(MAP); label.addTo(MAP);   // tampilan awal: satelit + nama tempat
    L.control.layers({ 'Satelit': satelit, 'Peta jalan': jalan }, { 'Nama tempat': label }, { collapsed: false }).addTo(MAP);
    MAP._lg = L.layerGroup().addTo(MAP);
  }
  MAP._lg.clearLayers(); const pts = [];
  list.forEach(r => {
    const la = parseFloat(r.lat), ln = parseFloat(r.lng);
    if (r.lat === '' || r.lng === '' || !isFinite(la) || !isFinite(ln) || (la === 0 && ln === 0)) return;
    L.circleMarker([la, ln], { radius: 8, color: '#fff', weight: 2, fillColor: COL[r.jenjang] || '#555', fillOpacity: .9 })
      .bindPopup(`<b>${esc(r.nama)}</b><br>${esc(r.jenjang)} · ${esc(r.kecamatan)}<br>NPSN ${esc(r.npsn)}`).addTo(MAP._lg);
    pts.push([la, ln]);
  });
  if (pts.length) MAP.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
  setTimeout(() => MAP && MAP.invalidateSize(), 80);
}

/* ---------- mulai ---------- */

async function pageRiwayatGuru() {
  $('#ttl').textContent = 'Riwayat Perubahan Data Guru';
  $('#view').innerHTML = '<div class="card mu">Memuat riwayat…</div>';
  try {
    const r = await api('listRiwayatGuru');
    const rows = r.rows || [];
    const jenisOpts = ['', 'Baru', 'Update', 'Mutasi Sekolah', 'Perubahan Mapel', 'Perubahan Status', 'Hilang / Potensi Pensiun', 'Lainnya'];
    let html = `<div class="card">
      <div class="tools">
        <input type="search" id="rq" placeholder="Cari nama / NIP…" style="max-width:240px">
        <select id="rj"><option value="">Semua Jenis</option>${jenisOpts.filter(Boolean).map(j => `<option>${esc(j)}</option>`).join('')}</select>
        <div class="sp"></div>
        ${RO() ? '' : '<button class="btn sec" id="deteksiHilang">Deteksi Guru Hilang</button>'}
        <button class="btn sec" id="exportR">Export CSV</button>
      </div>
      <div class="tw" id="rtbl">
        ${rows.length ? `<table><thead><tr>
          <th>Waktu</th><th>Nama</th><th>NIP</th><th>Jenis</th><th>Sekolah Asal</th><th>Sekolah Tujuan</th><th>Mapel Lama → Baru</th><th>Keterangan</th><th>Aksi</th>
        </tr></thead><tbody>
        ${rows.map(x => `<tr data-id="${esc(x.id)}">
          <td>${esc((x.dibuat_pada||'').slice(0,16))}</td>
          <td>${esc(x.nama)}</td>
          <td>${esc(x.nip||'')}</td>
          <td><span class="badge ${x.jenis_perubahan.includes('Hilang')?'er':x.jenis_perubahan==='Mutasi Sekolah'?'wr':'ok'}">${esc(x.jenis_perubahan)}</span></td>
          <td>${esc(x.sekolah_asal||'–')}</td>
          <td>${esc(x.sekolah_tujuan||'–')}</td>
          <td>${esc(x.mapel_lama||'–')} → ${esc(x.mapel_baru||'–')}</td>
          <td style="max-width:220px;white-space:normal">${esc(x.keterangan||'')}</td>
          <td class="act">${RO() ? '' : `<button class="btn sm sec" data-edit="${esc(x.id)}">Ubah Keterangan</button>`}</td>
        </tr>`).join('')}
        </tbody></table>` : '<div class="empty">Belum ada riwayat perubahan.</div>'}
      </div>
    </div>`;
    $('#view').innerHTML = html;

    const filter = () => {
      const q = $('#rq').value.toLowerCase();
      const j = $('#rj').value;
      $$('#rtbl tbody tr').forEach(tr => {
        const txt = tr.textContent.toLowerCase();
        const show = (!q || txt.includes(q)) && (!j || txt.includes(j.toLowerCase()));
        tr.style.display = show ? '' : 'none';
      });
    };
    $('#rq').oninput = filter;
    $('#rj').onchange = filter;

    if ($('#deteksiHilang')) $('#deteksiHilang').onclick = async () => {
      const bulan = prompt('Bulan Dapodik (contoh: 11 atau November):');
      if (!bulan) return;
      const tahun = prompt('Tahun Dapodik (contoh: 2026):');
      if (!tahun) return;
      if (!confirm(`Deteksi guru yang tidak tersinkron pada ${bulan}/${tahun}?\nGuru yang tidak muncul akan dicatat sebagai "Hilang / Potensi Pensiun".`)) return;
      try {
        const res = await api('deteksiGuruHilang', { bulan, tahun });
        toast(`Berhasil mencatat ${res.created || 0} guru hilang`, 'ok');
        pageRiwayatGuru();
      } catch (e) { toast(e.message, 'er'); }
    };

    $('#exportR').onclick = () => {
      const cols = ['dibuat_pada','nama','nip','nik','nuptk','jenis_perubahan','sekolah_asal','sekolah_tujuan','mapel_lama','mapel_baru','status_lama','status_baru','keterangan','sumber','bulan_dapodik','tahun_dapodik'];
      const csv = [cols.join(',')].concat(rows.map(r => cols.map(c => '"' + String(r[c]||'').replace(/"/g,'""') + '"').join(','))).join('\n');
      const a = document.createElement('a');
      a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      a.download = 'riwayat-perubahan-guru.csv';
      a.click();
    };

    $('#view').onclick = async e => {
      const btn = e.target.closest('[data-edit]');
      if (!btn) return;
      const id = btn.dataset.edit;
      const rec = rows.find(x => x.id === id);
      if (!rec) return;
      const m = modal('Ubah Keterangan', `
        <div class="fg">
          <div class="full"><label>Nama</label><input value="${esc(rec.nama)}" disabled></div>
          <div class="full"><label>Jenis Perubahan</label>
            <select id="jns">${jenisOpts.filter(Boolean).map(j => `<option ${j===rec.jenis_perubahan?'selected':''}>${esc(j)}</option>`).join('')}</select>
          </div>
          <div class="full"><label>Keterangan</label><textarea id="ket" rows="4">${esc(rec.keterangan||'')}</textarea></div>
        </div>`, async () => {
          await api('updateRiwayatGuru', { id, jenis_perubahan: $('#jns').value, keterangan: $('#ket').value });
          toast('Keterangan diperbarui', 'ok');
          pageRiwayatGuru();
        });
    };
  } catch (e) {
    $('#view').innerHTML = `<div class="card err">${esc(e.message)}</div>`;
  }
}


async function pageSinkronDapodik() {
  $('#ttl').textContent = 'Sinkronisasi Dapodik';
  $('#view').innerHTML = `
    <div class="dash-welcome" style="margin-bottom:20px">
      <div>
        <div class="eyebrow">INTEGRASI DAPODIK</div>
        <h2>Sinkronisasi Data dari Dapodik</h2>
        <p>Tarik data resmi Dapodik ke DIKO secara berkala</p>
      </div>
    </div>

    <div class="card">
      <h3>Cara Sinkronisasi (Rekomendasi)</h3>
      <ol style="line-height:1.8;margin:12px 0 0 20px">
        <li>Buka aplikasi <b>Dapodik</b> di komputer sekolah / server dinas</li>
        <li>Login sebagai Operator</li>
        <li>Masuk menu <b>GTK</b> → <b>Unduh</b> → pilih format Excel (Individu Guru / PTK)</li>
        <li>Unduh juga data <b>Sekolah</b> dan <b>Rombel</b> jika diperlukan</li>
        <li>Di DIKO, gunakan tombol di bawah untuk mengimpor file Excel tersebut</li>
        <li>Setelah import selesai, buka <b>Riwayat Perubahan Guru</b> untuk melihat mutasi, perubahan mapel, dan guru yang hilang (potensi pensiun)</li>
      </ol>
      <p class="mu" style="margin-top:12px">Catatan: Dapodik tidak menyediakan API publik nasional yang bisa diakses langsung dari Google Apps Script. Metode Excel adalah cara resmi dan paling stabil.</p>
    </div>

    <div class="dash-kpis" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <div class="kpi-card" style="cursor:pointer" onclick="location.hash='#/guru';setTimeout(()=>openImport(),600)">
        <div class="kpi-icon">👨‍🏫</div>
        <div><b>Import Guru</b><small>Dari Excel Dapodik GTK</small></div>
      </div>
      <div class="kpi-card" style="cursor:pointer" onclick="location.hash='#/sekolah';setTimeout(()=>openImport(),600)">
        <div class="kpi-icon">🏫</div>
        <div><b>Import Sekolah</b><small>Data satuan pendidikan</small></div>
      </div>
      <div class="kpi-card" style="cursor:pointer" onclick="location.hash='#/rombel';setTimeout(()=>openImport(),600)">
        <div class="kpi-icon">📚</div>
        <div><b>Import Rombel</b><small>Data rombongan belajar</small></div>
      </div>
      <div class="kpi-card" style="cursor:pointer" onclick="location.hash='#/riwayat_guru'">
        <div class="kpi-icon">📜</div>
        <div><b>Lihat Riwayat</b><small>Mutasi & perubahan data</small></div>
      </div>
    </div>

    <div class="card">
      <h3>Deteksi Perubahan Setelah Import</h3>
      <p>Setelah mengimpor data guru terbaru, jalankan deteksi untuk mencatat guru yang tidak muncul (potensi pensiun atau mutasi keluar).</p>
      <div class="fg" style="max-width:480px">
        <div><label>Bulan Dapodik</label><input id="dbulan" placeholder="11 atau November"></div>
        <div><label>Tahun Dapodik</label><input id="dtahun" placeholder="2026"></div>
      </div>
      <p style="margin-top:12px"><button class="btn" id="btnDeteksi">Jalankan Deteksi Guru Hilang</button></p>
      <div id="deteksiResult"></div>
    </div>

    <div class="card">
      <h3>WebService Dapodik (Opsional / Lanjutan)</h3>
      <p class="mu">Jika Anda memiliki akses ke server Dapodik lokal yang bisa dijangkau (bukan localhost), token WebService bisa digunakan. Saat ini DIKO menggunakan metode Excel karena lebih aman dan tidak memerlukan koneksi langsung ke komputer sekolah.</p>
      <p>Token WebService dibuat di Dapodik → <b>Pengaturan → Web Service</b> (sama seperti yang dipakai e-Rapor).</p>
    </div>
  `;

  $('#btnDeteksi').onclick = async () => {
    const bulan = $('#dbulan').value.trim();
    const tahun = $('#dtahun').value.trim();
    if (!bulan || !tahun) return toast('Isi bulan dan tahun', 'wr');
    if (!confirm('Deteksi guru yang tidak tersinkron pada periode ini?')) return;
    try {
      const res = await api('deteksiGuruHilang', { bulan, tahun });
      $('#deteksiResult').innerHTML = `<div class="msg ok" style="margin-top:12px">Berhasil mencatat <b>${res.created || 0}</b> guru yang hilang / potensi pensiun. Lihat di menu Riwayat Perubahan Guru.</div>`;
      toast('Deteksi selesai', 'ok');
    } catch (e) {
      toast(e.message, 'er');
    }
  };
}


/* ---------- Modul Sekolah ---------- */
let PSK_REQ = 0;
const PSK_ASN = ['PNS', 'CPNS', 'PPPK', 'PPPK Paruh Waktu'];
async function pagePortalSekolah() {
  $('#ttl').textContent = 'Modul Sekolah';
  const u = S.user, isSk = u.role === 'sekolah', has = id => (u.menus || []).includes(id);
  const items = [
    ['sekolah', 'Data Sekolah', '🏫', 'Profil dan data satuan pendidikan'],
    ['guru', 'Data Guru', '👨‍🏫', 'Guru dan tenaga kependidikan'],
    ['kepsek', 'Data Kepala Sekolah', '👨‍💼', 'Data kepala sekolah'],
    ['rombel', 'Data Rombel', '📚', 'Rombongan belajar dan jumlah siswa'],
    ['lokasi', 'Lokasi Sekolah', '📍', 'Titik koordinat sekolah'],
    ['dashboard', 'Dashboard', '📊', 'Rekap pendidikan negeri']
  ].filter(x => has(x[0]));
  const layanan = isSk ? `<h3 style="margin-top:18px">Layanan Sekolah</h3><div class="card" style="padding:0;overflow:hidden">
      ${items.map((x, i) => `<a href="#/${x[0]}" style="display:flex;align-items:center;padding:16px;text-decoration:none;color:inherit;${i ? 'border-top:1px solid #eee' : ''}">
        <span style="font-size:24px;margin-right:12px">${x[2]}</span><div><b>${esc(x[1])}</b><div class="mu" style="font-size:12px">${esc(x[3])}</div></div></a>`).join('')}</div>` : '';
  const refs = (S.refs || []).slice().sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
  const kecs = [...new Set(refs.map(r => r.kecamatan).filter(Boolean))].sort();
  const jjs = [...new Set(refs.map(r => r.jenjang).filter(Boolean))].sort();
  let npsn = isSk ? (u.npsn || '') : '';
  if (!isSk) { try { npsn = sessionStorage.getItem('psk') || ''; } catch (e) {} if (!refs.some(r => r.npsn === npsn)) npsn = ''; }
  $('#view').innerHTML = `${isSk ? '' : `<div class="card"><h3>Pilih Sekolah</h3>
    <div class="fg">
      <div><label>Jenjang</label><select id="ps_j"><option value="">Semua jenjang</option>${jjs.map(j => `<option>${esc(j)}</option>`).join('')}</select></div>
      <div><label>Kecamatan</label><select id="ps_k"><option value="">Semua kecamatan</option>${kecs.map(k => `<option>${esc(k)}</option>`).join('')}</select></div>
      <div class="full"><label>Cari nama sekolah / NPSN</label><input id="ps_q" type="search" placeholder="Ketik untuk menyaring daftar di bawah…" autocomplete="off"></div>
      <div class="full"><label>Sekolah <i>*</i></label><select id="ps_s"></select></div>
    </div></div>`}
    <div id="psv">${npsn ? '<div class="card mu">Memuat…</div>' : '<div class="card"><div class="empty">Pilih sekolah pada kotak di atas untuk menampilkan seluruh informasinya.</div></div>'}</div>${layanan}`;
  const muat = async n => {
    const my = ++PSK_REQ;
    if (!n) { $('#psv').innerHTML = '<div class="card"><div class="empty">Pilih sekolah pada kotak di atas untuk menampilkan seluruh informasinya.</div></div>'; return; }
    $('#psv').innerHTML = '<div class="card mu">Memuat data sekolah…</div>';
    try { const r = await api('profilSekolah', { npsn: n }); if (my === PSK_REQ) paintSekolah(r); }
    catch (e) { if (my === PSK_REQ) $('#psv').innerHTML = `<div class="card err">${esc(e.message)}</div>`; }
  };
  if (!isSk) {
    const isi = () => {
      const q = $('#ps_q').value.trim().toLowerCase(), j = $('#ps_j').value, k = $('#ps_k').value, cur = $('#ps_s').value || npsn;
      const list = refs.filter(r => (!j || r.jenjang === j) && (!k || r.kecamatan === k) && (!q || (r.nama + ' ' + r.npsn).toLowerCase().includes(q)));
      $('#ps_s').innerHTML = `<option value="">— pilih sekolah (${list.length} sekolah) —</option>` + list.map(r =>
        `<option value="${esc(r.npsn)}"${r.npsn === cur ? ' selected' : ''}>${esc(r.nama)} (${esc(r.jenjang)}) · ${esc(r.npsn)}</option>`).join('');
    };
    ['ps_q'].forEach(i => $('#' + i).oninput = isi);
    ['ps_j', 'ps_k'].forEach(i => $('#' + i).onchange = isi);
    $('#ps_s').onchange = () => { npsn = $('#ps_s').value; try { sessionStorage.setItem('psk', npsn); } catch (e) {} muat(npsn); };
    isi();
  }
  if (npsn) muat(npsn);
}

function paintSekolah(r) {
  const s = r.sekolah, g = r.guru || [], kep = (r.kepsek || [])[0], rb = r.rombel || [], pb = r.pembina || [];
  const v = x => (x === '' || x == null) ? '<span class="mu">–</span>' : esc(x);
  const vd = x => x ? esc(fmtDate(x)) : '<span class="mu">–</span>';
  const row = (l, x) => `<dt>${esc(l)}</dt><dd>${x}</dd>`;
  const num = x => { const n = parseFloat(x); return isFinite(n) ? n : 0; };
  const hitung = (a, f) => a.reduce((m, x) => { const k = f(x) || '(belum diisi)'; m[k] = (m[k] || 0) + 1; return m; }, {});
  const chips = o => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => `<span class="badge" style="margin:2px 4px 2px 0">${esc(k)} · <b>${o[k]}</b></span>`).join('') || '<span class="mu">–</span>';
  const lat = parseFloat(s.lat), lng = parseFloat(s.lng), adaPeta = isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0);
  const induk = g.filter(x => x.status_tugas !== 'Non Induk'), non = g.filter(x => x.status_tugas === 'Non Induk');
  const nGuru = induk.filter(x => x.jenis_ptk === 'Guru').length, nTendik = induk.filter(x => x.jenis_ptk === 'Tenaga Kependidikan').length;
  const nAsn = induk.filter(x => PSK_ASN.includes(x.status)).length;
  const tas = [...new Set(rb.map(x => x.tahun_ajaran).filter(Boolean))].sort().reverse();
  const kpi = (ico, val, lbl, sub) => `<div class="kpi-card"><div class="kpi-icon">${ico}</div><div style="min-width:0"><b style="font-size:17px;line-height:1.3;overflow-wrap:anywhere">${val}</b><small>${esc(lbl)}</small>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const stat = s.status_sekolah ? `<span class="badge ${s.status_sekolah === 'Negeri' ? 'ok' : 'wr'}" style="margin-right:6px">${esc(s.status_sekolah)}</span>` : '';
  $('#psv').innerHTML = `
  <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:22px 24px;margin-bottom:16px;border-radius:18px;color:#fff;background:linear-gradient(125deg,#0f172a 0%,#1e3a8a 55%,#2563eb 100%);box-shadow:0 14px 30px rgba(15,23,42,.18)">
    <div style="font-size:44px;line-height:1">🏫</div>
    <div style="min-width:0;flex:1"><div style="font-size:10px;letter-spacing:.12em;font-weight:750;color:#a9c9f7">PROFIL SATUAN PENDIDIKAN</div>
      <h2 style="margin:3px 0 6px;font-size:22px;overflow-wrap:anywhere">${esc(s.nama)}</h2>
      <div style="font-size:13px;color:#d6e5fa">NPSN ${esc(s.npsn)}${s.kecamatan ? ' · Kec. ' + esc(s.kecamatan) : ''}${s.desa ? ' · ' + esc(s.desa) : ''}</div>
      <div style="margin-top:8px">${stat}${s.jenjang ? `<span class="badge" style="margin-right:6px">${esc(s.jenjang)}</span>` : ''}${s.akreditasi ? `<span class="badge">Akreditasi ${esc(s.akreditasi)}</span>` : ''}</div></div>
  </div>
  <div class="dash-kpis" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
    ${kpi('🧒', rb.length ? num(rb.filter(x => x.tahun_ajaran === tas[0]).reduce((a, x) => a + num(x.jumlah_siswa), 0)) : v(s.jumlah_siswa), 'Jumlah Siswa', rb.length ? 'menurut rombel TA ' + esc(tas[0]) : 'menurut Data Sekolah')}
    ${kpi('📚', rb.length ? rb.filter(x => x.tahun_ajaran === tas[0]).length : '<span class="mu">–</span>', 'Rombongan Belajar', rb.length ? 'TA ' + esc(tas[0]) : 'belum ada data rombel')}
    ${kpi('👨‍🏫', nGuru, 'Guru', non.length ? '+ ' + non.length + ' tugas non induk' : '')}
    ${kpi('🗂️', nTendik, 'Tenaga Kependidikan', '')}
    ${kpi('🪪', induk.length ? nAsn + ' / ' + induk.length : '<span class="mu">–</span>', 'ASN dari total PTK induk', induk.length ? 'PNS, CPNS, PPPK' : '')}
    ${kpi('👨‍💼', kep ? esc(kep.nama) : '<span class="mu">Belum ada</span>', 'Kepala Sekolah', kep && kep.status_kepsek ? esc(kep.status_kepsek) : '')}
  </div>
  <div class="dash-grid" style="margin-bottom:14px">
    <div class="card"><h3>Identitas Sekolah</h3><dl>
      ${row('NPSN', v(s.npsn))}${row('Nama Sekolah', v(s.nama))}${row('Jenjang', v(s.jenjang))}${row('Status', v(s.status_sekolah))}${row('Akreditasi', v(s.akreditasi))}
      ${row('Alamat', v(s.alamat))}${row('Desa / Kelurahan', v(s.desa))}${row('Kecamatan', v(s.kecamatan))}${row('No. Telepon', v(s.no_telp))}${row('Jumlah Siswa (data sekolah)', v(s.jumlah_siswa))}
      ${row('Koordinat', adaPeta ? esc(s.lat + ', ' + s.lng) + ` &nbsp;<a class="btn sm sec" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${encodeURIComponent(lat + ',' + lng)}">Buka Google Maps</a>` : '<span class="mu">belum diisi</span>')}
    </dl></div>
    <div>
      <div class="card"><h3>Kepala Sekolah</h3>${kep ? `<dl>${row('Nama', v(kep.nama))}${row('NIP', v(kep.nip))}${row('Status Jabatan', v(kep.status_kepsek))}${row('Pangkat / Gol', v(kep.golongan))}${row('No. SK', v(kep.no_sk))}${row('TMT Jabatan', vd(kep.tmt))}${row('No. HP', v(kep.no_hp))}</dl>` : '<div class="empty">Belum ada data kepala sekolah untuk sekolah ini.</div>'}</div>
      <div class="card"><h3>Pengawas Pembina</h3>${pb.length ? pb.map((p, i) => `<div style="padding:8px 0;${i ? 'border-top:1px solid #f1f5f9' : ''}${p.status === 'Pensiun' ? ';color:#dc2626' : ''}"><b>${esc(p.nama)}</b>${p.status && p.status !== 'Aktif' ? ` <span class="badge ${p.status === 'Pensiun' ? 'er' : 'wr'}">${esc(p.status)}</span>` : ''}${!p.cocok ? ' <span class="badge wr">nama perlu dikoreksi</span>' : ''}
        <div class="mu" style="font-size:12px">${esc(p.kategori)}${p.nip ? ' · NIP ' + esc(p.nip) : ''}${p.pangkat_gol ? ' · ' + esc(p.pangkat_gol) : ''}</div></div>`).join('') : '<div class="empty">Belum tercatat di Wilayah Binaan pengawas.</div>'}</div>
    </div>
  </div>
  <div class="card"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Rombongan Belajar</h3><div class="sp"></div>
    ${tas.length ? `<label style="margin:0;display:flex;gap:6px;align-items:center">Tahun Ajaran <select id="ps_ta" style="width:auto">${tas.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>` : ''}</div>
    <div id="ps_rb" style="margin-top:10px"></div></div>
  <div class="card"><h3>Guru dan Tenaga Kependidikan <span class="mu" style="font-weight:500;font-size:12px">(${g.length} data)</span></h3>
    <div style="margin-bottom:10px"><div class="mu" style="font-size:12px">Status kepegawaian</div>${chips(hitung(induk, x => x.status))}
      <div class="mu" style="font-size:12px;margin-top:6px">Jenis PTK</div>${chips(hitung(induk, x => x.jenis_ptk))}</div>
    ${g.length ? '<div class="tools"><input id="ps_gq" type="search" placeholder="Cari nama / NIP / mapel…"><div class="sp"></div></div><div id="ps_gt"></div>' : '<div class="empty">Belum ada data guru untuk sekolah ini.</div>'}</div>`;
  const gambarRb = () => {
    const ta = $('#ps_ta') ? $('#ps_ta').value : '';
    const list = rb.filter(x => x.tahun_ajaran === ta).sort((a, b) => String(a.tingkat).localeCompare(String(b.tingkat), 'id', { numeric: true }) || String(a.nama_rombel).localeCompare(String(b.nama_rombel), 'id', { numeric: true }));
    $('#ps_rb').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th>No</th><th>Nama Rombel</th><th>Tingkat / Kelas</th><th>Jumlah Siswa</th></tr></thead><tbody>
      ${list.map((x, i) => `<tr><td>${i + 1}</td><td>${v(x.nama_rombel)}</td><td>${v(x.tingkat)}</td><td>${v(x.jumlah_siswa)}</td></tr>`).join('')}
      <tr><td></td><td colspan="2"><b>Total</b></td><td><b>${list.reduce((a, x) => a + num(x.jumlah_siswa), 0)}</b></td></tr></tbody></table></div>` : '<div class="empty">Belum ada data rombel untuk sekolah ini.</div>';
  };
  if ($('#ps_ta')) $('#ps_ta').onchange = gambarRb;
  gambarRb();
  const urut = g.slice().sort((a, b) => (a.status_tugas === 'Non Induk') - (b.status_tugas === 'Non Induk') || (b.jenis_ptk === 'Kepala Sekolah') - (a.jenis_ptk === 'Kepala Sekolah') || String(a.nama).localeCompare(String(b.nama)));
  const gambarG = () => {
    const q = ($('#ps_gq').value || '').toLowerCase();
    const list = urut.filter(x => !q || (x.nama + ' ' + x.nip + ' ' + x.mapel + ' ' + x.jabatan_ptk).toLowerCase().includes(q));
    $('#ps_gt').innerHTML = list.length ? `<div class="tw" style="max-height:480px"><table><thead><tr><th>No</th><th>Nama</th><th>NIP</th><th>Jenis PTK / Jabatan</th><th>Status</th><th>Pangkat / Gol</th><th>Mapel · Jam</th><th>Tugas</th></tr></thead><tbody>
      ${list.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.nama)}</b><br><span class="mu">${esc(x.jenis_kelamin || '')}${x.pendidikan ? ' · ' + esc(x.pendidikan) : ''}</span></td><td style="white-space:nowrap">${v(x.nip)}</td>
        <td>${v(x.jenis_ptk)}${x.jabatan_ptk ? '<br><span class="mu">' + esc(x.jabatan_ptk) + '</span>' : ''}</td><td>${v(x.status)}</td><td>${v(x.golongan)}</td>
        <td>${x.mapel ? esc(x.mapel) : '<span class="mu">–</span>'}${x.jam_mengajar ? ' · ' + esc(x.jam_mengajar) + ' jam' : ''}</td>
        <td><span class="badge ${x.status_tugas === 'Non Induk' ? 'wr' : ''}">${esc(x.status_tugas || 'Induk')}</span>${x.jabatan_kepsek === 'Ya' ? ' <span class="badge ok">Kepsek</span>' : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Tidak ada yang cocok.</div>';
  };
  if ($('#ps_gq')) { $('#ps_gq').oninput = gambarG; gambarG(); }
}

/* ---------- Pembinaan Disiplin (hanya baca) ---------- */
async function pagePembinaan() {
  $('#ttl').textContent = 'Pembinaan Disiplin';
  $('#view').innerHTML = '<div class="card mu">Memuat data…</div>';
  const r = await api('pdList', {}, true);
  const rows = r.rows || [], canDel = !!r.bisa_hapus && !RO();
  const JN = ['Pemanggilan I', 'Pemanggilan II', 'BAP', 'Pelimpahan'];
  const LBL = { 'Pemanggilan I': 'Surat Pemanggilan I', 'Pemanggilan II': 'Surat Pemanggilan II', 'BAP': 'BAP', 'Pelimpahan': 'Surat Pelimpahan' };
  const dok = k => {
    const b = JN.map(j => (k.dokumen || []).find(d => d.jenis === j)).filter(Boolean)
      .map(d => `<button class="btn sm sec" data-doc="${esc(d.id)}">${esc(LBL[d.jenis] || d.jenis)}</button>`).join(' ');
    return b || '<span class="mu">Belum ada dokumen</span>';
  };
  const proses = s => `<span class="badge ${s === 'Pelimpahan' ? 'ok' : 'wr'}">${esc(s || '–')}</span>`;
  $('#view').innerHTML = `<div class="card">
    <div class="tools"><input id="pq" type="search" placeholder="Cari nama / NIP / sekolah…"><div class="sp"></div>
      <span class="mu">${rows.length} orang${canDel ? '' : ' · hanya baca'}</span></div>
    <div id="ptbl"></div></div>`;
  const draw = () => {
    const q = ($('#pq').value || '').toLowerCase();
    const list = rows.filter(k => !q || (k.nama + ' ' + k.nip + ' ' + k.sekolah + ' ' + k.pelanggaran).toLowerCase().includes(q));
    $('#ptbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th>No</th><th>Nama</th><th>Satuan Pendidikan</th><th>Pelanggaran</th><th>Proses</th><th>Dokumen</th>${canDel ? '<th></th>' : ''}</tr></thead><tbody>
      ${list.map((k, i) => `<tr><td>${i + 1}</td><td><b>${esc(k.nama)}</b><br><span class="mu">${esc(k.nip || 'tanpa NIP')}</span></td><td>${esc(k.sekolah || '–')}</td><td>${esc(k.pelanggaran || '–')}</td><td>${proses(k.proses)}</td><td class="act" style="text-align:left;min-width:240px">${dok(k)}</td>${canDel ? `<td><button class="btn sm dan" data-del="${esc(k.id)}">Hapus</button></td>` : ''}</tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Belum ada data pembinaan disiplin.</div>';
  };
  $('#pq').oninput = draw; draw();
  $('#view').onclick = async e => {
    const b = e.target.closest('[data-doc]'), d = e.target.closest('[data-del]');
    if (b) {
      const w = window.open('', '_blank');           // dibuka dulu agar tidak diblokir pop-up
      try {
        const f = await api('pdFile', { id: b.dataset.doc }, true);
        const bin = atob(f.b64), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
        if (w) w.location = url; else window.open(url, '_blank');
      } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
    }
    if (d && canDel && confirm('Hapus data pembinaan beserta seluruh dokumennya? Tindakan tidak dapat dibatalkan.')) {
      try { await api('pdDelete', { id: d.dataset.del }, true); toast('Data dihapus', 'ok'); pagePembinaan(); }
      catch (er) { toast(er.message, 'er'); }
    }
  };
}

/* ---------- Mediasi Perceraian (hanya baca; proses dikerjakan di Modul Mediasi) ---------- */
async function pageMediasi() {
  $('#ttl').textContent = 'Mediasi Perceraian';
  $('#view').innerHTML = '<div class="card mu">Memuat data…</div>';
  const r = await api('mdList', {}, true);
  const rows = r.rows || [];
  const JN = ['Dok. Pendukung', 'Panggilan I', 'Panggilan II', 'BAP Penggugat', 'BAP Tergugat', 'BA Mediasi I', 'BA Mediasi II', 'Surat Pernyataan', 'Telaahan', 'Pelimpahan'];
  const LBL = { 'Panggilan I': 'Pemanggilan I', 'Panggilan II': 'Pemanggilan II', 'BA Mediasi I': 'Mediasi I', 'BA Mediasi II': 'Mediasi II' };
  const dok = k => {
    const b = JN.map(j => (k.dokumen || []).find(d => d.jenis === j)).filter(Boolean)
      .map(d => `<button class="btn sm sec" data-doc="${esc(d.id)}">${esc(LBL[d.jenis] || d.jenis)}</button>`).join(' ');
    return b || '<span class="mu">Belum ada dokumen</span>';
  };
  const proses = s => `<span class="badge ${s === 'Selesai' ? 'ok' : 'wr'}">${esc(s || '–')}</span>`;
  $('#view').innerHTML = `<div class="card">
    <div class="tools"><input id="mq" type="search" placeholder="Cari nama / NIP / sekolah / pasangan…"><div class="sp"></div>
      <span class="mu">${rows.length} orang · hanya baca (diproses di Modul Mediasi)</span></div>
    <div id="mtbl"></div></div>`;
  const draw = () => {
    const q = ($('#mq').value || '').toLowerCase();
    const list = rows.filter(k => !q || (k.nama + ' ' + k.nip + ' ' + k.sekolah + ' ' + k.pasangan + ' ' + k.no_perkara + ' ' + (k.pelapor || '')).toLowerCase().includes(q));
    $('#mtbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th>No</th><th>Nama</th><th>Satuan Pendidikan</th><th>Kedudukan</th><th>Pasangan</th><th>No. Perkara</th><th>Proses</th><th>Dokumen</th><th>Detail</th></tr></thead><tbody>
      ${list.map((k, i) => `<tr><td>${i + 1}</td><td><b>${esc(k.nama)}</b><br><span class="mu">${esc(k.nip || 'tanpa NIP')}</span></td><td>${esc(k.sekolah || '–')}</td><td>${esc(k.peran || '–')}</td><td>${esc(k.pasangan || '–')}</td><td>${esc(k.no_perkara || '–')}</td><td>${proses(k.proses)}</td><td class="act" style="text-align:left;min-width:260px">${dok(k)}</td><td><button class="btn sm" data-det="${esc(k.id)}">Lihat Lengkap</button></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Belum ada data mediasi perceraian.</div>';
  };
  $('#mq').oninput = draw; draw();
  $('#view').onclick = async e => {
    const dt = e.target.closest('[data-det]');
    if (dt) return mediasiDetail(dt.dataset.det);
    const b = e.target.closest('[data-doc]');
    if (!b) return;
    const w = window.open('', '_blank');
    try {
      const f = await api('mdFile', { id: b.dataset.doc }, true);
      const bin = atob(f.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
      if (w) w.location = url; else window.open(url, '_blank');
    } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
  };
}

/* ---------- Mediasi Perceraian: tampilan lengkap satu laporan (semua tahap, jawaban BAP, petugas, foto, dokumen) ---------- */
async function mediasiDetail(id) {
  let r;
  try { r = await api('mdDetail', { id }, true); } catch (e) { return toast(e.message, 'er'); }
  const k = r.kasus, rk = r.rekaman || {};
  const T = v => (v === '' || v == null) ? '<span class="mu">–</span>' : esc(v).replace(/\n/g, '<br>');
  const D = v => v ? esc(fmtDate(v)) : '<span class="mu">–</span>';
  const kv = pairs => `<div style="display:grid;grid-template-columns:170px 1fr;gap:5px 14px;font-size:13px">${pairs.map(p => `<div style="color:#64748b">${esc(p[0])}</div><div>${p[1]}</div>`).join('')}</div>`;
  const pen = id => (r.pen || []).find(x => x.id == id);
  const ttd = c => { const p = pen(c.sg); return p ? `${esc((p.an ? p.an + ' ' : '') + (p.jab || ''))}${p.nama ? '<br><b>' + esc(p.nama) + '</b>' : ''}${p.nip ? '<br><span class="mu">NIP ' + esc(p.nip) + (p.pangkat ? ' · ' + esc(p.pangkat) : '') + '</span>' : ''}` : '<span class="mu">–</span>'; };
  const orang = o => o && o.n ? `${esc(o.n)}${o.j ? ' · ' + esc(o.j) : ''}${o.p ? '<br><span class="mu">NIP ' + esc(o.p) + '</span>' : ''}` : '<span class="mu">–</span>';
  const meta = c => `<span class="mu" style="font-size:11px">Dicatat oleh ${esc(c.dibuat_oleh || '–')} · ${esc(c.diubah_pada || '')}</span>`;
  const foto = c => (c.foto || []).length ? `<div style="margin-top:8px"><button type="button" class="btn sm sec" data-foto="${c.foto.map(f => f.id).join(',')}">📷 Tampilkan ${c.foto.length} foto dokumentasi</button><div class="mdfoto" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div></div>` : '';
  const box = (t, inner) => `<div style="border:1px solid #dbe4f3;border-radius:12px;padding:12px 14px;margin:8px 0">${t ? `<div style="font-weight:700;margin-bottom:8px">${t}</div>` : ''}${inner}</div>`;
  const sec = (t, n) => `<h4 style="margin:18px 0 4px;color:#1e3a8a">${esc(t)} <span class="mu" style="font-weight:400">(${n})</span></h4>`;
  const none = '<div class="mu" style="padding:6px 0">Belum ada data.</div>';
  const sub = t => `<div style="margin:12px 0 2px;font-weight:700;color:#1e3a8a">${t}</div>`;
  const qaBox = arr => {
    let last = '', n = 0, out = '';
    (arr || []).forEach(q => {
      if (!q || !q.q) return;
      if (q.b && q.b !== last) { out += `<div style="margin:10px 0 2px;font-size:12px;font-weight:800;color:#64748b">${esc(q.b)}</div>`; last = q.b; }
      n++;
      const fu = q.k === 'fu', sl = q.k === 'silang', tag = fu ? ' <span class="badge wr">Lanjutan</span>' : sl ? ' <span class="badge">Silang</span>' : '';
      out += `<div style="border-left:3px solid ${fu ? '#f59e0b' : sl ? '#7c3aed' : '#1d4ed8'};padding-left:10px;margin:7px 0${fu ? ';margin-left:14px' : ''}"><b>${n}. ${esc(q.q)}</b>${tag}<div>${T(q.a)}</div></div>`;
    });
    return out || none;
  };
  const LMP = ['Surat permohonan izin perceraian atau pemberitahuan adanya gugatan', 'Fotokopi SK terakhir', 'Fotokopi buku nikah/akta perkawinan', 'Fotokopi KTP dan KK', 'Surat panggilan penggugat', 'Surat panggilan tergugat', 'BAP penggugat', 'BAP tergugat', 'Berita acara mediasi', 'Surat pernyataan hasil mediasi', 'Pertimbangan atasan langsung', 'Telaahan dan rekomendasi Dinas', 'Dokumen pendukung lainnya'];
  const x = (rk.lx || [])[0] || {};
  const byDate = (a, b) => String(a.ht || a.ts || '').localeCompare(String(b.ht || b.ts || ''));
  const pg = (rk.pg || []).slice().sort(byDate).map(c => box(`Pemanggilan ${esc(c.ke || '')} · ${esc(c.pihak || '')} <span class="badge">${esc(c.acara || '')}</span>`, kv([['Nomor surat', T(c.no)], ['Tanggal surat', D(c.ts)], ['Hari/tgl menghadap', D(c.ht)], ['Pukul', T(c.jm)], ['Tempat', T(c.tm)], ['Penandatangan', ttd(c)]]) + meta(c))).join('') || none;
  const bap = (rk.bap || []).slice().sort(byDate).map(c => box(`BAP ${esc(c.peran || '')} · ${esc(c.nm || '')}`, kv([['Nama diperiksa', T(c.nm)], ['NIP', T(c.nip)], ['Instansi / pekerjaan', T(c.ins)], ['Tanggal pemeriksaan', D(c.ht)], ['Tempat', T(c.tm)], ['Mediator / pemeriksa', orang(c.pw)], ['Saksi I', orang(c.s1)], ['Saksi II', orang(c.s2)], ['Penandatangan', ttd(c)]]) + sub('Pertanyaan &amp; Jawaban') + qaBox(c.qa) + foto(c) + '<div style="margin-top:6px">' + meta(c) + '</div>')).join('') || none;
  const md = (rk.md || []).slice().sort((a, b) => Number(a.n) - Number(b.n)).map(c => box(`Mediasi ${c.n == 2 ? 'II' : 'I'} · <span class="badge ${/^Berhasil/.test(c.hasil) ? 'ok' : /^(Belum|Mediasi ditunda|Ditunda)/.test(c.hasil) ? 'wr' : 'er'}">${esc(c.hasil || '–')}</span>`, kv([['Tanggal mediasi', D(c.ht)], ['Tempat', T(c.tm)], ['Kehadiran', `Penggugat: <b>${c.hadP ? 'hadir' : 'tidak hadir'}</b> · Tergugat: <b>${c.hadT ? 'hadir' : 'tidak hadir'}</b>`], ['Ket. ketidakhadiran', T(c.ket)], ['Mediator', orang(c.pw)], ['Saksi I', orang(c.s1)], ['Saksi II', orang(c.s2)], ['Catatan / kesimpulan', T(c.cat)], ['Penandatangan', ttd(c)]])
      + ((c.qa || []).some(q => q.a) ? sub('Pelaksanaan mediasi') + qaBox(c.qa) : '')
      + ((c.qaP || []).some(q => q.a) ? sub('BAP Mediasi · Penggugat') + qaBox(c.qaP) : '')
      + ((c.qaT || []).some(q => q.a) ? sub('BAP Mediasi · Tergugat') + qaBox(c.qaT) : '')
      + foto(c) + '<div style="margin-top:6px">' + meta(c) + '</div>')).join('') || none;
  const tel = (rk.tel || []).map(c => box('Telaahan &amp; Rekomendasi', kv([['Tanggal telaahan', D(c.ts)], ['Ringkasan perkara', T(c.rs)], ['Keterangan penggugat', T(c.kpg)], ['Keterangan tergugat', T(c.ktg)], ['Hasil verifikasi', T(c.ver)], ['Upaya perdamaian', T(c.upy)], ['Hasil akhir', T(c.hsl)], ['Rekomendasi', T(c.rek)], ['Catatan petugas', T(c.cat)], ['Penandatangan', ttd(c)]]) + meta(c))).join('') || none;
  const pl = (rk.pl || []).map(c => box('Pelimpahan', kv([['Nomor surat', T(c.no)], ['Tanggal surat', D(c.ts)], ['Kepada', T(c.kpd)], ['Ringkasan permasalahan', T(c.rs)], ['Hasil pemeriksaan', T(c.hp)], ['Hasil mediasi', T(c.hasil)], ['Rekomendasi Dinas', T(c.rek)], ['Lampiran', (c.lm || []).length ? (c.lm || []).map(i => '• ' + esc(LMP[i] || '')).join('<br>') : '<span class="mu">–</span>'], ['Penandatangan', ttd(c)]]) + meta(c))).join('') || none;
  const JN = ['Dok. Pendukung', 'Panggilan I', 'Panggilan II', 'BAP Penggugat', 'BAP Tergugat', 'BA Mediasi I', 'BA Mediasi II', 'Surat Pernyataan', 'Telaahan', 'Pelimpahan'];
  const dk = JN.map(j => (r.dokumen || []).find(d => d.jenis === j)).filter(Boolean).map(d => `<button type="button" class="btn sm sec" data-doc="${esc(d.id)}">${esc(d.jenis)}</button>`).join(' ') || '<span class="mu">Belum ada dokumen scan.</span>';
  const vf = x.vf ? `${x.vok ? 'Lengkap' : 'Belum lengkap'}${x.vtgl ? ' · ' + esc(fmtDate(x.vtgl)) : ''}${x.vcat ? '<br>' + esc(x.vcat) : ''}` : '<span class="mu">Belum diverifikasi</span>';
  const body = box('Data Laporan', kv([['Nomor laporan', T(k.no_laporan)], ['Tanggal laporan', D(k.tgl_laporan)], ['Nama ASN', `<b>${esc(k.nama)}</b>`], ['NIP', T(k.nip)], ['Pangkat / Gol.', T(k.pangkat)], ['Jabatan', T(k.jabatan)], ['Satuan pendidikan', T(k.sekolah)], ['Kedudukan ASN', T(k.peran)], ['Nama pasangan', T(k.pasangan)], ['Pekerjaan pasangan', T(x.kerjaP)], ['Instansi pasangan', T(k.instansi_pasangan)], ['Pihak yang mengajukan', T(x.pengaju)], ['Perkawinan', x.tglNikah ? `${esc(fmtDate(x.tglNikah))}${x.tmpNikah ? ' · ' + esc(x.tmpNikah) : ''}` : '<span class="mu">–</span>'], ['Jumlah anak', x.anak !== undefined && x.anak !== '' ? `${esc(x.anak)}${x.usiaAnak ? ' (' + esc(x.usiaAnak) + ')' : ''}` : '<span class="mu">–</span>'], ['Kondisi tempat tinggal', T(x.kondisiTT)], ['Permasalahan mulai', D(x.tglMasalah)], ['Gugatan diterima ASN', D(x.tgG)], ['No. perkara', T(k.no_perkara)], ['Pengadilan', T(k.pengadilan)], ['Alasan / uraian', T(k.alasan)], ['Kronologi', T(x.kronologi)], ['Pelapor', T(k.pelapor || x.pelapor)], ['Verifikasi berkas', vf], ['Proses saat ini', `<span class="badge ${k.proses === 'Selesai' ? 'ok' : 'wr'}">${esc(k.proses || '–')}</span>`], ['Dibuat / diubah', `<span class="mu">${esc(k.dibuat_oleh || '–')} · ${esc(k.diubah_pada || '')}</span>`]]))
    + sec('Pemanggilan', (rk.pg || []).length) + pg + sec('BAP Klarifikasi', (rk.bap || []).length) + bap + sec('Mediasi', (rk.md || []).length) + md
    + sec('Telaahan &amp; Rekomendasi', (rk.tel || []).length) + tel + sec('Pelimpahan', (rk.pl || []).length) + pl + sec('Dokumen scan (bertanda tangan)', (r.dokumen || []).length) + `<div style="margin:6px 0 4px">${dk}</div>`;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box" style="background:#fff;color:#0f172a;border-radius:14px;width:96vw;max-width:920px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden"><div class="mh" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #dbe4f3"><b>Mediasi Perceraian · ${esc(k.nama)}</b><button type="button" class="x" aria-label="Tutup" style="font-size:22px;background:none;border:0;cursor:pointer">×</button></div><div class="mb" style="padding:4px 16px 14px;overflow:auto">${body}</div><div class="mf" style="padding:10px 16px;border-top:1px solid #dbe4f3;text-align:right"><button type="button" class="btn sec" data-c>Tutup</button></div></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  $('.x', m).onclick = close; $('[data-c]', m).onclick = close;
  m.addEventListener('click', async e => {
    if (e.target === m) return close();
    const fb = e.target.closest('[data-foto]');
    if (fb) {
      fb.disabled = true; const wrap = fb.nextElementSibling; wrap.innerHTML = '<span class="mu">Memuat foto…</span>';
      try {
        const out = [];
        for (const fid of fb.dataset.foto.split(',')) { const f = await api('mdFotoFile', { id: fid }, true); out.push(`data:${f.mime};base64,${f.b64}`); }
        wrap.innerHTML = out.map(u => `<a href="${u}" target="_blank"><img src="${u}" style="width:110px;height:138px;object-fit:cover;border-radius:6px;border:1px solid #dbe4f3"></a>`).join('');
        fb.remove();
      } catch (er) { wrap.innerHTML = ''; fb.disabled = false; toast(er.message, 'er'); }
      return;
    }
    const b = e.target.closest('[data-doc]');
    if (!b) return;
    const w = window.open('', '_blank');
    try {
      const f = await api('mdFile', { id: b.dataset.doc }, true);
      const bin = atob(f.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
      if (w) w.location = url; else window.open(url, '_blank');
    } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
  });
}

(async function boot() {
  showLogin(); // tampilkan dulu agar terasa cepat
  const tk = sessionStorage.getItem('tk');
  if (tk) {
    S.token = tk;
    try {
      const data = await api('bootstrap');
      document.querySelector('.login-wrap')?.remove();
      init(data);
    } catch (e) {
      sessionStorage.removeItem('tk');
    }
  }
})();

/* ---------- Mediasi Perceraian: cetak dokumen ---------- */
const KOP = `<div style="display:flex;align-items:center;gap:12px;border-bottom:3px double #000;padding-bottom:6px;margin-bottom:14px">
  <img src="https://raw.githubusercontent.com/gtkkotim2026-alt/DIKO-Dinas-Pendidikan-Kotim-/main/kotim%20kecil%20Ikon.png" style="width:70px;height:auto;flex:none" alt="Logo">
  <div style="flex:1;text-align:center;line-height:1.25">
    <div style="font-weight:700;font-size:13px">PEMERINTAH KABUPATEN KOTAWARINGIN TIMUR</div>
    <div style="font-weight:800;font-size:16px;letter-spacing:.3px">DINAS PENDIDIKAN</div>
    <div style="font-size:11px">Alamat : Jalan Jenderal Sudirman Km. 7 &nbsp; Telepon (0531) 21426 &nbsp; SAMPIT</div>
    <div style="font-size:11px">e-mail : disdik@kotimkab.go.id &nbsp;&nbsp; Laman : disdik.kotimkab.go.id</div>
  </div>
</div>`;

const KADIS = { nama: 'Yolanda Lonita Fenisia, S.STP., M.Si', nip: '198104141999122001', pangkat: 'Pembina Tingkat I' };
const PEWAWANCARA = { nama: 'EDIE SUCIPTO, S.Pd.I.,M.Pd', nip: '19810903 200904 1 001', jabatan: 'Kepala Bidang Pembinaan Ketenagaan' };

function openPrint(title, body) {
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title>
    <style>
      @page { size: 215mm 330mm; margin: 10mm; }
      body{font:12pt/1.0 Arial,Helvetica,sans-serif;margin:0;color:#000}
      h2{text-align:center;margin:12px 0;font-size:13pt;text-transform:uppercase;letter-spacing:.2px}
      .right{text-align:right}
      .sign{margin-top:30px;display:flex;justify-content:space-between}
      .sign>div{text-align:center;width:45%}
      ol{margin:6px 0 8px;padding-left:20px}
      li{margin:2px 0}
      table.info td{padding:1px 4px;vertical-align:top}
      @media print{
        body{margin:0}
      }
    </style></head><body>
    ${KOP}${body}
    <script>window.onload=()=>setTimeout(()=>window.print(),400)</script>
    </body></html>`);
  w.document.close();
}

function cetakUndangan(r) {
  modal('Data Undangan Mediasi', `
    <div class="fg">
      <div><label>Hari</label><input id="u_hari" value="Senin" required></div>
      <div><label>Tanggal</label><input id="u_tgl" type="date" required></div>
      <div><label>Pukul</label><input id="u_pukul" value="09.00 WIB s.d. selesai" required></div>
      <div class="full"><label>Tempat</label><input id="u_tempat" value="Ruang Pembinaan Ketenagaan Dinas Pendidikan Kabupaten Kotawaringin Timur" required></div>
    </div>`, async m => {
    const hari = $('#u_hari', m).value;
    const tgl = $('#u_tgl', m).value;
    const pukul = $('#u_pukul', m).value;
    const tempat = $('#u_tempat', m).value;
    const tglSurat = new Date().toLocaleDateString('id-ID', {day:'numeric',month:'long',year:'numeric'});
    const body = `<div class="right">Sampit, ${tglSurat}</div>
      <table style="margin:8px 0 16px;font-size:12px">
        <tr><td style="width:70px">Nomor</td><td>: 800.1.6.1/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/DISDIK-5/2026</td></tr>
        <tr><td>Sifat</td><td>: Rahasia</td></tr>
        <tr><td>Lampiran</td><td>: -</td></tr>
        <tr><td>Hal</td><td>: <b>Panggilan Klarifikasi / Undangan Mediasi</b></td></tr>
      </table>
      <p><b>Yth. ${esc(r.nama || '')}</b><br>di –<br>&nbsp;&nbsp;&nbsp;Tempat</p>
      <p>Sehubungan dengan adanya proses penelaahan dan klarifikasi yang dilaksanakan oleh Dinas Pendidikan Kabupaten Kotawaringin Timur, dengan ini Saudara/i diminta untuk hadir guna memberikan keterangan sebagai pihak yang terkait.</p>
      <p>Berkenaan dengan hal tersebut, dengan ini kami mohon kehadiran Saudara/i pada:</p>
      <table class="info">
        <tr><td style="width:80px">Hari</td><td>: ${esc(hari)}</td></tr>
        <tr><td>Tanggal</td><td>: ${esc(fmtDate(tgl))}</td></tr>
        <tr><td>Waktu</td><td>: ${esc(pukul)}</td></tr>
        <tr><td>Tempat</td><td>: ${esc(tempat)}</td></tr>
      </table>
      <p>Demikian Surat Panggilan ini disampaikan, atas kehadirannya diucapkan terima kasih.</p>
      <div class="sign">
        <div></div>
        <div>Kepala Dinas,<br><br><br><br><b>${KADIS.nama}</b><br>${KADIS.pangkat}<br>NIP ${KADIS.nip}</div>
      </div>
      <p style="margin-top:24px;font-size:11px"><b>Tembusan</b> disampaikan kepada Yth.:<br>
      1. Bupati Kotawaringin Timur di Sampit (sebagai laporan)<br>
      2. Pj. Sekretaris Daerah Kabupaten Kotawaringin Timur di Sampit<br>
      3. Inspektur Daerah Kabupaten Kotawaringin Timur di Sampit<br>
      4. Kepala BKPSDM Kabupaten Kotawaringin Timur di Sampit</p>`;
    openPrint('Undangan / Panggilan Mediasi', body);
  }, { ok: 'Cetak' });
}

function cetakBA(r) {
  const form = `
    <div style="max-height:70vh;overflow:auto;padding-right:8px">
      <h4 style="margin:8px 0 4px">1. Pihak yang diwawancarai</h4>
      <div class="fg">
        <div><label>Kedudukan</label><select id="ba_kedudukan"><option>Penggugat</option><option>Tergugat</option></select></div>
        <div><label>Sebagai</label><select id="ba_sebagai"><option>Istri</option><option>Suami</option></select></div>
        <div class="full"><label>Nama pasangan</label><input id="ba_pasangan"></div>
      </div>
      <h4 style="margin:12px 0 4px">2. Waktu & Petugas</h4>
      <div class="fg">
        <div class="full"><label>Hari & Tanggal</label><input id="ba_hari" placeholder="Kamis, 29 Oktober 2026" required></div>
        <div><label>Pewawancara</label><input id="ba_pew" value="${PEWAWANCARA.nama}"></div>
        <div><label>NIP Pewawancara</label><input id="ba_pewnip" value="${PEWAWANCARA.nip}"></div>
      </div>
      <h4 style="margin:12px 0 4px">3. Pertanyaan Wawancara</h4>
      <p class="mu" style="font-size:12px">Tulis jawaban di bawah setiap pertanyaan. Kosongkan jika tidak dijawab.</p>
      <div id="ba_pertanyaan"></div>
      <h4 style="margin:12px 0 4px">4. Hasil Mediasi</h4>
      <div class="fg">
        <div><label>Hasil</label><select id="ba_hasil"><option>Gagal</option><option>Berhasil</option></select></div>
        <div class="full"><label>Catatan / Kesimpulan</label><textarea id="ba_catatan" rows="3"></textarea></div>
      </div>
    </div>`;
  modal('Pengisian BAP Mediasi', form, async m => {
    const ked = $('#ba_kedudukan', m).value;
    const hari = $('#ba_hari', m).value;
    const pew = $('#ba_pew', m).value;
    const pewnip = $('#ba_pewnip', m).value;
    const hasil = $('#ba_hasil', m).value;
    const catatan = $('#ba_catatan', m).value;
    const answers = [];
    $$('.ba-jawab', m).forEach(el => {
      if (el.value.trim()) answers.push({ q: el.dataset.q, a: el.value.trim() });
    });
    let isi = answers.map((x, i) => `<p><b>${i+1}. ${esc(x.q)}</b><br>${esc(x.a).replace(/\n/g,'<br>')}</p>`).join('');
    if (catatan) isi += `<p><b>Kesimpulan:</b><br>${esc(catatan)}</p>`;
    const body = `<h2>Berita Acara<br>Keterangan Perceraian</h2>
      <p>Pada hari ini, ${esc(hari)}, bertempat di ruang Bidang Pembinaan Ketenagaan Dinas Pendidikan Kabupaten Kotawaringin Timur, yang bertanda tangan di bawah ini:</p>
      <table class="info"><tr><td style="width:90px">Nama</td><td>: <b>${esc(pew)}</b></td></tr>
      <tr><td>NIP</td><td>: ${esc(pewnip)}</td></tr></table>
      <p>selaku Pewawancara, telah melakukan wawancara/mediasi terhadap:</p>
      <table class="info"><tr><td style="width:90px">Nama</td><td>: <b>${esc(r.nama || '')}</b></td></tr>
      <tr><td>NIP</td><td>: ${esc(r.nip || '')}</td></tr>
      <tr><td>Jabatan</td><td>: ${esc(r.jabatan || 'Guru')}</td></tr>
      <tr><td>Asal Sekolah</td><td>: ${esc(refName(r.npsn) || '')}</td></tr>
      <tr><td>Kedudukan</td><td>: ${esc(ked)}</td></tr></table>
      <p>sehubungan dengan permohonan izin perceraian, dengan hasil sebagai berikut:</p>
      ${isi}
      <p style="margin-top:16px"><b>Hasil Mediasi: ${esc(hasil)}</b></p>
      <p>Demikian Berita Acara ini dibuat dengan sebenarnya.</p>
      <div class="sign"><div>Yang Memberikan Keterangan<br><br><br><br><b>${esc(r.nama || '')}</b></div>
      <div>Pewawancara<br><br><br><br><b>${esc(pew)}</b></div></div>
      <p style="text-align:center;margin-top:16px;font-weight:700">DOKUMENTASI</p>`;
    openPrint('BA Mediasi', body);
  }, { ok: 'Simpan & Cetak BA' });

  // Render questions based on kedudukan
  setTimeout(() => {
    const qPenggugat = [
      ['A. Identitas dan Latar Belakang', [
        'Sejak kapan menikah dengan pasangan?',
        'Apakah pernikahan sah secara agama dan negara?',
        'Apakah telah dikaruniai anak? Jika ya, berapa dan berapa usianya?'
      ]],
      ['B. Alasan Mengajukan Gugatan', [
        'Apa alasan utama mengajukan gugatan cerai?',
        'Sejak kapan permasalahan mulai terjadi?',
        'Apakah pernah terjadi KDRT atau penelantaran?'
      ]],
      ['C. Upaya Perdamaian', [
        'Apakah sebelumnya pernah ada upaya mediasi?',
        'Apakah masih berkeinginan rukun kembali?'
      ]]
    ];
    const qTergugat = [
      ['A. Tanggapan terhadap Gugatan', [
        'Apakah mengetahui istri/suami mengajukan cerai? Apa tanggapan Anda?',
        'Menurut Anda, apa penyebab utama permasalahan?',
        'Sejak kapan permasalahan mulai terjadi?'
      ]],
      ['B. Pemenuhan Nafkah', [
        'Apakah sudah memenuhi kewajiban nafkah lahir dan batin?',
        'Bagaimana kondisi anak dan harta bersama?'
      ]],
      ['C. Sikap dan Harapan', [
        'Apakah menerima atau menolak keputusan pasangan untuk bercerai?',
        'Apa harapan Anda terhadap penyelesaian perkara ini?'
      ]]
    ];
    function renderQ() {
      const ked = $('#ba_kedudukan').value;
      const groups = ked === 'Tergugat' ? qTergugat : qPenggugat;
      let h = '';
      groups.forEach(g => {
        h += `<p style="margin:10px 0 4px;font-weight:700">${esc(g[0])}</p>`;
        g[1].forEach(q => {
          h += `<div style="margin-bottom:8px"><label style="font-size:12.5px">${esc(q)}</label><textarea class="ba-jawab" data-q="${esc(q)}" rows="2" style="width:100%;margin-top:2px"></textarea></div>`;
        });
      });
      $('#ba_pertanyaan').innerHTML = h;
    }
    $('#ba_kedudukan').onchange = renderQ;
    renderQ();
  }, 100);
}

function cetakPernyataan(r) {
  const tgl = new Date().toLocaleDateString('id-ID', {day:'numeric',month:'long',year:'numeric'});
  const body = `<h2>Surat Pernyataan<br>Tidak Dapat Dipertemukan / Dimediasi Kembali</h2>
    <p>Yang bertanda tangan di bawah ini:</p>
    <table class="info">
      <tr><td style="width:100px">Nama</td><td>: <b>${esc(r.nama || '')}</b></td></tr>
      <tr><td>NIP</td><td>: ${esc(r.nip || '')}</td></tr>
      <tr><td>Jabatan</td><td>: ${esc(r.jabatan || '')}</td></tr>
      <tr><td>Asal Sekolah</td><td>: ${esc(refName(r.npsn) || '')}</td></tr>
    </table>
    <p>Dengan ini menyatakan dengan sebenarnya bahwa:</p>
    <ol>
      <li>Saya telah mengikuti proses mediasi dalam perkara perceraian yang saya ajukan/hadapi;</li>
      <li>Bahwa setelah dilakukan upaya mediasi tersebut, saya dan pihak pasangan tetap tidak dapat dipertemukan/didamaikan kembali untuk hidup rukun sebagai suami istri;</li>
      <li>Bahwa keputusan ini saya ambil secara sadar, tanpa paksaan dari pihak manapun;</li>
      <li>Surat pernyataan ini saya buat dengan sebenar-benarnya untuk dipergunakan sebagai bahan pertimbangan/kelengkapan berkas.</li>
    </ol>
    <p>Demikian surat pernyataan ini saya buat dengan penuh tanggung jawab.</p>
    <div class="sign">
      <div></div>
      <div>Sampit, ${tgl}<br>Yang membuat pernyataan,<br><br><br><br><b>${esc(r.nama || '')}</b><br>NIP. ${esc(r.nip || '')}</div>
    </div>`;
  openPrint('Surat Pernyataan Gagal Mediasi', body);
}

function cetakPelimpahan(r) {
  const tgl = new Date().toLocaleDateString('id-ID', {day:'numeric',month:'long',year:'numeric'});
  const body = `<div class="right">Sampit, ${tgl}</div>
    <table style="margin:6px 0 14px;font-size:12px">
      <tr><td style="width:70px">Nomor</td><td>: 800.1.6.1/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/DISDIK-5/2026</td></tr>
      <tr><td>Sifat</td><td>: Penting</td></tr>
      <tr><td>Lampiran</td><td>: 1 (satu) berkas</td></tr>
      <tr><td>Hal</td><td>: <b>Pelimpahan Penerbitan Rekomendasi</b></td></tr>
    </table>
    <p>Yth. Kepala Badan Kepegawaian dan Pengembangan<br>Sumber Daya Manusia<br>Kabupaten Kotawaringin Timur<br>di -<br>&nbsp;&nbsp;&nbsp;Sampit</p>
    <p>Menindaklanjuti permohonan izin cerai atas nama <b>${esc(r.nama || '')}</b>, NIP ${esc(r.nip || '')}, ${esc(r.jabatan || 'Guru')} di ${esc(refName(r.npsn) || '')}, bersama ini dilaporkan bahwa yang bersangkutan beserta pasangan telah dipanggil dan dilakukan pemeriksaan serta mediasi (sebagaimana Berita Acara terlampir).</p>
    <p>Sehubungan kedua belah pihak (suami dan istri) telah hadir dalam pemanggilan dan dilakukan upaya mediasi, namun mediasi tidak berhasil mendamaikan kedua belah pihak. Maka selanjutnya, untuk penyelesaian dan penerbitan rekomendasi perceraian diserahkan ke BKPSDM Kabupaten Kotawaringin Timur.</p>
    <p>Demikian disampaikan untuk diketahui dan diproses sebagaimana mestinya, terima kasih.</p>
    <div class="sign">
      <div></div>
      <div>Kepala Dinas,<br><br><br><br><b>${KADIS.nama}</b><br>${KADIS.pangkat}<br>NIP ${KADIS.nip}</div>
    </div>
    <p style="margin-top:28px;font-size:11px"><b>Tembusan</b> disampaikan kepada Yth.:<br>
    1. Bupati Kotawaringin Timur di Sampit (sebagai laporan)<br>
    2. Pj. Sekretaris Daerah Kabupaten Kotawaringin Timur di Sampit<br>
    3. Inspektur Daerah Kabupaten Kotawaringin Timur di Sampit</p>`;
  openPrint('Pelimpahan ke BKPSDM', body);
}
/* =====================================================================
   DIKO — Pembinaan Disiplin (HANYA BACA) ala Mediasi Perceraian.
   Tempel di PALING BAWAH app.js. Deklarasi ulang pagePembinaan()
   menggantikan versi lama. Tidak perlu ubah Code.gs.
   ===================================================================== */
async function pagePembinaan() {
  $('#ttl').textContent = 'Pembinaan Disiplin';
  $('#view').innerHTML = '<div class="card mu">Memuat data…</div>';
  const r = await api('pdList', {}, true), rows = r.rows || [], canDel = !!r.bisa_hapus && !RO();
  const JN = ['Pemanggilan I','Pemanggilan II','BAP','Pernyataan','Pelimpahan'].concat(Array.from({length:9},(_,i)=>'Dokumentasi '+(i+1)));
  const LBL = { 'Pernyataan': 'Surat Pernyataan' };
  const dok = k => JN.map(j => (k.dokumen || []).find(d => d.jenis === j)).filter(Boolean)
    .map(d => `<button type="button" class="btn sm sec" data-doc="${esc(d.id)}">${esc(/Dokumentasi/.test(d.jenis) ? '📷 Foto ' + d.jenis.replace('Dokumentasi ','') : (LBL[d.jenis] || d.jenis))}</button>`).join(' ')
    || '<span class="mu">Belum ada dokumen</span>';
  const pr = s => `<span class="badge ${s === 'Pelimpahan' ? 'ok' : 'wr'}">${esc(s || '–')}</span>`;
  $('#view').innerHTML = `<div class="card"><div class="tools"><input id="pq" type="search" placeholder="Cari nama / NIP / sekolah / pelanggaran…"><div class="sp"></div><span class="mu">${rows.length} orang · hanya baca (diproses di Modul Pembinaan)</span></div><div id="ptbl"></div></div>`;
  const draw = () => {
    const q = ($('#pq').value || '').toLowerCase();
    const list = rows.filter(k => !q || (k.nama + ' ' + k.nip + ' ' + k.sekolah + ' ' + k.pelanggaran + ' ' + (k.no_laporan || '')).toLowerCase().includes(q));
    $('#ptbl').innerHTML = list.length ? `<div class="tw"><table><thead><tr><th>No</th><th>Nama</th><th>Satuan Pendidikan</th><th>Pelanggaran</th><th>Proses</th><th>Dokumen</th><th>Detail</th>${canDel ? '<th></th>' : ''}</tr></thead><tbody>${list.map((k,i) => `<tr><td>${i+1}</td><td><b>${esc(k.nama)}</b><br><span class="mu">${esc(k.nip || 'tanpa NIP')}</span></td><td>${esc(k.sekolah || '–')}</td><td>${esc(k.pelanggaran || '–')}<br><span class="mu">${esc(k.no_laporan || '')}</span></td><td>${pr(k.proses)}</td><td class="act" style="text-align:left;min-width:260px">${dok(k)}</td><td><button class="btn sm" data-det="${esc(k.id)}">Lihat Lengkap</button></td>${canDel ? `<td><button class="btn sm dan" data-del="${esc(k.id)}">Hapus</button></td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Belum ada data pembinaan disiplin.</div>';
  };
  $('#pq').oninput = draw; draw();
  $('#view').onclick = async e => {
    const dt = e.target.closest('[data-det]'); if (dt) return pembinaanDetail(dt.dataset.det);
    const del = e.target.closest('[data-del]');
    if (del && canDel && confirm('Hapus data pembinaan beserta seluruh dokumennya? Tindakan tidak dapat dibatalkan.')) {
      try { await api('pdDelete', { id: del.dataset.del }, true); toast('Data dihapus', 'ok'); pagePembinaan(); } catch (er) { toast(er.message, 'er'); }
      return;
    }
    const b = e.target.closest('[data-doc]'); if (!b) return;
    const w = window.open('', '_blank');
    try {
      const f = await api('pdFile', { id: b.dataset.doc }, true), bin = atob(f.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
      if (w) w.location = url; else window.open(url, '_blank');
    } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
  };
}

/* ---------- Pembinaan Disiplin: tampilan lengkap satu laporan (ala mediasiDetail) ---------- */
async function pembinaanDetail(id) {
  const r = await api('pdList', {}, true), k = (r.rows || []).find(x => x.id === id);
  if (!k) return toast('Laporan tidak ditemukan', 'er');
  const T = v => (v === '' || v == null) ? '<span class="mu">–</span>' : esc(v).replace(/\n/g, '<br>');
  const D = v => v ? esc(fmtDate(String(v).slice(0,10))) : '<span class="mu">–</span>';
  const kv = p => `<div style="display:grid;grid-template-columns:170px 1fr;gap:5px 14px;font-size:13px">${p.map(x => `<div style="color:#64748b">${esc(x[0])}</div><div>${x[1]}</div>`).join('')}</div>`;
  const box = (t,i) => `<div style="border:1px solid #dbe4f3;border-radius:12px;padding:12px 14px;margin:8px 0">${t ? `<div style="font-weight:700;margin-bottom:8px">${t}</div>` : ''}${i}</div>`;
  const sec = (t,n) => `<h4 style="margin:18px 0 4px;color:#1e3a8a">${esc(t)} <span class="mu" style="font-weight:400">(${n})</span></h4>`;
  const L = ['Laporan','Pemanggilan I','Pemanggilan II','Pelimpahan'], ix = Math.max(0, L.indexOf(k.proses || 'Laporan'));
  const alur = L.map((s,i) => `<span class="badge ${i < ix ? 'ok' : i === ix ? (s === 'Pelimpahan' ? 'ok' : 'wr') : ''}" style="${i > ix ? 'opacity:.45' : ''}">${esc(s)}</span>`).join('<span class="mu"> → </span>');
  const dk = (k.dokumen || []).map(d => `<button type="button" class="btn sm sec" data-doc="${esc(d.id)}">${esc(d.jenis)}</button>`).join(' ') || '<span class="mu">Belum ada dokumen scan.</span>';
  const body = box('Data Laporan', kv([
    ['Nomor laporan', T(k.no_laporan)], ['Tanggal laporan', D(k.tgl_laporan)],
    ['Nama', `<b>${esc(k.nama)}</b>`], ['NIP', T(k.nip)], ['Pangkat / Gol.', T(k.pangkat)],
    ['Jabatan', T(k.jabatan)], ['Status kepegawaian', T(k.status_peg)], ['Satuan pendidikan', T(k.sekolah)],
    ['Jenis pelanggaran', T(k.pelanggaran)],
    ['Proses saat ini', `<span class="badge ${k.proses === 'Pelimpahan' ? 'ok' : 'wr'}">${esc(k.proses || '–')}</span>`],
    ['Dibuat / diubah', `<span class="mu">${esc(k.dibuat_oleh || '–')} · ${esc(k.diubah_pada || '')}</span>`]
  ])) + sec('Alur Proses', 1) + box('', alur)
    + sec('Dokumen scan (bertanda tangan / foto)', (k.dokumen || []).length) + `<div style="margin:6px 0 4px">${dk}</div>`;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box" style="background:#fff;color:#0f172a;border-radius:14px;width:96vw;max-width:920px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden"><div class="mh" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #dbe4f3"><b>Pembinaan Disiplin · ${esc(k.nama)}</b><button type="button" class="x" aria-label="Tutup" style="font-size:22px;background:none;border:0;cursor:pointer">×</button></div><div class="mb" style="padding:4px 16px 14px;overflow:auto">${body}</div><div class="mf" style="padding:10px 16px;border-top:1px solid #dbe4f3;text-align:right"><button type="button" class="btn sec" data-c>Tutup</button></div></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  $('.x', m).onclick = close; $('[data-c]', m).onclick = close;
  m.addEventListener('click', async e => {
    if (e.target === m) return close();
    const b = e.target.closest('[data-doc]'); if (!b) return;
    const w = window.open('', '_blank');
    try {
      const f = await api('pdFile', { id: b.dataset.doc }, true), bin = atob(f.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: f.mime }));
      if (w) w.location = url; else window.open(url, '_blank');
    } catch (er) { if (w) w.close(); toast(er.message, 'er'); }
  });
}
