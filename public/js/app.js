/**
 * app.js — Vue 3 Application
 * ระบบประเมินผลการปฏิบัติงานเบื้องต้น (Basic Performance Evaluation System)
 */
const { createApp, ref, reactive, computed } = Vue;
const TOKEN_KEY = 'bpes_token';

createApp({
  setup() {

    // ═══════════════════════════════════
    //  State หลัก
    // ═══════════════════════════════════
    const token   = ref(localStorage.getItem(TOKEN_KEY) || '');
    const user    = ref(null);
    const loading = ref(false);
    const page    = ref('');

    const loginForm  = reactive({ username: '', password: '' });
    const loginError = ref('');

    const currentYear = new Date().getFullYear();
    const evalYears   = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2];
    const evalYear     = ref(currentYear);
    const reportYear   = ref(currentYear);

    // Admin data
    const criteria = ref([]);
    const users    = ref([]);
    const report   = ref([]);

    // Evaluatee data
    const selfRows     = ref([]);
    const selfInputs   = reactive({});
    const selfEvidence = reactive({});
    const selfMsg      = ref('');

    // Evaluator data
    const evaluatees = ref([]);
    const detail      = reactive({ evaluatee: null, criteria: [], summary: null });
    const scoreInputs = reactive({});
    const overallFeedback = ref('');
    const detailMsg = ref('');

    // Modal state
    const critModal = reactive({ show: false, isEdit: false, editId: null, error: '' });
    const critForm  = reactive({ name: '', description: '' });

    const userModal = reactive({ show: false, isEdit: false, editId: null, error: '' });
    const userForm  = reactive({ username: '', password: '', full_name: '', role: 'evaluatee', department: '', position: '' });

    // ═══════════════════════════════════
    //  Computed
    // ═══════════════════════════════════
    const roleLabel   = computed(() => roleText(user.value?.role));
    const allCriteriaScored = computed(() =>
      detail.criteria.length > 0 && detail.criteria.every(r => r.evaluator_score !== null && r.evaluator_score !== undefined)
    );

    function roleText(role) {
      return {
        admin:     'ฝ่ายบุคลากร (Admin)',
        evaluatee: 'ผู้รับการประเมิน',
        evaluator: 'กรรมการผู้ประเมิน',
      }[role] || role;
    }

    // ═══════════════════════════════════
    //  API Helper — แนบ JWT Token ทุก request
    // ═══════════════════════════════════
    async function api(method, url, body = null) {
      const opts = { method, headers: { 'Content-Type': 'application/json' } };
      if (token.value) opts.headers.Authorization = `Bearer ${token.value}`;
      if (body) opts.body = JSON.stringify(body);

      const res  = await fetch(url, opts);
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status === 'error') throw new Error(json.message || 'เกิดข้อผิดพลาด');
      return json.data;
    }

    // ═══════════════════════════════════
    //  Auth
    // ═══════════════════════════════════
    async function checkLogin() {
      if (!token.value) return;
      try {
        user.value = await api('GET', '/api/auth/me');
        setDefaultPage();
        await loadInitialData();
      } catch (_) {
        token.value = '';
        localStorage.removeItem(TOKEN_KEY);
      }
    }

    async function login() {
      loginError.value = '';
      loading.value    = true;
      try {
        const data = await api('POST', '/api/auth/login', loginForm);
        token.value = data.token;
        localStorage.setItem(TOKEN_KEY, data.token);
        user.value = data.user;
        setDefaultPage();
        await loadInitialData();
      } catch (e) {
        loginError.value = e.message;
      } finally {
        loading.value = false;
      }
    }

    function logout() {
      token.value = '';
      user.value  = null;
      localStorage.removeItem(TOKEN_KEY);
      loginForm.username = '';
      loginForm.password = '';
    }

    function setDefaultPage() {
      if (user.value.role === 'admin')     page.value = 'criteria';
      if (user.value.role === 'evaluatee') page.value = 'self';
      if (user.value.role === 'evaluator') page.value = 'evaluatees';
    }

    async function loadInitialData() {
      if (user.value.role === 'admin')     await Promise.all([loadCriteria(), loadUsers()]);
      if (user.value.role === 'evaluatee') await loadSelfEval();
      if (user.value.role === 'evaluator') await loadEvaluatees();
    }

    // ═══════════════════════════════════
    //  Navigation
    // ═══════════════════════════════════
    async function gotoPage(p) {
      page.value = p;
      if (p === 'criteria')   await loadCriteria();
      if (p === 'users')      await loadUsers();
      if (p === 'report')     await loadReport();
      if (p === 'self')       await loadSelfEval();
      if (p === 'evaluatees') await loadEvaluatees();
    }

    // ═══════════════════════════════════
    //  Criteria CRUD (admin)
    // ═══════════════════════════════════
    async function loadCriteria() {
      try { criteria.value = await api('GET', '/api/criteria'); }
      catch (e) { console.error(e); }
    }

    function openAddCrit() {
      critForm.name = ''; critForm.description = '';
      critModal.isEdit = false; critModal.editId = null; critModal.error = ''; critModal.show = true;
    }

    function openEditCrit(c) {
      critForm.name = c.name; critForm.description = c.description || '';
      critModal.isEdit = true; critModal.editId = c.id; critModal.error = ''; critModal.show = true;
    }

    async function saveCriteria() {
      critModal.error = '';
      try {
        if (critModal.isEdit) await api('PUT', `/api/criteria/${critModal.editId}`, { ...critForm });
        else await api('POST', '/api/criteria', { ...critForm });
        critModal.show = false;
        await loadCriteria();
      } catch (e) { critModal.error = e.message; }
    }

    async function deleteCriteria(c) {
      if (!confirm(`ลบหัวข้อ "${c.name}"? คะแนนที่เกี่ยวข้องจะถูกลบด้วย`)) return;
      try { await api('DELETE', `/api/criteria/${c.id}`); await loadCriteria(); }
      catch (e) { alert(e.message); }
    }

    // ═══════════════════════════════════
    //  Users CRUD (admin — evaluatee/evaluator)
    // ═══════════════════════════════════
    async function loadUsers() {
      try { users.value = await api('GET', '/api/users'); }
      catch (e) { console.error(e); }
    }

    function openAddUser() {
      Object.assign(userForm, { username: '', password: '', full_name: '', role: 'evaluatee', department: '', position: '' });
      userModal.isEdit = false; userModal.editId = null; userModal.error = ''; userModal.show = true;
    }

    function openEditUser(u) {
      Object.assign(userForm, { username: u.username, password: '', full_name: u.full_name, role: u.role, department: u.department || '', position: u.position || '' });
      userModal.isEdit = true; userModal.editId = u.id; userModal.error = ''; userModal.show = true;
    }

    async function saveUser() {
      userModal.error = '';
      try {
        if (userModal.isEdit) await api('PUT', `/api/users/${userModal.editId}`, { ...userForm });
        else await api('POST', '/api/users', { ...userForm });
        userModal.show = false;
        await loadUsers();
      } catch (e) { userModal.error = e.message; }
    }

    async function deleteUser(u) {
      if (!confirm(`ลบผู้ใช้งาน "${u.full_name}"? ข้อมูลการประเมินที่เกี่ยวข้องจะถูกลบด้วย`)) return;
      try { await api('DELETE', `/api/users/${u.id}`); await loadUsers(); }
      catch (e) { alert(e.message); }
    }

    // ═══════════════════════════════════
    //  Report (admin, evaluator)
    // ═══════════════════════════════════
    async function loadReport() {
      try { report.value = await api('GET', `/api/report?year=${reportYear.value}`); }
      catch (e) { console.error(e); }
    }

    // ═══════════════════════════════════
    //  Evaluatee — ประเมินตนเอง
    // ═══════════════════════════════════
    async function loadSelfEval() {
      const rows = await api('GET', `/api/evaluations/me?year=${evalYear.value}`);
      selfRows.value = rows;
      rows.forEach(r => {
        selfInputs[r.criterion_id]   = r.self_score || '';
        selfEvidence[r.criterion_id] = r.evidence_url || '';
      });
    }

    async function saveSelf(row) {
      selfMsg.value = '';
      try {
        await api('PUT', '/api/evaluations/me', {
          criterion_id: row.criterion_id,
          self_score:   parseInt(selfInputs[row.criterion_id]),
          evidence_url: selfEvidence[row.criterion_id] || '',
          eval_year:    evalYear.value,
        });
        selfMsg.value = `บันทึก "${row.criterion_name}" สำเร็จ`;
        setTimeout(() => { selfMsg.value = ''; }, 2500);
        await loadSelfEval();
      } catch (e) { alert(e.message); }
    }

    // ═══════════════════════════════════
    //  Evaluator — รายชื่อ + ให้คะแนน
    // ═══════════════════════════════════
    async function loadEvaluatees() {
      try { evaluatees.value = await api('GET', `/api/evaluations/evaluatees?year=${evalYear.value}`); }
      catch (e) { console.error(e); }
    }

    async function openEvaluateeDetail(e) {
      const data = await api('GET', `/api/evaluations/${e.id}?year=${evalYear.value}`);
      detail.evaluatee = data.evaluatee;
      detail.criteria  = data.criteria;
      detail.summary   = data.summary;
      data.criteria.forEach(r => { scoreInputs[r.criterion_id] = r.evaluator_score || ''; });
      overallFeedback.value = data.summary ? data.summary.overall_feedback : '';
      page.value = 'evaluate-detail';
    }

    async function saveEvaluatorScore(row) {
      detailMsg.value = '';
      try {
        await api('PUT', `/api/evaluations/${detail.evaluatee.id}`, {
          criterion_id:    row.criterion_id,
          evaluator_score: parseInt(scoreInputs[row.criterion_id]),
          eval_year:       evalYear.value,
        });
        detailMsg.value = `บันทึก "${row.criterion_name}" สำเร็จ`;
        setTimeout(() => { detailMsg.value = ''; }, 2500);
        const data = await api('GET', `/api/evaluations/${detail.evaluatee.id}?year=${evalYear.value}`);
        detail.criteria = data.criteria;
        detail.summary  = data.summary;
      } catch (e) { alert(e.message); }
    }

    async function submitEvaluation() {
      if (!allCriteriaScored.value) {
        alert('กรุณาให้คะแนนกรรมการครบทุกหัวข้อก่อนยืนยันส่งผล');
        return;
      }
      try {
        await api('POST', `/api/evaluations/${detail.evaluatee.id}/submit`, {
          overall_feedback: overallFeedback.value,
          eval_year:        evalYear.value,
        });
        alert('ยืนยันและส่งผลการประเมินสำเร็จ');
        await loadEvaluatees();
        page.value = 'evaluatees';
      } catch (e) { alert(e.message); }
    }

    // ═══════════════════════════════════
    //  UI Helpers
    // ═══════════════════════════════════
    function resultBadge(result) {
      return {
        'ดีเยี่ยม':       'bg-success',
        'ดี':             'bg-primary',
        'ผ่าน':           'bg-warning text-dark',
        'ไม่ผ่าน':        'bg-danger',
        'ยังไม่ประเมิน':  'bg-secondary',
      }[result] ?? 'bg-secondary';
    }

    // ═══════════════════════════════════
    //  Init
    // ═══════════════════════════════════
    checkLogin();

    return {
      user, loading, page,
      loginForm, loginError,
      evalYears, evalYear, reportYear, roleLabel, roleText,
      criteria, users, report,
      selfRows, selfInputs, selfEvidence, selfMsg,
      evaluatees, detail, scoreInputs, overallFeedback, detailMsg,
      critModal, critForm,
      userModal, userForm,
      allCriteriaScored,
      // methods
      login, logout, gotoPage,
      openAddCrit, openEditCrit, saveCriteria, deleteCriteria,
      openAddUser, openEditUser, saveUser, deleteUser,
      loadReport,
      loadSelfEval, saveSelf,
      loadEvaluatees, openEvaluateeDetail, saveEvaluatorScore, submitEvaluation,
      resultBadge,
    };
  }
}).mount('#app');
