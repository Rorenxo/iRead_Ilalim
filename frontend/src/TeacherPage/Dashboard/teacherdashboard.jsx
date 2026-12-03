import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { io as createSocket } from 'socket.io-client';
import { api } from '../../utils/api';

const GAME_LABELS = {
    memoryMatch:    { label: 'Tugmahan sa Memorya', emoji: '🃏', scoreSuffix: 'galaw', lowerBetter: true,  maxMoves: 30, color: '#7C3AED' },
    spelling:       { label: 'Larong Baybay',       emoji: '✏️', scoreSuffix: '/ 8',  lowerBetter: false, maxScore: 8,  color: '#D97706' },
    letterSounds:   { label: 'Tunog ng Letra',      emoji: '🔤', scoreSuffix: '/ 10', lowerBetter: false, maxScore: 10, color: '#059669' },
    numberCounting: { label: 'Bilang at Suriin',    emoji: '🔢', scoreSuffix: '/ 10', lowerBetter: false, maxScore: 10, color: '#e67e22' },
    rhymeTime:      { label: 'Tugmang Salita',      emoji: '🎵', scoreSuffix: '/ 10', lowerBetter: false, maxScore: 10, color: '#6c5ce7' },
    flashCard:      { label: 'Mga Flash Card',      emoji: '🗂️', scoreSuffix: 'laro', lowerBetter: false, maxScore: 0,  color: '#F97316' },
    traceIt:        { label: 'I-trace',             emoji: '✍️', scoreSuffix: 'laro', lowerBetter: false, maxScore: 0,  color: '#2563EB' },
};

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

const CURRICULUM = [
    {
        game: '🃏 Tugmahan sa Memorya',
        strand: 'Filipino — Paghahanda sa Pagbasa',
        competency: 'Pagkilala ng larawan at salita',
        desc: 'Pinagpapareha ng mga bata ang larawan at salita — nagpapalawak ng bokabularyo at pagkilala sa salita.',
        tip: 'Mainam para sa mga batang kilala na ang mga letra.',
        color: '#7C3AED',
    },
    {
        game: '✏️ Larong Baybay',
        strand: 'Filipino — Paghahanda sa Pagsulat',
        competency: 'Pagbuo ng salita at tunog ng letra',
        desc: 'Inaayos ng mga bata ang mga letra para mabuo ang salita — humahasa sa tunog, ayos ng letra, at pino na galaw ng kamay.',
        tip: 'Ibigay kapag kaya na nilang kilalanin ang tunog ng letra.',
        color: '#D97706',
    },
    {
        game: '🔤 Tunog ng Letra',
        strand: 'Filipino — Pagbasa at Tunog',
        competency: 'Pagkilala sa unang tunog ng salita',
        desc: 'Pinipili ng bata ang unang tunog/letra ng salita — mahalaga sa pagbasa sa Baitang 1.',
        tip: 'Magandang panimulang laro para sa Grade 1.',
        color: '#059669',
    },
    {
        game: '🔢 Bilang at Suriin',
        strand: 'Matematika — Bilang at Pagkilala',
        competency: 'Pagbibilang ng mga bagay hanggang 10 (DepEd Grade 1 Math)',
        desc: 'Binibilang ng bata ang mga bagay at pinipili ang tamang bilang — ayon sa DepEd Grade 1.',
        tip: 'Mainam na pang-araw-araw na warm-up sa pagbibilang.',
        color: '#e67e22',
    },
    {
        game: '🎵 Tugmang Salita',
        strand: 'Filipino — Pakikinig at Wika',
        competency: 'Pagkilala ng magkakatunog na salita',
        desc: 'Pinipili ng bata ang salitang katunog ng ibinigay — humahasa sa tunog at pakikinig.',
        tip: 'Mainam pagkatapos matutuhan ang pangunahing patinig.',
        color: '#6c5ce7',
    },
];

function getActivityLevel(totalPlays) {
    if (totalPlays >= 15) return { label: '🌟 Bituin na Estudyante', color: '#B45309', bg: '#FEF3C7' };
    if (totalPlays >= 8)  return { label: '📈 Umuunlad',            color: '#1D4ED8', bg: '#DBEAFE' };
    if (totalPlays >= 2)  return { label: '🔵 Nagsimula',           color: '#065F46', bg: '#D1FAE5' };
    return                       { label: '⚠️ Kailangang Maglaro',  color: '#DC2626', bg: '#FEE2E2' };
}

function getStudentTotalPlays(progress, sid) {
    const sp = progress[sid] || {};
    return (sp.memoryMatch?.plays || 0) + (sp.spelling?.plays || 0) + (sp.letterSounds?.plays || 0)
         + (sp.numberCounting?.plays || 0) + (sp.rhymeTime?.plays || 0) + (sp.flashCard?.plays || 0)
         + (sp.traceIt?.plays || 0);
}

function getOverallScore(progress, sid) {
    const sp = progress[sid] || {};
    let score = 0;
    let parts = 0;
    if (sp.spelling?.bestScore     !== undefined) { score += (sp.spelling.bestScore / 8)  * 100; parts++; }
    if (sp.letterSounds?.bestScore !== undefined) { score += (sp.letterSounds.bestScore / 10) * 100; parts++; }
    if (sp.numberCounting?.bestScore !== undefined) { score += (sp.numberCounting.bestScore / 10) * 100; parts++; }
    if (sp.rhymeTime?.bestScore    !== undefined) { score += (sp.rhymeTime.bestScore / 10) * 100; parts++; }
    if (parts === 0) return 0;
    return Math.min(Math.round(score / parts), 100);
}

const InputField = ({ label, value, onChange, placeholder, type = 'text' }) => (
    <div>
        <label className="block text-sm font-bold mb-1" style={{ color: '#1E40AF' }}>{label}</label>
        <input
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full px-4 py-3 rounded-xl outline-none text-gray-700 text-sm"
            style={{ border: '2px solid #93C5FD' }}
            onFocus={(e)  => (e.target.style.borderColor = '#2563EB')}
            onBlur={(e)   => (e.target.style.borderColor = '#93C5FD')}
        />
    </div>
);

function normalizeImportRow(row = {}, index = 0) {
    return {
        rowNumber: index + 2,
        name: String(row.name ?? row.Name ?? row.fullName ?? row['Full Name'] ?? '').trim(),
        username: String(row.username ?? row.Username ?? row.userName ?? row['User Name'] ?? '').trim().toLowerCase(),
        password: String(row.password ?? row.Password ?? row.pass ?? row.Pass ?? '').trim(),
    };
}

async function parseStudentImportFile(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
        throw new Error('Walang sheet na nakita sa napiling file.');
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });

    return rows
        .map((row, index) => normalizeImportRow(row, index))
        .filter((row) => row.name || row.username || row.password);
}

function normalizeUsernameValue(rawValue = '') {
    const value = String(rawValue ?? '').trim().toLowerCase();
    if (!value) return '';

    const withoutAt = value.startsWith('@') ? value.slice(1) : value;
    if (!/^[a-z0-9][a-z0-9._-]*$/.test(withoutAt)) {
        return '';
    }

    return withoutAt;
}

function extractUsernameFromLabeledText(rawValue = '') {
    const value = String(rawValue ?? '').trim();
    if (!value) return '';

    const match = value.match(/username[^a-z0-9]*([a-z0-9][a-z0-9._-]*)/i);
    return match?.[1] || '';
}

function normalizeLinkImportRow(row = {}, index = 0) {
    const entries = Object.entries(row || {});
    let usernameCandidate = '';

    for (const [key, value] of entries) {
        const normalizedKey = String(key || '').trim().toLowerCase().replace(/[\s_]+/g, '');
        if (normalizedKey.includes('username')) {
            usernameCandidate = String(value ?? '').trim();
            if (usernameCandidate) break;
        }
    }

    if (!usernameCandidate) {
        for (const [, value] of entries) {
            const parsed = extractUsernameFromLabeledText(value);
            if (parsed) {
                usernameCandidate = parsed;
                break;
            }
        }
    }

    if (!usernameCandidate) {
        const nonEmptyValues = entries
            .map(([, value]) => String(value ?? '').trim())
            .filter(Boolean);

        if (nonEmptyValues.length === 1) {
            usernameCandidate = nonEmptyValues[0];
        }
    }

    const normalizedUsername =
        normalizeUsernameValue(usernameCandidate)
        || normalizeUsernameValue(extractUsernameFromLabeledText(usernameCandidate));

    return {
        rowNumber: index + 2,
        username: normalizedUsername,
    };
}

async function parseLinkStudentImportFile(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
        throw new Error('Walang sheet na nakita sa napiling file.');
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });

    return rows
        .map((row, index) => normalizeLinkImportRow(row, index))
        .filter((row) => row.username);
}

const TeacherDashboard = () => {
    const navigate = useNavigate();
    const exportFileHandleRef = useRef(null);
    const [session] = useState(() => JSON.parse(localStorage.getItem('la_current_session') || 'null'));
    const [students, setStudents] = useState([]);
    const [progress, setProgress] = useState(() => JSON.parse(localStorage.getItem('la_progress') || '{}'));
    const [lastRealtimeSync, setLastRealtimeSync] = useState(null);
    const [activeTab, setActiveTab]       = useState('students');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [showDeleteId, setShowDeleteId] = useState(null);
    const [newStudent, setNewStudent]     = useState({ name: '', username: '', password: '' });
    const [newStudentConfirmPassword, setNewStudentConfirmPassword] = useState('');
    const [showNewStudentPassword, setShowNewStudentPassword] = useState(false);
    const [studentSearch, setStudentSearch] = useState('');
    const [linkStudentIds, setLinkStudentIds] = useState([]);
    const [availableStudents, setAvailableStudents] = useState([]);
    const [availableLoading, setAvailableLoading] = useState(false);
    const [linkSuccess, setLinkSuccess] = useState('');
    const [linkError, setLinkError] = useState('');
    const [linkModalLoading, setLinkModalLoading] = useState(false);
    const [linkImportRows, setLinkImportRows] = useState([]);
    const [linkImportFileName, setLinkImportFileName] = useState('');
    const [linkImportSummary, setLinkImportSummary] = useState(null);
    const [importRows, setImportRows] = useState([]);
    const [importFileName, setImportFileName] = useState('');
    const [importSummary, setImportSummary] = useState(null);
    const [modalError, setModalError]     = useState('');
    const [modalLoading, setModalLoading] = useState(false);

    useEffect(() => {
        if (!session || session.type !== 'teacher') {
            navigate('/teacher/login');
            return;
        }

        let active = true;
        let socket = null;
        const token = localStorage.getItem('la_token');

        const readLocalProgress = () => {
            try {
                return JSON.parse(localStorage.getItem('la_progress') || '{}');
            } catch {
                return {};
            }
        };

        const mergeServerProgress = (latestStudents) => {
            setProgress((prev) => {
                const merged = { ...prev };

                latestStudents.forEach((student) => {
                    const sid = student._id || student.id;
                    if (!sid) return;
                    const serverProgress = student.progress && typeof student.progress === 'object'
                        ? student.progress
                        : null;
                    if (!serverProgress) return;
                    merged[sid] = { ...(merged[sid] || {}), ...serverProgress };
                });

                return merged;
            });
        };

        const syncStudents = async () => {
            try {
                const latestStudents = await api.getStudents();
                if (!active) return;
                setStudents(Array.isArray(latestStudents) ? latestStudents : []);
                mergeServerProgress(Array.isArray(latestStudents) ? latestStudents : []);
                setLastRealtimeSync(new Date());

                // Connect socket only after API connectivity is confirmed.
                if (token && !socket) {
                    socket = createSocket('http://localhost:3000', {
                        transports: ['polling', 'websocket'],
                        auth: { token },
                    });

                    socket.on('progress:update', (payload) => {
                        if (!active) return;
                        const sid = payload?.studentId;
                        const incomingProgress = payload?.progress;
                        if (!sid || !incomingProgress || typeof incomingProgress !== 'object') return;

                        setProgress((prev) => ({
                            ...prev,
                            [sid]: {
                                ...(prev[sid] || {}),
                                ...incomingProgress,
                            },
                        }));
                        setLastRealtimeSync(new Date());
                    });
                }
            } catch {
                // Keep existing UI data if request fails.
            }
        };

        const syncFromLocalStorage = () => {
            if (!active) return;
            const localProgress = readLocalProgress();
            setProgress((prev) => ({ ...prev, ...localProgress }));
        };

        syncStudents();
        syncFromLocalStorage();

        const intervalId = window.setInterval(syncStudents, 4000);
        window.addEventListener('storage', syncFromLocalStorage);
        window.addEventListener('la_progress_updated', syncFromLocalStorage);

        return () => {
            active = false;
            window.clearInterval(intervalId);
            window.removeEventListener('storage', syncFromLocalStorage);
            window.removeEventListener('la_progress_updated', syncFromLocalStorage);
            if (socket) {
                socket.disconnect();
            }
        };
    }, [session, navigate]);

    const openAddModal = () => {
        setNewStudent({ name: '', username: '', password: '' });
        setNewStudentConfirmPassword('');
        setShowNewStudentPassword(false);
        setImportRows([]);
        setImportFileName('');
        setImportSummary(null);
        setModalError('');
        setShowAddModal(true);
    };

    const openLinkModal = () => {
        setLinkStudentIds([]);
        setAvailableStudents([]);
        setLinkImportRows([]);
        setLinkImportFileName('');
        setLinkImportSummary(null);
        setLinkSuccess('');
        setLinkError('');
        setShowLinkModal(true);
        loadAvailableStudents();
    };

    const loadAvailableStudents = async () => {
        setAvailableLoading(true);
        try {
            const available = await api.getAvailableStudents();
            setAvailableStudents(Array.isArray(available) ? available : []);
        } catch (err) {
            setLinkError(err.message || 'Hindi ma-load ang mga available na estudyante.');
            setAvailableStudents([]);
        } finally {
            setAvailableLoading(false);
        }
    };

    const handleAddStudent = async () => {
        setModalError(''); setModalLoading(true);
        try {
            const cleanStudent = {
                name: newStudent.name.trim(),
                username: newStudent.username.trim().toLowerCase(),
                password: newStudent.password,
            };

            if (!cleanStudent.name) {
                throw new Error('Pakilagay ang buong pangalan.');
            }

            if (!USERNAME_PATTERN.test(cleanStudent.username)) {
                throw new Error('Gumamit lang ng letra, numero, tuldok, underscore, o dash sa username. Bawal ang emoji at ibang simbolo.');
            }

            if (cleanStudent.password !== newStudentConfirmPassword) {
                throw new Error('Hindi magkapareho ang password at confirm password.');
            }

            const student = await api.createStudent(cleanStudent);
            setStudents((p) => [...p, student]);
            setShowAddModal(false);
        } catch (err) { setModalError(err.message); }
        finally { setModalLoading(false); }
    };

    const appendLinkedStudentsToClass = (linkedStudents = []) => {
        if (!linkedStudents.length) return;

        setStudents((prev) => {
            const existing = new Set(prev.map((s) => String(s._id || s.id)));
            const incoming = linkedStudents.filter((student) => {
                const sid = String(student._id || student.id);
                return !existing.has(sid);
            });
            return incoming.length ? [...prev, ...incoming] : prev;
        });

        const linkedIds = new Set(linkedStudents.map((student) => String(student._id || student.id)));
        setAvailableStudents((prev) => prev.filter((student) => {
            const currentId = student._id || student.id;
            return !linkedIds.has(String(currentId));
        }));
    };

    const handleLinkStudentToClass = async () => {
        if (!linkStudentIds.length) return;

        setLinkError('');
        setLinkSuccess('');
        setLinkImportSummary(null);
        setLinkModalLoading(true);
        try {
            const result = await api.linkManyStudentsToClass({ studentIds: linkStudentIds });
            const linkedStudents = Array.isArray(result.students) ? result.students : [];
            appendLinkedStudentsToClass(linkedStudents);

            setLinkSuccess(result.message || 'Naidagdag ang estudyante sa klase.');
            setLinkImportSummary({
                message: result.message,
                summary: result.summary,
                skipped: result.skipped || [],
            });
            setLinkStudentIds([]);
        } catch (err) {
            setLinkError(err.message);
        } finally {
            setLinkModalLoading(false);
        }
    };

    const handleLinkImportFileChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setLinkError('');
        setLinkSuccess('');
        setLinkImportSummary(null);
        setLinkModalLoading(true);

        try {
            const parsedRows = await parseLinkStudentImportFile(file);
            if (!parsedRows.length) {
                throw new Error('Walang nahanap na magagamit na username sa file. Siguraduhing may column na username o isang username bawat row.');
            }

            const uniqueRows = [];
            const seenUsernames = new Set();

            parsedRows.forEach((row) => {
                if (seenUsernames.has(row.username)) return;
                seenUsernames.add(row.username);
                uniqueRows.push(row);
            });

            setLinkImportRows(uniqueRows);
            setLinkImportFileName(file.name);
        } catch (err) {
            setLinkImportRows([]);
            setLinkImportFileName('');
            setLinkError(err.message || 'Hindi mabasa ang napiling file.');
        } finally {
            event.target.value = '';
            setLinkModalLoading(false);
        }
    };

    const handleImportLinkStudentsToClass = async () => {
        if (!linkImportRows.length) {
            setLinkError('Pumili muna ng Excel o CSV file na may usernames.');
            return;
        }

        setLinkError('');
        setLinkSuccess('');
        setLinkImportSummary(null);
        setLinkModalLoading(true);

        try {
            const usernames = linkImportRows.map((row) => row.username);
            const result = await api.linkManyStudentsToClass({ usernames });
            const linkedStudents = Array.isArray(result.students) ? result.students : [];

            appendLinkedStudentsToClass(linkedStudents);

            setLinkSuccess(result.message || 'Naproseso ang mga estudyante.');
            setLinkImportSummary({
                message: result.message,
                summary: result.summary,
                skipped: result.skipped || [],
            });
            setLinkImportRows([]);
            setLinkImportFileName('');
        } catch (err) {
            setLinkError(err.message);
        } finally {
            setLinkModalLoading(false);
        }
    };

    const toggleLinkStudentSelection = (sid) => {
        setLinkStudentIds((prev) => {
            const id = String(sid);
            if (prev.includes(id)) return prev.filter((item) => item !== id);
            return [...prev, id];
        });
    };

    const handleSelectAllLinkStudents = () => {
        setLinkStudentIds(availableStudents.map((student) => String(student._id || student.id)));
    };

    const handleClearLinkStudents = () => {
        setLinkStudentIds([]);
    };

    const handleImportFileChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setModalError('');
        setImportSummary(null);
        setModalLoading(true);

        try {
            const parsedRows = await parseStudentImportFile(file);
            if (!parsedRows.length) {
                throw new Error('Walang nahanap na magagamit na row ng estudyante. Gumamit ng columns na Name, Username, at Password.');
            }

            setImportRows(parsedRows);
            setImportFileName(file.name);
        } catch (err) {
            setImportRows([]);
            setImportFileName('');
            setModalError(err.message || 'Hindi mabasa ang napiling file.');
        } finally {
            event.target.value = '';
            setModalLoading(false);
        }
    };

    const handleImportStudents = async () => {
        if (!importRows.length) {
            setModalError('Pumili muna ng Excel o CSV file.');
            return;
        }

        setModalError('');
        setImportSummary(null);
        setModalLoading(true);

        try {
            const result = await api.importStudents(importRows);
            setStudents((prev) => [...prev, ...result.students]);
            setImportSummary({
                message: result.message,
                summary: result.summary,
                skipped: result.skipped || [],
            });
            setImportRows([]);
            setImportFileName('');
        } catch (err) {
            setModalError(err.message);
        } finally {
            setModalLoading(false);
        }
    };

    const downloadImportTemplate = () => {
        const templateRows = [
            ['name', 'username', 'password'],
            ['Juan Dela Cruz', 'juan001', 'abc123'],
            ['Maria Santos', 'maria002', 'abc123'],
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(templateRows);
        worksheet['!cols'] = [{ wch: 24 }, { wch: 20 }, { wch: 16 }];

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Mga Estudyante');
        XLSX.writeFile(workbook, 'template-import-estudyante.xlsx');
    };

    const handleRemoveStudentFromClass = async (sid) => {
        setShowDeleteId(null);
        try {
            await api.unlinkStudentFromClass(sid);
            setStudents((p) => p.filter((s) => (s._id || s.id) !== sid));
            if ((selectedStudent?._id || selectedStudent?.id) === sid) setSelectedStudent(null);
        } catch (err) { alert(err.message); }
    };

    const handleLogout = () => { localStorage.removeItem('la_current_session'); localStorage.removeItem('la_token'); navigate('/'); };

    const exportProgressToExcel = async () => {
        if (!students.length) {
            alert('Wala pang estudyante na mae-export.');
            return;
        }

        const generatedAt = new Date();
        const generatedLabel = generatedAt.toLocaleString();
        const headerRow = [
            'Pangalan ng Estudyante',
            'Username',
            'Katayuan',
            'Kabuuang Marka (%)',
            'Kabuuang Laro',
            'Laro sa Tugmahan sa Memorya',
            'Pinakamahusay (Galaw)',
            'Laro sa Larong Baybay',
            'Pinakamahusay (/8)',
            'Laro sa Tunog ng Letra',
            'Pinakamahusay (/10)',
            'Laro sa Bilang at Suriin',
            'Pinakamahusay (/10)',
            'Laro sa Tugmang Salita',
            'Pinakamahusay (/10)',
        ];

        const bodyRows = students.map((student) => {
            const sid = student._id || student.id;
            const sp = progress[sid] || {};
            const plays = getStudentTotalPlays(progress, sid);
            const level = getActivityLevel(plays);

            return [
                student.name,
                student.username,
                level.label,
                getOverallScore(progress, sid),
                plays,
                sp.memoryMatch?.plays || 0,
                sp.memoryMatch?.bestScore ?? '-',
                sp.spelling?.plays || 0,
                sp.spelling?.bestScore ?? '-',
                sp.letterSounds?.plays || 0,
                sp.letterSounds?.bestScore ?? '-',
                sp.numberCounting?.plays || 0,
                sp.numberCounting?.bestScore ?? '-',
                sp.rhymeTime?.plays || 0,
                sp.rhymeTime?.bestScore ?? '-',
            ];
        });

        const totalPlays = students.reduce((sum, s) => sum + getStudentTotalPlays(progress, s._id || s.id), 0);
        const activeCount = students.filter((s) => getStudentTotalPlays(progress, s._id || s.id) > 0).length;

        const rows = [
            ['Aplikasyon sa Pagkatuto (Baitang 1) - Ulat ng Progreso ng Estudyante'],
            [`Ginawa noong: ${generatedLabel}`],
            [],
            headerRow,
            ...bodyRows,
            [],
            ['Buod'],
            ['Kabuuang Estudyante', students.length],
            ['Aktibong Estudyante', activeCount],
            ['Kabuuang Laro ng Klase', totalPlays],
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(rows);
        const totalColumns = headerRow.length;
        const encodedLastCol = XLSX.utils.encode_col(totalColumns - 1);
        const bodyStartRow = 4;
        const bodyEndRow = bodyStartRow + bodyRows.length - 1;
        const summaryTitleRow = bodyEndRow + 2;
        const summaryRowsStart = summaryTitleRow + 1;

        const makeCellStyle = (overrides = {}) => ({
            border: {
                top: { style: 'thin', color: { rgb: 'D1D5DB' } },
                bottom: { style: 'thin', color: { rgb: 'D1D5DB' } },
                left: { style: 'thin', color: { rgb: 'D1D5DB' } },
                right: { style: 'thin', color: { rgb: 'D1D5DB' } },
            },
            alignment: { vertical: 'center' },
            ...overrides,
        });

        const getStatusStyle = (label) => {
            if (String(label).includes('Bituin')) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'FEF3C7' } },
                    font: { bold: true, color: { rgb: '92400E' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            if (String(label).includes('Umuunlad')) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'DBEAFE' } },
                    font: { bold: true, color: { rgb: '1D4ED8' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            if (String(label).includes('Nagsimula')) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'D1FAE5' } },
                    font: { bold: true, color: { rgb: '065F46' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            return makeCellStyle({
                fill: { patternType: 'solid', fgColor: { rgb: 'FEE2E2' } },
                font: { bold: true, color: { rgb: 'B91C1C' } },
                alignment: { horizontal: 'center', vertical: 'center' },
            });
        };

        const getScoreStyle = (scoreValue) => {
            if (scoreValue >= 85) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'DCFCE7' } },
                    font: { bold: true, color: { rgb: '166534' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            if (scoreValue >= 60) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
                    font: { bold: true, color: { rgb: '854D0E' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            return makeCellStyle({
                fill: { patternType: 'solid', fgColor: { rgb: 'FEE2E2' } },
                font: { bold: true, color: { rgb: '991B1B' } },
                alignment: { horizontal: 'center', vertical: 'center' },
            });
        };

        const getPlaysStyle = (playsValue) => {
            if (playsValue >= 15) {
                return makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: 'E0E7FF' } },
                    font: { bold: true, color: { rgb: '3730A3' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
            return makeCellStyle({
                alignment: { horizontal: 'center', vertical: 'center' },
            });
        };

        worksheet['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: totalColumns - 1 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: totalColumns - 1 } },
            { s: { r: summaryTitleRow, c: 0 }, e: { r: summaryTitleRow, c: 2 } },
        ];

        worksheet['!autofilter'] = { ref: `A4:${encodedLastCol}4` };
        worksheet['!cols'] = [
            { wch: 24 },
            { wch: 18 },
            { wch: 18 },
            { wch: 16 },
            { wch: 13 },
            { wch: 18 },
            { wch: 23 },
            { wch: 14 },
            { wch: 16 },
            { wch: 18 },
            { wch: 20 },
            { wch: 18 },
            { wch: 20 },
            { wch: 15 },
            { wch: 17 },
        ];

        const titleCell = worksheet.A1;
        if (titleCell) {
            titleCell.s = makeCellStyle({
                font: { bold: true, sz: 16, color: { rgb: '1E3A8A' } },
                alignment: { horizontal: 'center' },
                fill: { patternType: 'solid', fgColor: { rgb: 'DBEAFE' } },
            });
        }

        const stampCell = worksheet.A2;
        if (stampCell) {
            stampCell.s = makeCellStyle({
                font: { italic: true, color: { rgb: '475569' } },
                alignment: { horizontal: 'center' },
                fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
            });
        }

        for (let c = 0; c < totalColumns; c += 1) {
            const ref = XLSX.utils.encode_cell({ r: 3, c });
            if (worksheet[ref]) {
                worksheet[ref].s = makeCellStyle({
                    font: { bold: true, color: { rgb: 'FFFFFF' } },
                    fill: { patternType: 'solid', fgColor: { rgb: '2563EB' } },
                    alignment: { horizontal: 'center' },
                });
            }
        }

        for (let r = bodyStartRow; r <= bodyEndRow; r += 1) {
            const rowFill = (r - bodyStartRow) % 2 === 0 ? 'FFFFFF' : 'F8FAFC';
            const scoreValue = Number(worksheet[XLSX.utils.encode_cell({ r, c: 3 })]?.v || 0);
            const playsValue = Number(worksheet[XLSX.utils.encode_cell({ r, c: 4 })]?.v || 0);
            const statusValue = String(worksheet[XLSX.utils.encode_cell({ r, c: 2 })]?.v || '');

            for (let c = 0; c < totalColumns; c += 1) {
                const ref = XLSX.utils.encode_cell({ r, c });
                if (!worksheet[ref]) continue;

                worksheet[ref].s = makeCellStyle({
                    fill: { patternType: 'solid', fgColor: { rgb: rowFill } },
                });
            }

            const statusRef = XLSX.utils.encode_cell({ r, c: 2 });
            if (worksheet[statusRef]) worksheet[statusRef].s = getStatusStyle(statusValue);

            const scoreRef = XLSX.utils.encode_cell({ r, c: 3 });
            if (worksheet[scoreRef]) worksheet[scoreRef].s = getScoreStyle(scoreValue);

            const playsRef = XLSX.utils.encode_cell({ r, c: 4 });
            if (worksheet[playsRef]) worksheet[playsRef].s = getPlaysStyle(playsValue);
        }

        const summaryTitleRef = XLSX.utils.encode_cell({ r: summaryTitleRow, c: 0 });
        if (worksheet[summaryTitleRef]) {
            worksheet[summaryTitleRef].s = makeCellStyle({
                font: { bold: true, color: { rgb: 'FFFFFF' } },
                fill: { patternType: 'solid', fgColor: { rgb: '1E40AF' } },
                alignment: { horizontal: 'left', vertical: 'center' },
            });
        }

        for (let r = summaryRowsStart; r < summaryRowsStart + 3; r += 1) {
            const keyRef = XLSX.utils.encode_cell({ r, c: 0 });
            const valueRef = XLSX.utils.encode_cell({ r, c: 1 });

            if (worksheet[keyRef]) {
                worksheet[keyRef].s = makeCellStyle({
                    font: { bold: true, color: { rgb: '1E3A8A' } },
                    fill: { patternType: 'solid', fgColor: { rgb: 'DBEAFE' } },
                });
            }

            if (worksheet[valueRef]) {
                worksheet[valueRef].s = makeCellStyle({
                    font: { bold: true, color: { rgb: '0F172A' } },
                    fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
                    alignment: { horizontal: 'center', vertical: 'center' },
                });
            }
        }

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Progreso ng Estudyante');

        const fileName = 'ulat-progreso-estudyante.xlsx';
        const workbookBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

        if ('showSaveFilePicker' in window) {
            try {
                let fileHandle = exportFileHandleRef.current;

                if (!fileHandle) {
                    fileHandle = await window.showSaveFilePicker({
                        suggestedName: fileName,
                        types: [
                            {
                                description: 'Workbook sa Excel',
                                accept: {
                                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                                },
                            },
                        ],
                    });
                    exportFileHandleRef.current = fileHandle;
                }

                const writable = await fileHandle.createWritable();
                await writable.write(workbookBuffer);
                await writable.close();
                return;
            } catch (err) {
                if (err?.name !== 'AbortError') {
                    exportFileHandleRef.current = null;
                }
            }
        }

        XLSX.writeFile(workbook, fileName);
    };

    // Computed stats
    const totalPlaysClass = students.reduce((sum, s) => sum + getStudentTotalPlays(progress, s._id || s.id), 0);
    const activeStudents  = students.filter((s) => getStudentTotalPlays(progress, s._id || s.id) > 0).length;
    const leaderboard     = [...students]
        .map((s) => ({ ...s, plays: getStudentTotalPlays(progress, s._id || s.id), score: getOverallScore(progress, s._id || s.id) }))
        .sort((a, b) => b.plays - a.plays || b.score - a.score);
    const filteredStudents = useMemo(() => {
        const query = studentSearch.trim().toLowerCase();
        if (!query) return students;
        return students.filter((student) => {
            const name = String(student.name || '').toLowerCase();
            const username = String(student.username || '').toLowerCase();
            return name.includes(query) || username.includes(query);
        });
    }, [students, studentSearch]);

    const studentProgress = selectedStudent ? (progress[selectedStudent._id || selectedStudent.id] || {}) : {};
    const linkMissingAccounts = (linkImportSummary?.skipped || []).filter((item) =>
        String(item?.reason || '').toLowerCase().includes('no existing student account')
    );

    const TABS = [
        { key: 'students',   label: '👩‍🎓 Aking Mga Estudyante', mobileLabel: 'Estudyante', icon: '👩‍🎓' },
        { key: 'progress',   label: '📊 Progreso', mobileLabel: 'Progreso', icon: '📊' },
        { key: 'leaderboard',label: '🏆 Talaan ng Ranggo', mobileLabel: 'Talaan', icon: '🏆' },
        { key: 'curriculum', label: '📋 Gabay', mobileLabel: 'Gabay', icon: '📋' },
    ];

    return (
        <div className="min-h-screen w-full pb-24 sm:pb-0" style={{ background: 'radial-gradient(circle at 10% 10%, #DBEAFE 0%, #EFF6FF 45%, #F8FAFC 100%)' }}>

            {/* ── Header ── */}
            <header className="sticky top-0 z-30 shadow-md backdrop-blur" style={{ background: 'linear-gradient(135deg, #1E3A8A, #2563EB)', borderBottom: '1px solid rgba(255,255,255,0.25)' }}>
                <div className="w-full px-4 py-4 sm:px-6 lg:px-10 2xl:px-12">
                    <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-start gap-3 sm:items-center">
                            <span className="text-4xl">👩‍🏫</span>
                            <div>
                                <h1 className="text-white text-xl font-extrabold leading-tight sm:text-2xl">Dashboard ng Guro</h1>
                                <p className="text-blue-200 text-xs">{session?.name} · Aplikasyon sa Pagkatuto (Baitang 1)</p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-white/20 sm:w-auto"
                            style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)' }}
                        >
                            🚪 Lumabas
                        </button>
                    </div>
                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        {[
                            { icon: '👩‍🎓', value: students.length, label: 'Kabuuang Estudyante' },
                            { icon: '🎮', value: totalPlaysClass,   label: 'Kabuuang Laro' },
                            { icon: '✅', value: activeStudents,    label: 'Aktibong Estudyante' },
                        ].map((stat, i) => (
                            <div key={i} className="rounded-2xl px-2 py-2 text-center sm:px-4 sm:py-3" style={{ background: 'rgba(255,255,255,0.15)' }}>
                                <div className="text-base sm:text-xl">{stat.icon}</div>
                                <div className="text-white text-lg font-extrabold sm:text-2xl">{stat.value}</div>
                                <div className="text-[10px] text-blue-200 sm:text-xs">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </header>

            <div className="w-full px-4 py-5 sm:px-6 sm:py-8 lg:px-10 2xl:px-12">

                {/* ── Tabs ── */}
                <div className="mb-8 hidden flex-wrap gap-2 sm:flex">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className="w-full rounded-2xl px-5 py-2.5 text-sm font-bold transition-all sm:w-auto"
                            style={{
                                background: activeTab === tab.key ? '#2563EB' : '#fff',
                                color:      activeTab === tab.key ? '#fff' : '#2563EB',
                                border: '2px solid #2563EB',
                                boxShadow:  activeTab === tab.key ? '0 4px 0 #1E3A8A' : 'none',
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* ════════════════════════════════
                    TAB: MY STUDENTS
                ════════════════════════════════ */}
                {activeTab === 'students' && (
                    <div>
                        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-2xl font-extrabold" style={{ color: '#1E40AF' }}>Aking Mga Estudyante</h2>
                                <p className="text-gray-400 text-sm">{students.length} estudyante ang naka-enroll</p>
                            </div>
                            <div className="hidden">
                                <button
                                    onClick={openAddModal}
                                    className="w-full rounded-2xl px-5 py-3 font-bold text-white transition-all hover:scale-105 active:scale-95 sm:w-auto"
                                    style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', boxShadow: '0 4px 0 #14532D' }}
                                >
                                    ➕ Magdagdag ng Estudyante
                                </button>
                                <button
                                    onClick={openLinkModal}
                                    className="w-full rounded-2xl px-5 py-3 font-bold text-white transition-all hover:scale-105 active:scale-95 sm:w-auto"
                                    style={{ background: 'linear-gradient(135deg, #0EA5E9, #0369A1)', boxShadow: '0 4px 0 #0C4A6E' }}
                                >
                                    🔗 Idagdag ang Estudyante sa Klase
                                </button>
                            </div>
                            <div className="w-full rounded-2xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 sm:w-auto">
                                Ang pagdagdag ng estudyante at pag-link sa klase ay nasa Admin Portal na.
                            </div>
                        </div>

                        <div className="mb-5 rounded-2xl bg-white p-3 shadow-sm" style={{ border: '2px solid #BFDBFE' }}>
                            <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-blue-700" htmlFor="student-search">
                                Hanapin ang Estudyante
                            </label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <input
                                    id="student-search"
                                    type="search"
                                    value={studentSearch}
                                    onChange={(e) => setStudentSearch(e.target.value)}
                                    placeholder="I-search ang pangalan o username"
                                    className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                                    style={{ border: '2px solid #93C5FD' }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setStudentSearch('')}
                                    disabled={!studentSearch}
                                    className="rounded-xl px-4 py-3 text-sm font-bold text-blue-700 disabled:opacity-50"
                                    style={{ border: '2px solid #BFDBFE', background: '#EFF6FF' }}
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        {students.length === 0 ? (
                            <div className="text-center py-24 bg-white rounded-3xl shadow">
                                <div className="text-7xl mb-4">👩‍🎓</div>
                                <p className="text-gray-500 text-xl font-bold">Wala pang estudyante!</p>
                                <p className="text-gray-400 text-sm mt-2 mb-6">Mag-umpisa sa pagdagdag ng unang estudyante.</p>
                            </div>
                        ) : filteredStudents.length === 0 ? (
                            <div className="text-center py-16 bg-white rounded-3xl shadow">
                                <div className="text-5xl mb-4">🔎</div>
                                <p className="text-gray-500 text-lg font-bold">Walang tugmang estudyante.</p>
                                <p className="text-gray-400 text-sm mt-2">Subukan ang ibang pangalan o username.</p>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-3 md:hidden">
                                    {filteredStudents.map((s, i) => {
                                        const sid = s._id || s.id;
                                        const plays = getStudentTotalPlays(progress, sid);
                                        const level = getActivityLevel(plays);
                                        const isDeleting = showDeleteId === sid;

                                        return (
                                            <div key={sid} className="rounded-2xl bg-white p-4 shadow-sm" style={{ border: '2px solid #DBEAFE' }}>
                                                <div className="mb-2 flex items-start justify-between gap-2">
                                                    <div>
                                                        <p className="text-xs font-bold text-blue-400">Estudyante #{i + 1}</p>
                                                        <p className="font-extrabold text-gray-800">👤 {s.name}</p>
                                                        <p className="font-mono text-xs text-gray-500">{s.username}</p>
                                                    </div>
                                                    <span className="rounded-full px-3 py-1 text-[11px] font-bold" style={{ background: level.bg, color: level.color }}>
                                                        {level.label}
                                                    </span>
                                                </div>

                                                <div className="mb-3 rounded-xl px-3 py-2" style={{ background: '#F8FAFC' }}>
                                                    <span className="text-xs text-gray-500">Kabuuang Laro: </span>
                                                    <span className="text-base font-extrabold text-gray-800">{plays}</span>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        onClick={() => { setSelectedStudent(s); setActiveTab('progress'); }}
                                                        className="rounded-lg px-3 py-1.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-100"
                                                    >
                                                        📊 Tingnan
                                                    </button>
                                                    {isDeleting ? (
                                                        <>
                                                            <button
                                                                onClick={() => handleRemoveStudentFromClass(sid)}
                                                                className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-600"
                                                            >
                                                                Kumpirmahin
                                                            </button>
                                                            <button
                                                                onClick={() => setShowDeleteId(null)}
                                                                className="rounded-lg px-3 py-1.5 text-xs font-bold text-gray-500 transition-colors hover:bg-gray-100"
                                                            >
                                                                Kanselahin
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            onClick={() => setShowDeleteId(sid)}
                                                            className="rounded-lg px-3 py-1.5 text-xs font-bold text-red-500 transition-colors hover:bg-red-50"
                                                        >
                                                            🚪 Alisin sa klase
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="hidden overflow-x-auto rounded-3xl bg-white shadow md:block">
                                    <table className="w-full min-w-[760px]">
                                        <thead>
                                            <tr style={{ background: '#EFF6FF' }}>
                                                {['#', 'Pangalan', 'Username', 'Katayuan', 'Kabuuang Laro', 'Mga Aksyon'].map((h) => (
                                                    <th key={h} className="px-5 py-4 text-left text-sm font-bold text-blue-700">{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStudents.map((s, i) => {
                                                const sid = s._id || s.id;
                                                const plays = getStudentTotalPlays(progress, sid);
                                                const level = getActivityLevel(plays);
                                                const isDeleting = showDeleteId === sid;
                                                return (
                                                    <tr key={sid} className="border-t border-blue-50 transition-colors hover:bg-blue-50/50">
                                                        <td className="px-5 py-4 text-sm font-bold text-gray-400">{i + 1}</td>
                                                        <td className="px-5 py-4 font-bold text-gray-800">👤 {s.name}</td>
                                                        <td className="px-5 py-4 text-sm font-mono text-gray-500">{s.username}</td>
                                                        <td className="px-5 py-4">
                                                            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: level.bg, color: level.color }}>
                                                                {level.label}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <span className="font-extrabold text-gray-800">{plays}</span>
                                                            <span className="ml-1 text-xs text-gray-400">laro</span>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => { setSelectedStudent(s); setActiveTab('progress'); }}
                                                                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-100"
                                                                >
                                                                    📊 Tingnan
                                                                </button>
                                                                {isDeleting ? (
                                                                    <>
                                                                        <button
                                                                            onClick={() => handleRemoveStudentFromClass(sid)}
                                                                            className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-600"
                                                                        >
                                                                            Kumpirmahin
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setShowDeleteId(null)}
                                                                            className="rounded-lg px-3 py-1.5 text-xs font-bold text-gray-500 transition-colors hover:bg-gray-100"
                                                                        >
                                                                            Kanselahin
                                                                        </button>
                                                                    </>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => setShowDeleteId(sid)}
                                                                        className="rounded-lg px-3 py-1.5 text-xs font-bold text-red-500 transition-colors hover:bg-red-50"
                                                                    >
                                                                        🚪 Alisin sa klase
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}

                        {/* Legend */}
                        {students.length > 0 && (
                            <div className="mt-4 flex gap-3 flex-wrap">
                                {[
                                    { label: '🌟 Bituin na Estudyante', color: '#B45309', bg: '#FEF3C7', desc: '15+ laro' },
                                    { label: '📈 Umuunlad',            color: '#1D4ED8', bg: '#DBEAFE', desc: '8–14 laro' },
                                    { label: '🔵 Nagsimula',           color: '#065F46', bg: '#D1FAE5', desc: '2–7 laro' },
                                    { label: '⚠️ Kailangang Maglaro',  color: '#DC2626', bg: '#FEE2E2', desc: '0–1 laro' },
                                ].map((l) => (
                                    <span key={l.label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: l.bg, color: l.color }}>
                                        {l.label} <span className="font-normal opacity-70">({l.desc})</span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ════════════════════════════════
                    TAB: PROGRESS
                ════════════════════════════════ */}
                {activeTab === 'progress' && (
                    <div>
                        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className="text-2xl font-extrabold mb-1" style={{ color: '#1E40AF' }}>📊 Progreso ng Estudyante</h2>
                                <p className="text-gray-400 text-sm">Subaybayan ang progreso ng bawat estudyante sa mga laro.</p>
                            </div>
                            <button
                                onClick={exportProgressToExcel}
                                disabled={!students.length}
                                className="w-full rounded-2xl px-5 py-2.5 text-sm font-bold text-white transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', boxShadow: '0 4px 0 #1E3A8A' }}
                            >
                                📥 I-export ang Progreso sa Excel
                            </button>
                        </div>

                        {students.length === 0 ? (
                            <div className="text-center py-20 bg-white rounded-3xl shadow">
                                <div className="text-6xl mb-4">📊</div>
                                <p className="text-gray-500 text-lg">Magdagdag muna ng estudyante para makita ang progreso.</p>
                            </div>
                        ) : (
                            <>
                                {/* Class game summary */}
                                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                                    {Object.entries(GAME_LABELS).map(([key, meta]) => {
                                        const total = students.reduce((sum, s) => sum + ((progress[s._id || s.id]?.[key]?.plays) || 0), 0);
                                        const avg   = students.length ? (total / students.length).toFixed(1) : 0;
                                        return (
                                            <div key={key} className="bg-white rounded-2xl p-4 text-center shadow-sm" style={{ border: `2px solid ${meta.color}25` }}>
                                                <div className="text-3xl mb-1">{meta.emoji}</div>
                                                <div className="text-xs font-bold text-gray-500 mb-1">{meta.label}</div>
                                                <div className="text-3xl font-extrabold" style={{ color: meta.color }}>{total}</div>
                                                <div className="text-xs text-gray-400">kabuuan · {avg} avg/estudyante</div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Student picker */}
                                <div className="mb-4 rounded-2xl bg-white p-3 shadow-sm" style={{ border: '2px solid #BFDBFE' }}>
                                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-blue-700" htmlFor="progress-student-search">
                                        Hanapin ang Estudyante
                                    </label>
                                    <input
                                        id="progress-student-search"
                                        type="search"
                                        value={studentSearch}
                                        onChange={(e) => setStudentSearch(e.target.value)}
                                        placeholder="I-search ang pangalan o username"
                                        className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                                        style={{ border: '2px solid #93C5FD' }}
                                    />
                                </div>
                                <p className="text-sm font-bold text-gray-500 mb-3">Pumili ng estudyante para makita ang detalye:</p>
                                <div className="flex gap-2 flex-wrap mb-6">
                                    {filteredStudents.map((s) => {
                                        const sid = s._id || s.id;
                                        const isSelected = (selectedStudent?._id || selectedStudent?.id) === sid;
                                        return (
                                            <button
                                                key={sid}
                                                onClick={() => {
                                                    setSelectedStudent((prev) => {
                                                        const prevId = prev?._id || prev?.id;
                                                        return prevId === sid ? null : s;
                                                    });
                                                }}
                                                className="px-4 py-2 rounded-2xl font-semibold text-sm transition-all hover:scale-105"
                                                style={{
                                                    background: isSelected ? '#2563EB' : '#fff',
                                                    color:      isSelected ? '#fff' : '#2563EB',
                                                    border: '2px solid #2563EB',
                                                    boxShadow:  isSelected ? '0 3px 0 #1E3A8A' : 'none',
                                                }}
                                            >
                                                👤 {s.name}
                                            </button>
                                        );
                                    })}
                                </div>

                                {selectedStudent ? (
                                    <>
                                        {/* Student header card */}
                                        {(() => {
                                            const sid    = selectedStudent._id || selectedStudent.id;
                                            const plays  = getStudentTotalPlays(progress, sid);
                                            const score  = getOverallScore(progress, sid);
                                            const level  = getActivityLevel(plays);
                                            return (
                                                <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center" style={{ border: '2px solid #BFDBFE' }}>
                                                    <div className="text-5xl">👤</div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="font-extrabold text-xl text-gray-800">{selectedStudent.name}</h3>
                                                    </div>
                                                    <div className="flex flex-col gap-2 sm:items-end">
                                                        <span className="px-4 py-1.5 rounded-full text-sm font-extrabold" style={{ background: level.bg, color: level.color }}>
                                                            {level.label}
                                                        </span>
                                                        <p className="text-gray-400 text-xs">{plays} kabuuang laro · {score}% kabuuan</p>
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* Per-game cards */}
                                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-5">
                                            {Object.entries(GAME_LABELS).map(([key, meta]) => {
                                                const prog = studentProgress[key] || {};
                                                const activityPct = Math.min((prog.plays || 0) * 10, 100);
                                                let scorePct = 0;
                                                if (prog.bestScore !== undefined) {
                                                    scorePct = meta.lowerBetter
                                                        ? Math.max(0, Math.min(100, Math.round(((30 - prog.bestScore) / 24) * 100)))
                                                        : Math.round((prog.bestScore / meta.maxScore) * 100);
                                                }
                                                return (
                                                    <div key={key} className="bg-white rounded-3xl shadow-md p-6" style={{ borderTop: `5px solid ${meta.color}`, border: `2px solid ${meta.color}20` }}>
                                                        <div className="text-4xl mb-2">{meta.emoji}</div>
                                                        <h3 className="font-extrabold text-lg mb-4" style={{ color: meta.color }}>{meta.label}</h3>
                                                        <div className="space-y-2 text-sm mb-5">
                                                            {[
                                                                ['Dami ng Laro', prog.plays || 0, 'text-gray-800'],
                                                                ['Pinakamahusay', prog.bestScore !== undefined ? `${prog.bestScore} ${meta.scoreSuffix}` : '—', meta.lowerBetter ? 'text-purple-600' : 'text-green-600'],
                                                                ['Huling Laro',  prog.lastPlayed || '—', 'text-gray-600'],
                                                            ].map(([label, val, cls]) => (
                                                                <div key={label} className="flex justify-between">
                                                                    <span className="text-gray-400">{label}</span>
                                                                    <span className={`font-bold ${cls}`}>{val}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <p className="text-xs text-gray-400 mb-1">Aktibidad ({prog.plays || 0} laro)</p>
                                                        <div className="h-2.5 rounded-full mb-3" style={{ background: '#F1F5F9' }}>
                                                            <div className="h-2.5 rounded-full transition-all" style={{ background: meta.color, width: `${activityPct}%` }} />
                                                        </div>
                                                        {prog.bestScore !== undefined && (
                                                            <>
                                                                <p className="text-xs text-gray-400 mb-1">Pinakamahusay ({scorePct}%)</p>
                                                                <div className="h-2.5 rounded-full" style={{ background: '#F1F5F9' }}>
                                                                    <div className="h-2.5 rounded-full transition-all" style={{ background: '#16A34A', width: `${scorePct}%` }} />
                                                                </div>
                                                            </>
                                                        )}
                                                        {!prog.plays && <p className="text-xs text-gray-400 mt-3">Hindi pa nagsisimula</p>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center py-16 bg-white rounded-3xl shadow">
                                        <div className="text-5xl mb-4">☝️</div>
                                        <p className="text-gray-400 text-lg">Pumili ng estudyante sa itaas para makita ang progreso.</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* ════════════════════════════════
                    TAB: LEADERBOARD
                ════════════════════════════════ */}
                {activeTab === 'leaderboard' && (
                    <div>
                        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-2xl font-extrabold mb-1" style={{ color: '#1E40AF' }}>🏆 Talaan ng Ranggo ng Klase</h2>
                                <p className="text-gray-400 text-sm">Batay sa kabuuang laro at kabuuang marka.</p>
                            </div>
                            <span className="inline-flex items-center gap-2 self-start rounded-full px-3 py-1 text-xs font-bold sm:self-auto" style={{ background: '#DBEAFE', color: '#1D4ED8' }}>
                                <span style={{ width: 8, height: 8, borderRadius: 999, background: '#16A34A' }} />
                                Live na sync: {lastRealtimeSync ? lastRealtimeSync.toLocaleTimeString() : 'Naghihintay...'}
                            </span>
                        </div>

                        {students.length === 0 ? (
                            <div className="text-center py-20 bg-white rounded-3xl shadow">
                                <div className="text-6xl mb-4">🏆</div>
                                <p className="text-gray-500">Wala pang naidagdag na estudyante.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {leaderboard.map((s, i) => {
                                    const level    = getActivityLevel(s.plays);
                                    const rankIcon = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
                                    const topStyle = i === 0
                                        ? {
                                            border: '2px solid #F59E0B',
                                            background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)',
                                            boxShadow: '0 8px 20px rgba(245, 158, 11, 0.28)',
                                            badgeBg: '#F59E0B',
                                            badgeText: 'RANGGO 1',
                                        }
                                        : i === 1
                                            ? {
                                                border: '2px solid #94A3B8',
                                                background: 'linear-gradient(135deg, #F8FAFC, #E2E8F0)',
                                                boxShadow: '0 8px 20px rgba(100, 116, 139, 0.22)',
                                                badgeBg: '#64748B',
                                                badgeText: 'RANGGO 2',
                                            }
                                            : i === 2
                                                ? {
                                                    border: '2px solid #EA580C',
                                                    background: 'linear-gradient(135deg, #FFF7ED, #FFEDD5)',
                                                    boxShadow: '0 8px 20px rgba(234, 88, 12, 0.22)',
                                                    badgeBg: '#EA580C',
                                                    badgeText: 'RANGGO 3',
                                                }
                                                : null;
                                    return (
                                        <div
                                            key={s._id || s.id}
                                            className="flex flex-col gap-4 rounded-2xl bg-white px-4 py-4 shadow-sm sm:px-6 lg:flex-row lg:items-center"
                                            style={{
                                                border: topStyle ? topStyle.border : '2px solid #EFF6FF',
                                                background: topStyle ? topStyle.background : '#fff',
                                                boxShadow: topStyle ? topStyle.boxShadow : undefined,
                                            }}
                                        >
                                            <div className="text-3xl w-10 text-center font-extrabold text-gray-400">
                                                {rankIcon ?? <span className="text-lg">{i + 1}</span>}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-extrabold text-gray-800">{s.name}</p>
                                                    {topStyle && (
                                                        <span
                                                            className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                                                            style={{ background: topStyle.badgeBg }}
                                                        >
                                                            {topStyle.badgeText}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-gray-400 font-mono text-xs">@{s.username}</p>
                                            </div>

                                            {/* Per-game mini plays */}
                                            <div className="grid w-full grid-cols-5 gap-2 sm:w-auto sm:flex sm:gap-3">
                                                {Object.entries(GAME_LABELS).map(([key, meta]) => {
                                                    const plays = progress[s._id || s.id]?.[key]?.plays || 0;
                                                    return (
                                                        <div key={key} className="text-center" title={meta.label}>
                                                            <div className="text-lg">{meta.emoji}</div>
                                                            <div className="text-xs font-bold" style={{ color: meta.color }}>{plays}</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-start">
                                                <div className="text-center min-w-[50px]">
                                                    <p className="text-xs text-gray-400">Laro</p>
                                                    <p className="font-extrabold text-xl text-gray-800">{s.plays}</p>
                                                </div>
                                                <div className="text-center min-w-[55px]">
                                                    <p className="text-xs text-gray-400">Marka</p>
                                                    <p className="font-extrabold text-xl" style={{ color: '#2563EB' }}>{s.score}%</p>
                                                </div>
                                                <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: level.bg, color: level.color }}>
                                                    {level.label}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Motivational note */}
                        {students.length > 0 && (
                            <div className="mt-6 p-5 rounded-2xl" style={{ background: '#EFF6FF', border: '2px solid #BFDBFE' }}>
                                <p className="text-blue-700 text-sm font-semibold">
                                    🎉 <strong>Tip:</strong> I-print ang talaan at ilagay sa klase! Ang pagkilala sa 🌟 Bituin na Estudyante ay nakakaengganyo sa lahat.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* ════════════════════════════════
                    TAB: CURRICULUM
                ════════════════════════════════ */}
                {activeTab === 'curriculum' && (
                    <div>
                        <h2 className="text-2xl font-extrabold mb-1" style={{ color: '#1E40AF' }}>📋 Gabay sa Kurikulum ng Baitang 1</h2>
                        <p className="text-gray-400 text-sm mb-6">Ang bawat laro ay nakaayon sa mga kakayahan sa pagkatuto ng DepEd Baitang 1.</p>

                        <div className="space-y-4 mb-8">
                            {CURRICULUM.map((item, i) => (
                                <div
                                    key={i}
                                    className="bg-white rounded-3xl shadow-sm p-6"
                                    style={{ border: `2px solid ${item.color}20`, borderLeft: `5px solid ${item.color}` }}
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                                        <div className="text-4xl">{item.game.split(' ')[0]}</div>
                                        <div className="flex-1">
                                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                                <h3 className="font-extrabold text-lg" style={{ color: item.color }}>{item.game}</h3>
                                                <span className="px-3 py-0.5 rounded-full text-xs font-bold" style={{ background: `${item.color}15`, color: item.color }}>
                                                    {item.strand}
                                                </span>
                                            </div>
                                            <p className="font-bold text-gray-700 text-sm mb-1">📌 {item.competency}</p>
                                            <p className="text-gray-500 text-sm mb-2">{item.desc}</p>
                                            <p className="text-xs font-semibold" style={{ color: item.color }}>💡 {item.tip}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Weekly learning plan */}
                        <div className="bg-white rounded-3xl shadow-sm p-6 mb-4" style={{ border: '2px solid #BFDBFE' }}>
                            <h3 className="font-extrabold text-lg mb-4" style={{ color: '#1E40AF' }}>📅 Inirerekomendang Lingguhang Plano</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {[
                                    { day: 'Lunes at Martes', game: '🔤 Tunog ng Letra', desc: 'Simulan ang linggo sa tunog — sanayin muna ang pandinig bago ang pagsulat.', color: '#059669' },
                                    { day: 'Miyerkules at Huwebes', game: '✏️ Larong Baybay', desc: 'Sa gitna ng linggo ang pagbuo ng salita — ulitin ang mga tunog na natutuhan.', color: '#D97706' },
                                    { day: 'Biyernes', game: '🃏 Tugmahan sa Memorya', desc: 'Tapusin ang linggo sa masayang pagrepaso — itugma ang salita at larawan.', color: '#7C3AED' },
                                ].map((plan) => (
                                    <div key={plan.day} className="rounded-2xl p-4" style={{ background: `${plan.color}08`, border: `2px solid ${plan.color}25` }}>
                                        <p className="text-xs font-bold mb-2" style={{ color: plan.color }}>{plan.day}</p>
                                        <p className="font-extrabold text-sm text-gray-800 mb-1">{plan.game}</p>
                                        <p className="text-xs text-gray-500">{plan.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Teaching tips */}
                        <div className="rounded-3xl p-6" style={{ background: '#FEF9C3', border: '2px solid #FDE047' }}>
                            <h3 className="font-extrabold text-lg mb-3" style={{ color: '#854D0E' }}>💡 Mga Tip sa Pagtuturo (Baitang 1)</h3>
                            <ul className="space-y-2 text-sm text-gray-700">
                                <li>✅ Hikayatin ang mga bata na maglaro ng bawat laro nang <strong>3–5 beses kada linggo</strong> para sa mas magandang resulta.</li>
                                <li>✅ Ang may <strong>⚠️ Kailangang Maglaro</strong> ay maaaring kailangan ng mas malapit na gabay o access sa device.</li>
                                <li>✅ Gamitin ang <strong>🏆 Talaan ng Ranggo</strong> — ang pagkilala sa 🌟 Bituin na Estudyante ay nakakaengganyo sa klase.</li>
                                <li>✅ <strong>Tunog ng Letra</strong> ang pinakamainam na panimula — unahin bago ang Larong Baybay o Tugmahan sa Memorya.</li>
                                <li>✅ Panatilihing <strong>maikli at simple</strong> ang password (hal. <code className="bg-yellow-100 px-1 rounded">abc123</code>) para madaling maalala.</li>
                            </ul>
                        </div>

                    </div>
                )}
            </div>

            {/* ── Mobile Bottom Tabs ── */}
            <div
                className="fixed bottom-3 left-1/2 z-40 flex w-[calc(100%-1rem)] max-w-md -translate-x-1/2 items-center gap-1 rounded-3xl border border-blue-100 bg-white/95 p-2 shadow-xl backdrop-blur sm:hidden"
                style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}
            >
                {TABS.map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className="flex flex-1 flex-col items-center justify-center rounded-2xl px-1 py-2 text-[11px] font-bold transition-all"
                        style={{
                            background: activeTab === tab.key ? '#2563EB' : 'transparent',
                            color: activeTab === tab.key ? '#fff' : '#2563EB',
                        }}
                    >
                        <span className="text-base leading-none">{tab.icon}</span>
                        <span className="mt-1 leading-none">{tab.mobileLabel}</span>
                    </button>
                ))}
            </div>

            {/* ── Add Student Modal ── */}
            {showAddModal && (
                <div
                    className="fixed inset-0 flex items-center justify-center z-50"
                    style={{ background: 'rgba(0,0,0,0.55)' }}
                    onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
                >
                    <div className="mx-4 w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8" style={{ border: '3px solid #2563EB' }}>
                        <h2 className="text-2xl font-extrabold mb-1" style={{ color: '#1E40AF' }}>👩‍🎓 Magdagdag ng Bagong Estudyante</h2>
                        <p className="text-gray-400 text-sm mb-6">Gumawa ng isang estudyante o mag-import ng marami mula sa Excel.</p>

                        {modalError && (
                            <div className="mb-4 p-3 rounded-xl text-sm font-semibold" style={{ background: '#FEE2E2', color: '#DC2626' }}>
                                ⚠️ {modalError}
                            </div>
                        )}

                        <div className="space-y-4">
                            <InputField
                                label="Buong Pangalan"
                                value={newStudent.name}
                                onChange={(e) => setNewStudent((p) => ({ ...p, name: e.target.value }))}
                                placeholder="e.g. Juan Dela Cruz"
                            />
                            <InputField
                                label="Username"
                                value={newStudent.username}
                                onChange={(e) => setNewStudent((p) => ({ ...p, username: e.target.value.replace(/[^A-Za-z0-9._-]/g, '') }))}
                                placeholder="hal. juan001 (walang space)"
                            />
                            <InputField
                                label="Password"
                                value={newStudent.password}
                                onChange={(e) => setNewStudent((p) => ({ ...p, password: e.target.value }))}
                                placeholder="hal. abc123 (simple para sa Grade 1)"
                                type={showNewStudentPassword ? 'text' : 'password'}
                            />
                            <InputField
                                label="Confirm Password"
                                value={newStudentConfirmPassword}
                                onChange={(e) => setNewStudentConfirmPassword(e.target.value)}
                                placeholder="Ulitin ang password"
                                type={showNewStudentPassword ? 'text' : 'password'}
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewStudentPassword((v) => !v)}
                                className="rounded-xl px-4 py-2 text-sm font-bold text-blue-700"
                                style={{ border: '2px solid #BFDBFE', background: '#EFF6FF' }}
                            >
                                {showNewStudentPassword ? 'Itago ang Password' : 'Ipakita ang Password'}
                            </button>
                            <p className="text-xs font-semibold text-gray-500">
                                Username: letra, numero, tuldok, underscore, o dash lang. Bawal ang emoji at ibang simbolo.
                            </p>
                        </div>

                        <div className="my-6 border-t border-blue-100 pt-6">
                            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <h3 className="text-sm font-extrabold" style={{ color: '#1E40AF' }}>📥 Maramihang Import mula sa File</h3>
                                <button
                                    onClick={downloadImportTemplate}
                                    type="button"
                                    className="rounded-xl px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50"
                                    style={{ border: '2px solid #BFDBFE' }}
                                >
                                    ⬇️ I-download ang Excel Template
                                </button>
                            </div>

                            <label
                                htmlFor="student-import-file"
                                className="mb-2 block text-xs font-semibold text-gray-500"
                            >
                                I-upload ang .csv, .xls, o .xlsx
                            </label>
                            <input
                                id="student-import-file"
                                type="file"
                                accept=".csv,.xls,.xlsx"
                                onChange={handleImportFileChange}
                                disabled={modalLoading}
                                className="w-full rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-blue-700"
                            />

                            {importFileName && (
                                <p className="mt-2 text-xs text-gray-500">
                                    Napili: <span className="font-bold text-gray-700">{importFileName}</span> · {importRows.length} hanay na handa
                                </p>
                            )}

                            <button
                                onClick={handleImportStudents}
                                disabled={modalLoading || !importRows.length}
                                className="mt-3 w-full rounded-2xl py-3 font-bold text-white transition-all hover:scale-[1.01] disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', boxShadow: '0 4px 0 #1E3A8A' }}
                            >
                                {modalLoading ? '⏳ Nag-i-import...' : '📚 I-import ang mga Estudyante'}
                            </button>
                        </div>

                        {importSummary && (
                            <div className="mb-4 rounded-xl p-3" style={{ background: '#ECFDF5', border: '2px solid #86EFAC' }}>
                                <p className="text-sm font-extrabold text-green-700">✅ {importSummary.message}</p>
                                {importSummary.summary && (
                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-green-800">
                                        {Object.entries(importSummary.summary).map(([key, value]) => (
                                            <span key={key} className="rounded-full bg-green-100 px-2 py-0.5 font-semibold">
                                                {key}: {String(value)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {!!importSummary.skipped?.length && (
                                    <p className="mt-2 text-xs text-yellow-700">
                                        Nilaktawan ang {importSummary.skipped.length} hanay dahil may error sa data.
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="flex-1 py-3 rounded-2xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                            >
                                Kanselahin
                            </button>
                            <button
                                onClick={handleAddStudent}
                                disabled={modalLoading}
                                className="flex-1 py-3 rounded-2xl font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)', boxShadow: '0 4px 0 #14532D' }}
                            >
                                {modalLoading ? '⏳ Idinadagdag...' : '✅ Idagdag ang Estudyante'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Link Student To Class Modal ── */}
            {showLinkModal && (
                <div
                    className="fixed inset-0 flex items-center justify-center z-50"
                    style={{ background: 'rgba(0,0,0,0.55)' }}
                    onClick={(e) => e.target === e.currentTarget && setShowLinkModal(false)}
                >
                    <div className="mx-4 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8" style={{ border: '3px solid #0EA5E9' }}>
                        <h2 className="text-2xl font-extrabold mb-1" style={{ color: '#0369A1' }}>🔗 Idagdag ang Estudyante sa Klase</h2>
                        <p className="text-gray-500 text-sm mb-6">Gamitin ang checkbox o mag-import ng username mula sa Excel/CSV para mabilis na i-link ang account.</p>

                        {linkError && (
                            <div className="mb-4 rounded-xl p-3 text-sm font-semibold" style={{ background: '#FEE2E2', color: '#DC2626' }}>
                                ⚠️ {linkError}
                            </div>
                        )}

                        {linkSuccess && (
                            <div className="mb-4 rounded-xl p-3 text-sm font-semibold" style={{ background: '#ECFDF5', color: '#15803D', border: '2px solid #86EFAC' }}>
                                ✅ {linkSuccess}
                            </div>
                        )}

                        {linkImportSummary && (
                            <div className="mb-4 rounded-xl p-3" style={{ background: '#F8FAFC', border: '2px solid #BFDBFE' }}>
                                <p className="text-sm font-extrabold text-sky-800">📌 Buod ng pag-link</p>

                                {linkImportSummary.summary && (
                                    <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-sky-900">
                                        {Object.entries(linkImportSummary.summary).map(([key, value]) => (
                                            <span key={key} className="rounded-full bg-sky-100 px-2 py-0.5 font-semibold">
                                                {key}: {String(value)}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {linkMissingAccounts.length > 0 && (
                                    <div className="mt-3 rounded-lg p-3" style={{ background: '#FEF3C7', border: '1px solid #FCD34D' }}>
                                        <p className="text-xs font-bold text-amber-800">
                                            ⚠️ May hindi na-add dahil walang existing account. Paki-check ang usernames na ito:
                                        </p>
                                        <div className="mt-2 max-h-28 overflow-y-auto rounded-md bg-white/70 p-2">
                                            <ul className="space-y-1 text-xs text-amber-900">
                                                {linkMissingAccounts.map((item, index) => {
                                                    const label = item.username || item.studentId || '(hindi kilalang username)';
                                                    return (
                                                        <li key={`${label}-${index}`} className="font-semibold">
                                                            @{label}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <label className="block text-sm font-bold" style={{ color: '#1E40AF' }}>Mga Kasalukuyang Estudyante</label>
                                <span className="text-xs font-semibold text-gray-500">Napili: {linkStudentIds.length}</span>
                            </div>

                            <div className="mb-2 flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleSelectAllLinkStudents}
                                    disabled={availableLoading || linkModalLoading || availableStudents.length === 0}
                                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-sky-700 disabled:opacity-60"
                                    style={{ border: '2px solid #BAE6FD', background: '#F0F9FF' }}
                                >
                                    Piliin Lahat
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClearLinkStudents}
                                    disabled={linkModalLoading || linkStudentIds.length === 0}
                                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600 disabled:opacity-60"
                                    style={{ border: '2px solid #E5E7EB', background: '#F9FAFB' }}
                                >
                                    I-clear
                                </button>
                            </div>

                            <div
                                className="max-h-64 overflow-y-auto rounded-xl px-3 py-2"
                                style={{ border: '2px solid #93C5FD', background: '#F8FAFC' }}
                            >
                                {availableLoading && (
                                    <p className="py-2 text-sm text-gray-500">Naglo-load ng mga estudyante...</p>
                                )}

                                {!availableLoading && availableStudents.length > 0 && (
                                    <div className="space-y-2">
                                        {availableStudents.map((student) => {
                                            const sid = String(student._id || student.id);
                                            const checked = linkStudentIds.includes(sid);
                                            return (
                                                <label key={sid} className="flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm hover:bg-sky-50">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => toggleLinkStudentSelection(sid)}
                                                        disabled={linkModalLoading}
                                                    />
                                                    <span className="font-semibold text-gray-800">{student.name}</span>
                                                    <span className="text-xs text-gray-500">@{student.username}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}

                                {!availableLoading && availableStudents.length === 0 && (
                                    <p className="py-2 text-sm text-gray-500">Walang available na estudyante.</p>
                                )}
                            </div>

                            {!availableLoading && availableStudents.length === 0 && (
                                <p className="mt-2 text-xs text-gray-500">
                                    Lahat ng kasalukuyang estudyante ay naka-assign na sa klase. Hintayin mag-sign up ang estudyante o gumawa ng bagong account sa Magdagdag ng Estudyante.
                                </p>
                            )}
                        </div>

                        <div className="mt-5 border-t border-sky-100 pt-5">
                            <label htmlFor="link-student-import-file" className="mb-2 block text-sm font-bold" style={{ color: '#1E40AF' }}>
                                📥 I-import ang mga Username mula sa File
                            </label>
                            <p className="mb-2 text-xs text-gray-500">
                                Puwede kahit may ibang columns sa file. Basta may username column/value, ia-add namin siya sa class kung may existing account.
                            </p>
                            <input
                                id="link-student-import-file"
                                type="file"
                                accept=".csv,.xls,.xlsx"
                                onChange={handleLinkImportFileChange}
                                disabled={linkModalLoading}
                                className="w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-600 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-sky-700"
                            />

                            {linkImportFileName && (
                                <p className="mt-2 text-xs text-gray-500">
                                    Napili: <span className="font-bold text-gray-700">{linkImportFileName}</span> · {linkImportRows.length} natatanging username na handa
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={handleImportLinkStudentsToClass}
                                disabled={linkModalLoading || !linkImportRows.length}
                                className="mt-3 w-full rounded-2xl py-3 font-bold text-white transition-all hover:scale-[1.01] disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', boxShadow: '0 4px 0 #0C4A6E' }}
                            >
                                {linkModalLoading ? '⏳ Inililink...' : '📎 I-import at idagdag gamit ang Username'}
                            </button>
                        </div>

                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                            <button
                                onClick={() => setShowLinkModal(false)}
                                className="flex-1 py-3 rounded-2xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                            >
                                Isara
                            </button>
                            <button
                                onClick={handleLinkStudentToClass}
                                disabled={linkModalLoading || availableLoading || !linkStudentIds.length}
                                className="flex-1 py-3 rounded-2xl font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-60"
                                style={{ background: 'linear-gradient(135deg, #0EA5E9, #0369A1)', boxShadow: '0 4px 0 #0C4A6E' }}
                            >
                                {linkModalLoading ? '⏳ Inililink...' : '➕ Idagdag sa Klase ang Napili'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeacherDashboard;
