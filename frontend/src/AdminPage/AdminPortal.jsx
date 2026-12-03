import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { api } from '../utils/api';
import './adminportal.scss';

const ADMIN_EMAIL = 'admin.newilalim@ilalim.edu.ph';
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

const GAMES = [
    { id: 'memory-match', name: 'Tugmahan sa Memorya' },
    { id: 'spelling', name: 'Larong Baybay' },
    { id: 'letter-sounds', name: 'Tunog ng Letra' },
    { id: 'number-counting', name: 'Bilang at Suriin' },
    { id: 'rhyme-time', name: 'Tugmang Salita' },
    { id: 'flash-cards', name: 'Mga Flash Card' },
    { id: 'trace-it', name: 'I-trace' },
];

const GAME_LEVEL_TEMPLATES = {
    'memory-match': {
        intro: 'Para sa memory game, kailangan ang card pair count, tema, at matching style.',
        defaultTitle: 'Memory Level 1',
        hint: 'I-build ang level base sa pares ng larawan at sagutan na bagay sa memory match.',
        fields: [
            { name: 'pairCount', label: 'Bilang ng pares', type: 'number', min: 2, max: 12, defaultValue: 4, helper: 'Ilang pares ng cards ang lalabas.' },
            { name: 'theme', label: 'Tema ng cards', type: 'text', placeholder: 'Hal. hayop, prutas, o numero', defaultValue: 'Mga hayop', helper: 'Tema ng ipaparehang larawan o salita.' },
            { name: 'matchingMode', label: 'Matching mode', type: 'select', options: ['Larawan vs larawan', 'Larawan vs salita', 'Salita vs salita'], defaultValue: 'Larawan vs larawan', helper: 'Anong klaseng pares ang pag-uugnayin.' },
            { name: 'difficulty', label: 'Hirap ng level', type: 'select', options: ['Madali', 'Katamtaman', 'Mahirap'], defaultValue: 'Madali', helper: 'Gaano kahirap ang pagkakatapat ng cards.' },
        ],
    },
    spelling: {
        intro: 'Para sa spelling game, kailangang may word list, clue style, at spelling help.',
        defaultTitle: 'Baybay Level 1',
        hint: 'Dapat nakasulat ang mga salitang ipapa-baybay at kung paano ito tutulong sa bata.',
        fields: [
            { name: 'wordCount', label: 'Bilang ng salita', type: 'number', min: 1, max: 10, defaultValue: 4, helper: 'Ilang salita ang nasa level.' },
            { name: 'hintStyle', label: 'Uri ng clue', type: 'select', options: ['Larawan lang', 'Larawan + tunog', 'Larawan + clue'], defaultValue: 'Larawan + clue', helper: 'Paano ipapakita ang prompt sa estudyante.' },
            { name: 'wordLength', label: 'Target na haba ng salita', type: 'select', options: ['2-3 letra', '4-5 letra', '6+ letra'], defaultValue: '4-5 letra', helper: 'Gaano kahaba ang salitang ipapa-spell.' },
            { name: 'timeLimit', label: 'Oras bawat tanong (segundo)', type: 'number', min: 5, max: 60, defaultValue: 20, helper: 'Optional timer para sa bawat item.' },
        ],
    },
    'letter-sounds': {
        intro: 'Para sa tunog ng letra, pumili ng letter set, sound prompt, at answer style.',
        defaultTitle: 'Letter Sounds Level 1',
        hint: 'Maganda ito para sa unang tunog, pagpili ng letra, at pagkilala ng sound patterns.',
        fields: [
            { name: 'letterSet', label: 'Set ng letra', type: 'select', options: ['A-M', 'N-Z', 'All Letters'], defaultValue: 'A-M', helper: 'Anong range ng letra ang gagamitin.' },
            { name: 'clueStyle', label: 'Uri ng sound clue', type: 'select', options: ['Tunog lang', 'Tunog + larawan', 'Tunog + salita'], defaultValue: 'Tunog + larawan', helper: 'Ano ang kasama sa clue.' },
            { name: 'choiceStyle', label: 'Answer choices', type: 'select', options: ['3 choices', '4 choices', '5 choices'], defaultValue: '4 choices', helper: 'Ilang pagpipilian ang ipapakita.' },
            { name: 'roundCount', label: 'Bilang ng rounds', type: 'number', min: 1, max: 20, defaultValue: 8, helper: 'Ilang tanong ang lalabas sa level.' },
        ],
    },
    'number-counting': {
        intro: 'Para sa counting game, kailangan ang max count, object theme, at choice setup.',
        defaultTitle: 'Counting Level 1',
        hint: 'Dito ina-adjust ang dami ng objects, klase ng bagay, at choices ng bata.',
        fields: [
            { name: 'maxCount', label: 'Pinakamataas na bilang', type: 'number', min: 1, max: 20, defaultValue: 10, helper: 'Hanggang ilang bagay ang bibilangin.' },
            { name: 'itemTheme', label: 'Tema ng objects', type: 'text', placeholder: 'Hal. prutas o hayop', defaultValue: 'Mga prutas', helper: 'Anong uri ng bagay ang lalabas.' },
            { name: 'choiceCount', label: 'Bilang ng pagpipilian', type: 'number', min: 2, max: 6, defaultValue: 4, helper: 'Ilang choices ang ipapakita.' },
            { name: 'displayMode', label: 'Display mode', type: 'select', options: ['Grid', 'Random scatter', 'Row stack'], defaultValue: 'Grid', helper: 'Paano aayusin ang mga bagay sa screen.' },
        ],
    },
    'rhyme-time': {
        intro: 'Para sa rhyme game, piliin ang rhyme family, word bank, at clue style.',
        defaultTitle: 'Rhyme Level 1',
        hint: 'Nagpapalabas ito ng salitang magkakatunog at tamang pagpipilian ng rhyme pair.',
        fields: [
            { name: 'rhymeFamily', label: 'Family ng tugma', type: 'text', placeholder: 'Hal. -at, -an, -ig', defaultValue: '-at', helper: 'Parehong hulapi o ending ng salita.' },
            { name: 'wordBankSize', label: 'Laki ng word bank', type: 'number', min: 4, max: 20, defaultValue: 8, helper: 'Ilang salita ang pagpipilian.' },
            { name: 'clueStyle', label: 'Uri ng clue', type: 'select', options: ['Pakinggan lang', 'Pakinggan + larawan', 'Pakinggan + salita'], defaultValue: 'Pakinggan + larawan', helper: 'Paano ipapakita ang clue.' },
            { name: 'roundCount', label: 'Bilang ng rounds', type: 'number', min: 1, max: 20, defaultValue: 8, helper: 'Ilang tanong ang lalabas.' },
        ],
    },
    'flash-cards': {
        intro: 'Para sa flash cards, piliin ang card set, reveal mode, at voice behavior.',
        defaultTitle: 'Flash Card Level 1',
        hint: 'Ito ang tamang lugar para tukuyin kung picture o salita ang unang lalabas.' ,
        fields: [
            { name: 'cardSet', label: 'Set ng cards', type: 'text', placeholder: 'Hal. mga hayop', defaultValue: 'Mga hayop', helper: 'Anong set ng cards ang gagamitin.' },
            { name: 'revealMode', label: 'Reveal mode', type: 'select', options: ['Picture muna', 'Salita muna', 'Halo-halo'], defaultValue: 'Picture muna', helper: 'Ano ang unang ipapakita sa card.' },
            { name: 'cardCount', label: 'Bilang ng cards', type: 'number', min: 4, max: 30, defaultValue: 10, helper: 'Ilang cards ang nasa level.' },
            { name: 'speakOnFlip', label: 'Voice on flip', type: 'select', options: ['Oo', 'Hindi'], defaultValue: 'Oo', helper: 'Magsasalita ba ang narrator kapag balik ang card.' },
        ],
    },
    'trace-it': {
        intro: 'Para sa trace game, pumili ng trace type, guide style, at brush setup.',
        defaultTitle: 'Trace Level 1',
        hint: 'Dito hinahanda ang letters o numbers na ite-trace at kung paano ito gagabayan.',
        fields: [
            { name: 'traceType', label: 'Uri ng ite-trace', type: 'select', options: ['Letra', 'Numero', 'Pareho'], defaultValue: 'Letra', helper: 'Anong klase ng item ang ipapa-trace.' },
            { name: 'guideStyle', label: 'Style ng guide', type: 'select', options: ['Dotted', 'Solid', 'Glow'], defaultValue: 'Dotted', helper: 'Anong itsura ng guide line.' },
            { name: 'brushColor', label: 'Default brush color', type: 'text', placeholder: '#2563EB', defaultValue: '#2563EB', helper: 'Optional na kulay ng brush.' },
            { name: 'strokeWidth', label: 'Laki ng stroke', type: 'number', min: 4, max: 24, defaultValue: 12, helper: 'Gaano kakapal ang trace line.' },
        ],
    },
};

function getLevelTemplate(gameId) {
    return GAME_LEVEL_TEMPLATES[gameId] || GAME_LEVEL_TEMPLATES['memory-match'];
}

function getDefaultLevelForm(gameId = GAMES[0].id) {
    const template = getLevelTemplate(gameId);
    const details = {};

    template.fields.forEach((field) => {
        details[field.name] = field.defaultValue ?? (field.type === 'number' ? (field.min ?? 0) : (field.options?.[0] ?? ''));
    });

    return {
        gameId,
        title: template.defaultTitle,
        description: '',
        details,
    };
}

function buildLevelPayload(form) {
    const template = getLevelTemplate(form.gameId);
    const details = {};

    template.fields.forEach((field) => {
        const rawValue = form.details?.[field.name];
        if (field.type === 'number') {
            const parsed = Number(rawValue);
            details[field.name] = Number.isNaN(parsed) ? (field.defaultValue ?? 0) : parsed;
        } else {
            details[field.name] = String(rawValue ?? '').trim();
        }
    });

    return {
        gameId: form.gameId,
        hint: getLevelTemplate(form.gameId).hint || '',
        details,
    };
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem('la_current_session') || 'null');
    } catch {
        return null;
    }
}

function normalizeImportRow(row = {}, index = 0) {
    return {
        rowNumber: index + 2,
        name: String(row.name ?? row.Name ?? row.fullName ?? row['Full Name'] ?? '').trim(),
        username: String(row.username ?? row.Username ?? row.userName ?? row['User Name'] ?? '').trim().toLowerCase(),
        password: String(row.password ?? row.Password ?? row.pass ?? row.Pass ?? '').trim(),
        teacherId: String(row.teacherId ?? row.TeacherId ?? row.teacher ?? row.Teacher ?? '').trim(),
    };
}

async function parseStudentFile(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.SheetNames[0];

    if (!firstSheet) {
        throw new Error('Walang sheet na nakita sa file.');
    }

    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '', raw: false });
    return rows.map(normalizeImportRow).filter((row) => row.name || row.username || row.password);
}

const AdminLogin = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const session = getSession();
        if (session?.type === 'admin') {
            navigate('/admin/dashboard');
        }
    }, [navigate]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await api.adminLogin({ email: email.trim().toLowerCase(), password });
            localStorage.setItem('la_token', data.token);
            localStorage.setItem(
                'la_current_session',
                JSON.stringify({ type: 'admin', id: data.user.id, name: data.user.name, email: data.user.email })
            );
            navigate('/admin/dashboard');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="admin-login-root">
            <div className="admin-cloud admin-cloud--one" aria-hidden="true" />
            <div className="admin-cloud admin-cloud--two" aria-hidden="true" />
            <section className="admin-login-panel">
                <div className="admin-login-badge" aria-hidden="true">A</div>
                <div>
                    <p className="admin-eyebrow">Portal ng Admin</p>
                    <h1>Admin ng Ilalim</h1>
                    <p className="admin-muted">Pamahalaan ang mga estudyante, klase, at level ng laro.</p>
                </div>

                {error && <div className="admin-alert admin-alert--error">{error}</div>}

                <form onSubmit={handleSubmit} className="admin-form">
                    <label>
                        <span>Email ng Admin</span>
                        <input
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Ilagay ang admin email"
                            autoComplete="email"
                            disabled={loading}
                        />
                    </label>
                    <label>
                        <span>Password ng Admin</span>
                        <div className="admin-password-row">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="Ilagay ang admin password"
                                autoComplete="current-password"
                                disabled={loading}
                            />
                            <button type="button" onClick={() => setShowPassword((value) => !value)} disabled={loading}>
                                {showPassword ? 'Itago' : 'Ipakita'}
                            </button>
                        </div>
                    </label>
                    <button className="admin-primary-btn" type="submit" disabled={loading}>
                        {loading ? 'Nagla-login...' : 'Buksan ang Portal ng Admin'}
                    </button>
                </form>

                <button type="button" className="admin-link-btn" onClick={() => navigate('/')}>
                    Bumalik sa Simula
                </button>
            </section>
        </main>
    );
};

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [session] = useState(getSession);
    const [activeTab, setActiveTab] = useState('students');
    const [overview, setOverview] = useState({ students: 0, teachers: 0, gameLevels: 0, classrooms: 0 });
    const [teachers, setTeachers] = useState([]);
    const [classrooms, setClassrooms] = useState([]);
    const [students, setStudents] = useState([]);
    const [levels, setLevels] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [studentSearchQuery, setStudentSearchQuery] = useState('');
    const [studentForm, setStudentForm] = useState({ name: '', username: '', password: '', classId: '' });
    const [classForm, setClassForm] = useState({ name: '', description: '', teacherId: '' });
    const [classTeacherDrafts, setClassTeacherDrafts] = useState({});
    const [importRows, setImportRows] = useState([]);
    const [importFileName, setImportFileName] = useState('');
    const [classImportRows, setClassImportRows] = useState([]);
    const [classImportFileName, setClassImportFileName] = useState('');
    const [levelForm, setLevelForm] = useState(() => getDefaultLevelForm());
    const [gameFilter, setGameFilter] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const unassignedStudents = useMemo(
        () => students.filter((student) => !student.classId),
        [students]
    );

    const filteredUnassignedStudents = useMemo(() => {
        const query = studentSearchQuery.trim().toLowerCase();
        if (!query) return unassignedStudents;

        return unassignedStudents.filter((student) => {
            const haystack = `${student.name || ''} ${student.username || ''}`.toLowerCase();
            return haystack.includes(query);
        });
    }, [studentSearchQuery, unassignedStudents]);

    const selectedLevelTemplate = useMemo(
        () => getLevelTemplate(levelForm.gameId),
        [levelForm.gameId]
    );

    const levelPayloadPreview = useMemo(
        () => buildLevelPayload(levelForm),
        [levelForm]
    );

    useEffect(() => {
        if (!session || session.type !== 'admin') {
            navigate('/admin/login');
        }
    }, [session, navigate]);

    const loadData = async () => {
        setError('');
        try {
            const [latestOverview, latestTeachers, latestClassrooms, latestStudents, latestLevels] = await Promise.all([
                api.getAdminOverview(),
                api.getAdminTeachers(),
                api.getAdminClassrooms(),
                api.getAdminStudents(),
                api.getAdminGameLevels(gameFilter),
            ]);
            setOverview(latestOverview);
            setTeachers(Array.isArray(latestTeachers) ? latestTeachers : []);
            setClassrooms(Array.isArray(latestClassrooms) ? latestClassrooms : []);
            setStudents(Array.isArray(latestStudents) ? latestStudents : []);
            setLevels(Array.isArray(latestLevels) ? latestLevels : []);
            setClassTeacherDrafts((current) => {
                const next = { ...current };
                (Array.isArray(latestClassrooms) ? latestClassrooms : []).forEach((classroom) => {
                    const id = String(classroom._id);
                    next[id] = next[id] || String(classroom.teacherId?._id || classroom.teacherId || '');
                });
                return next;
            });
        } catch (err) {
            setError(err.message);
        }
    };

    useEffect(() => {
        if (session?.type === 'admin') {
            loadData();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, gameFilter]);

    const submitStudent = async (event) => {
        event.preventDefault();
        setMessage('');
        setError('');

        const cleanStudent = {
            name: studentForm.name.trim(),
            username: studentForm.username.trim().toLowerCase(),
            password: studentForm.password,
            classId: studentForm.classId,
        };

        if (!cleanStudent.name || !cleanStudent.username || !cleanStudent.password) {
            setError('Pakikumpleto ang pangalan, username, at password.');
            return;
        }

        if (!cleanStudent.classId) {
            setError('Pumili muna ng class bago magdagdag ng estudyante.');
            return;
        }

        if (!USERNAME_PATTERN.test(cleanStudent.username)) {
            setError('Username: letra, numero, tuldok, underscore, o dash lang.');
            return;
        }

        setLoading(true);
        try {
            await api.createAdminStudent(cleanStudent);
            setStudentForm({ name: '', username: '', password: '', classId: '' });
            setMessage('Nagawa ang bagong estudyante.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleImportFile = async (event) => {
        const file = event.target.files?.[0];
        setImportRows([]);
        setImportFileName('');
        setMessage('');
        setError('');

        if (!file) return;

        try {
            const rows = await parseStudentFile(file);
            setImportRows(rows);
            setImportFileName(file.name);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleClassImportFile = async (event) => {
        const file = event.target.files?.[0];
        setClassImportRows([]);
        setClassImportFileName('');
        setMessage('');
        setError('');

        if (!file) return;

        try {
            const rows = await parseStudentFile(file);
            setClassImportRows(rows);
            setClassImportFileName(file.name);
        } catch (err) {
            setError(err.message);
        }
    };

    const submitImport = async () => {
        if (!importRows.length) return;

        if (!studentForm.classId) {
            setError('Pumili muna ng class bago mag-import ng mga estudyante.');
            return;
        }

        setLoading(true);
        setMessage('');
        setError('');
        try {
            const result = await api.importAdminStudents(importRows, studentForm.classId);
            setMessage(result.message || 'Na-import ang mga estudyante.');
            setImportRows([]);
            setImportFileName('');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const submitClassImport = async () => {
        if (!classImportRows.length) return;

        if (!selectedClassId) {
            setError('Pumili muna ng class bago mag-import ng mga estudyante.');
            return;
        }

        setLoading(true);
        setMessage('');
        setError('');
        try {
            const result = await api.importAdminStudents(classImportRows, selectedClassId);
            setMessage(result.message || 'Na-import ang mga estudyante sa class.');
            setClassImportRows([]);
            setClassImportFileName('');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const linkStudents = async () => {
        if (!selectedClassId || !selectedStudentIds.length) {
            setError('Pumili muna ng class at estudyante.');
            return;
        }

        setLoading(true);
        setMessage('');
        setError('');
        try {
            const result = await api.linkAdminStudentsToClass(selectedClassId, selectedStudentIds);
            setMessage(result.message || 'Naidagdag sa klase.');
            setSelectedStudentIds([]);
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const submitClassroom = async (event) => {
        event.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');

        try {
            if (!classForm.name.trim() || !classForm.teacherId) {
                setError('Pakilagay ang class name at pumili ng guro.');
                return;
            }

            await api.createAdminClassroom({
                name: classForm.name.trim(),
                description: classForm.description.trim(),
                teacherId: classForm.teacherId,
            });
            setClassForm({ name: '', description: '', teacherId: '' });
            setMessage('Nagawa ang bagong class.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const saveClassTeacher = async (classroomId) => {
        const teacherId = String(classTeacherDrafts[classroomId] || '').trim();
        if (!teacherId) {
            setError('Pumili muna ng guro para sa class na ito.');
            return;
        }

        setLoading(true);
        setMessage('');
        setError('');
        try {
            await api.updateAdminClassroom(classroomId, { teacherId });
            setMessage('Na-update ang teacher ng class.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const unlinkStudent = async (id) => {
        setLoading(true);
        setMessage('');
        setError('');
        try {
            await api.unlinkAdminStudent(id);
            setMessage('Natanggal ang estudyante sa klase.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const submitLevel = async (event) => {
        event.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');

        try {
            const payload = buildLevelPayload(levelForm);
            await api.createAdminGameLevel({
                gameId: levelForm.gameId,
                title: levelForm.title.trim(),
                description: levelForm.description.trim(),
                payload,
            });
            setLevelForm(getDefaultLevelForm(levelForm.gameId));
            setMessage('Nagdagdag ng bagong level ng laro.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const toggleLevel = async (level) => {
        setLoading(true);
        setMessage('');
        setError('');
        try {
            await api.updateAdminGameLevel(level._id, { isActive: !level.isActive });
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const deleteLevel = async (id) => {
        setLoading(true);
        setMessage('');
        setError('');
        try {
            await api.deleteAdminGameLevel(id);
            setMessage('Nabura ang level ng laro.');
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('la_token');
        localStorage.removeItem('la_current_session');
        navigate('/admin/login');
    };

    return (
        <main className="admin-dashboard-root">
            <div className="admin-cloud admin-cloud--one" aria-hidden="true" />
            <div className="admin-cloud admin-cloud--two" aria-hidden="true" />
            <header className="admin-topbar">
                <div>
                    <p className="admin-eyebrow">Portal ng Admin</p>
                    <h1>Dashboard ng Admin ng Ilalim</h1>
                    <p className="admin-muted">{session?.email || ADMIN_EMAIL}</p>
                </div>
                <button type="button" className="admin-secondary-btn" onClick={logout}>Mag-logout</button>
            </header>

            <section className="admin-stats">
                <div><strong>{overview.students}</strong><span>Mga Estudyante</span></div>
                <div><strong>{overview.teachers}</strong><span>Mga Guro</span></div>
                <div><strong>{overview.classrooms || classrooms.length}</strong><span>Mga Class</span></div>
                <div><strong>{overview.gameLevels}</strong><span>Mga Level ng Laro</span></div>
            </section>

            <nav className="admin-tabs">
                <button type="button" className={activeTab === 'students' ? 'is-active' : ''} onClick={() => setActiveTab('students')}>Estudyante at Klase</button>
                <button type="button" className={activeTab === 'classes' ? 'is-active' : ''} onClick={() => setActiveTab('classes')}>Mga Class</button>
                <button type="button" className={activeTab === 'games' ? 'is-active' : ''} onClick={() => setActiveTab('games')}>Level ng Laro</button>
            </nav>

            {message && <div className="admin-alert admin-alert--success">{message}</div>}
            {error && <div className="admin-alert admin-alert--error">{error}</div>}

            {activeTab === 'students' && (
                <section className="admin-layout">
                    <div className="admin-panel">
                        <h2>Magdagdag ng Estudyante</h2>
                        <form className="admin-form" onSubmit={submitStudent}>
                            <label>
                                <span>Buong Pangalan</span>
                                <input value={studentForm.name} onChange={(event) => setStudentForm((current) => ({ ...current, name: event.target.value }))} />
                            </label>
                            <label>
                                <span>Username ng Estudyante</span>
                                <input value={studentForm.username} onChange={(event) => setStudentForm((current) => ({ ...current, username: event.target.value.replace(/[^A-Za-z0-9._-]/g, '') }))} />
                            </label>
                            <label>
                                <span>Password ng Estudyante</span>
                                <input type="text" value={studentForm.password} onChange={(event) => setStudentForm((current) => ({ ...current, password: event.target.value }))} />
                            </label>
                            <label>
                                <span>Klase</span>
                                <select value={studentForm.classId} onChange={(event) => setStudentForm((current) => ({ ...current, classId: event.target.value }))}>
                                    <option value="">Pumili ng class</option>
                                    {classrooms.map((classroom) => (
                                        <option key={classroom._id} value={classroom._id}>
                                            {classroom.name} - {classroom.teacherId?.name || classroom.teacherId?.email || 'Walang guro'}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button className="admin-primary-btn" type="submit" disabled={loading}>Idagdag ang Estudyante</button>
                        </form>

                        <div className="admin-divider" />

                        <h3>Mag-import ng mga Estudyante</h3>
                        <p className="admin-muted">Mga column: name, username, password, at opsyonal na classId.</p>
                        <input type="file" accept=".csv,.xls,.xlsx" onChange={handleImportFile} disabled={loading} />
                        {importFileName && <p className="admin-muted">{importFileName} - {importRows.length} hanay na handa</p>}
                        <button className="admin-secondary-btn" type="button" onClick={submitImport} disabled={loading || !importRows.length}>I-import</button>
                    </div>

                    <div className="admin-panel">
                        <h2>Idagdag ang Estudyante sa Class</h2>
                        <label className="admin-field">
                            <span>Piliin ang Class</span>
                            <select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)}>
                                <option value="">Pumili ng class</option>
                                {classrooms.map((classroom) => (
                                    <option key={classroom._id} value={classroom._id}>
                                        {classroom.name} - {classroom.teacherId?.name || classroom.teacherId?.email || 'Walang guro'}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="admin-field admin-search-row">
                            <span>Search Estudyante</span>
                            <input
                                type="search"
                                value={studentSearchQuery}
                                onChange={(event) => setStudentSearchQuery(event.target.value)}
                                placeholder="Hanapin ang pangalan o username"
                            />
                        </label>

                        <div className="admin-import-box">
                            <h3>Mag-import ng Estudyante sa Class</h3>
                            <p className="admin-muted">Mga column: name, username, password. Ang selected class ang gagamitin para sa lahat.</p>
                            <input type="file" accept=".csv,.xls,.xlsx" onChange={handleClassImportFile} disabled={loading} />
                            {classImportFileName && <p className="admin-muted">{classImportFileName} - {classImportRows.length} hanay na handa</p>}
                            <button className="admin-secondary-btn" type="button" onClick={submitClassImport} disabled={loading || !classImportRows.length || !selectedClassId}>
                                I-import sa Class
                            </button>
                        </div>

                        <div className="admin-list admin-list--compact">
                            {filteredUnassignedStudents.map((student) => {
                                const id = String(student._id);
                                const checked = selectedStudentIds.includes(id);
                                return (
                                    <label key={id} className="admin-check-row">
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => setSelectedStudentIds((current) => checked ? current.filter((value) => value !== id) : [...current, id])}
                                        />
                                        <span>{student.name}</span>
                                        <small>@{student.username}</small>
                                    </label>
                                );
                            })}
                            {!filteredUnassignedStudents.length && (
                                <p className="admin-muted">
                                    {studentSearchQuery.trim()
                                        ? 'Walang estudyanteng tugma sa search.'
                                        : 'Walang estudyanteng wala pang class sa ngayon.'}
                                </p>
                            )}
                        </div>

                        <button className="admin-primary-btn" type="button" onClick={linkStudents} disabled={loading || !selectedClassId || !selectedStudentIds.length}>
                            Idagdag sa Klase
                        </button>
                    </div>

                    <div className="admin-panel admin-panel--wide">
                        <h2>Lahat ng Estudyante</h2>
                        <div className="admin-table-wrap">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Pangalan</th>
                                        <th>Username</th>
                                        <th>Klase</th>
                                        <th>Guro</th>
                                        <th>Aksyon</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {students.map((student) => (
                                        <tr key={student._id}>
                                            <td>{student.name}</td>
                                            <td>@{student.username}</td>
                                            <td>{student.classId?.name || 'Wala pa'}</td>
                                            <td>{student.teacherId?.name || 'Wala pa'}</td>
                                            <td>
                                                <button type="button" className="admin-small-btn" onClick={() => unlinkStudent(student._id)} disabled={loading || !student.teacherId}>
                                                    Alisin sa klase
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            )}

            {activeTab === 'classes' && (
                <section className="admin-layout">
                    <div className="admin-panel">
                        <h2>Gumawa ng Class</h2>
                        <form className="admin-form" onSubmit={submitClassroom}>
                            <label>
                                <span>Pangalan ng Class</span>
                                <input value={classForm.name} onChange={(event) => setClassForm((current) => ({ ...current, name: event.target.value }))} placeholder="Hal. Grade 1 - Mabini" />
                            </label>
                            <label>
                                <span>Paglalarawan</span>
                                <input value={classForm.description} onChange={(event) => setClassForm((current) => ({ ...current, description: event.target.value }))} placeholder="Opsyonal na notes" />
                            </label>
                            <label>
                                <span>Guro</span>
                                <select value={classForm.teacherId} onChange={(event) => setClassForm((current) => ({ ...current, teacherId: event.target.value }))}>
                                    <option value="">Pumili ng guro</option>
                                    {teachers.map((teacher) => (
                                        <option key={teacher._id} value={teacher._id}>{teacher.name} - {teacher.email}</option>
                                    ))}
                                </select>
                            </label>
                            <button className="admin-primary-btn" type="submit" disabled={loading}>Gumawa ng Class</button>
                        </form>
                    </div>

                    <div className="admin-panel admin-panel--wide">
                        <div className="admin-panel-head">
                            <h2>Mga Class</h2>
                        </div>
                        <div className="admin-level-list">
                            {classrooms.map((classroom) => (
                                <article key={classroom._id} className="admin-level-card">
                                    <div>
                                        <span>{classroom.teacherId?.name || classroom.teacherId?.email || 'Walang guro'}</span>
                                        <h3>{classroom.name}</h3>
                                        <p>{classroom.description || 'Walang paglalarawan'}</p>
                                    </div>
                                    <div className="admin-level-actions">
                                        <select
                                            value={classTeacherDrafts[classroom._id] || String(classroom.teacherId?._id || classroom.teacherId || '')}
                                            onChange={(event) => setClassTeacherDrafts((current) => ({ ...current, [classroom._id]: event.target.value }))}
                                            disabled={loading}
                                        >
                                            {teachers.map((teacher) => (
                                                <option key={teacher._id} value={teacher._id}>{teacher.name}</option>
                                            ))}
                                        </select>
                                        <button type="button" className="admin-small-btn" onClick={() => saveClassTeacher(classroom._id)} disabled={loading}>
                                            I-assign ang Teacher
                                        </button>
                                    </div>
                                </article>
                            ))}
                            {!classrooms.length && <p className="admin-muted">Wala pang class na ginawa.</p>}
                        </div>
                    </div>
                </section>
            )}

            {activeTab === 'games' && (
                <section className="admin-layout">
                    <div className="admin-panel">
                        <h2>Magdagdag ng Level sa Laro</h2>
                        <form className="admin-form" onSubmit={submitLevel}>
                            <label>
                                <span>Laro</span>
                                <select
                                    value={levelForm.gameId}
                                    onChange={(event) => setLevelForm(getDefaultLevelForm(event.target.value))}
                                >
                                    {GAMES.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
                                </select>
                            </label>
                            <p className="admin-muted admin-template-note">{selectedLevelTemplate.intro}</p>

                            <div className="admin-level-template-grid">
                                {selectedLevelTemplate.fields.map((field) => (
                                    <label key={field.name}>
                                        <span>{field.label}</span>
                                        {field.type === 'select' ? (
                                            <select
                                                value={levelForm.details[field.name] ?? ''}
                                                onChange={(event) => setLevelForm((current) => ({
                                                    ...current,
                                                    details: { ...current.details, [field.name]: event.target.value },
                                                }))}
                                            >
                                                {field.options.map((option) => (
                                                    <option key={option} value={option}>{option}</option>
                                                ))}
                                            </select>
                                        ) : field.type === 'number' ? (
                                            <input
                                                type="number"
                                                min={field.min}
                                                max={field.max}
                                                step={1}
                                                value={levelForm.details[field.name] ?? ''}
                                                onChange={(event) => setLevelForm((current) => ({
                                                    ...current,
                                                    details: { ...current.details, [field.name]: event.target.value },
                                                }))}
                                            />
                                        ) : (
                                            <input
                                                type="text"
                                                value={levelForm.details[field.name] ?? ''}
                                                placeholder={field.placeholder || ''}
                                                onChange={(event) => setLevelForm((current) => ({
                                                    ...current,
                                                    details: { ...current.details, [field.name]: event.target.value },
                                                }))}
                                            />
                                        )}
                                        <small>{field.helper}</small>
                                    </label>
                                ))}
                            </div>

                            <label>
                                <span>Pamagat ng Level</span>
                                <input value={levelForm.title} onChange={(event) => setLevelForm((current) => ({ ...current, title: event.target.value }))} placeholder={selectedLevelTemplate.defaultTitle} />
                            </label>
                            <label>
                                <span>Paglalarawan</span>
                                <input value={levelForm.description} onChange={(event) => setLevelForm((current) => ({ ...current, description: event.target.value }))} />
                            </label>

                            <div className="admin-payload-preview">
                                <div className="admin-payload-preview__head">
                                    <span>Auto-generated payload</span>
                                    <small>Game details lang ang kasama sa level data.</small>
                                </div>
                                <pre>{JSON.stringify(levelPayloadPreview, null, 2)}</pre>
                            </div>

                            <button className="admin-primary-btn" type="submit" disabled={loading}>I-save ang Level</button>
                        </form>
                    </div>

                    <div className="admin-panel admin-panel--wide">
                        <div className="admin-panel-head">
                            <h2>Mga Level ng Laro</h2>
                            <select value={gameFilter} onChange={(event) => setGameFilter(event.target.value)}>
                                <option value="">Lahat ng laro</option>
                                {GAMES.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
                            </select>
                        </div>
                        <div className="admin-level-list">
                            {levels.map((level) => (
                                <article key={level._id} className="admin-level-card">
                                    <div>
                                        <span>{GAMES.find((game) => game.id === level.gameId)?.name || level.gameId}</span>
                                        <h3>{level.title}</h3>
                                        <p>{level.description || 'Walang paglalarawan'}</p>
                                        {level.payload?.details && (
                                            <div className="admin-level-details">
                                                {Object.entries(level.payload.details).slice(0, 3).map(([key, value]) => (
                                                    <span key={key}>{key}: {String(value)}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="admin-level-actions">
                                        <button type="button" className="admin-small-btn" onClick={() => toggleLevel(level)}>
                                            {level.isActive ? 'I-off' : 'I-on'}
                                        </button>
                                        <button type="button" className="admin-small-btn admin-small-btn--danger" onClick={() => deleteLevel(level._id)}>
                                            Burahin
                                        </button>
                                    </div>
                                </article>
                            ))}
                            {!levels.length && <p className="admin-muted">Wala pang level ng laro.</p>}
                        </div>
                    </div>
                </section>
            )}
        </main>
    );
};

export { AdminDashboard, AdminLogin };
