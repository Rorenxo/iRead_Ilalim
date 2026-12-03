import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Brain, SpellCheck, Volume2, Calculator, Music, Layers, Pencil, Smile, Trophy, X, Gamepad2, Star, Crown, Medal, LogOut, Play,
} from 'lucide-react';
import './studentdashboard.scss';
import { api } from '../../utils/api';
import studentCharacterImg from '../../assets/bata.png';
import bg from '../../assets/bgilalim.jpg';
import tugmaanCardBg from '../../assets/Cards/tugmahan.jpg';
import baybayBg from '../../assets/Cards/baybay.jpg';

const GAMES = [
    {
        id: 'memory-match',
        title: 'Tugmahan sa Memorya',
        Icon: Brain,
        path: '/games/memory-match',
        color: 'linear-gradient(135deg, #7C3AED, #5B21B6)',
        shadow: '#3B0764',
        border: '#A78BFA',
        progressKey: 'memoryMatch',
        progressType: 'attempts',
        progressGoal: 10,
    },
    {
        id: 'spelling',
        title: 'Larong Baybay',
        Icon: SpellCheck,
        path: '/games/spelling',
        color: 'linear-gradient(135deg, #FF9500, #FF6B00)',
        shadow: '#CC5000',
        border: '#FFB347',
        progressKey: 'spelling',
        progressType: 'score',
        maxScore: 8,
    },
    {
        id: 'letter-sounds',
        title: 'Tunog ng Letra',
        Icon: Volume2,
        path: '/games/letter-sounds',
        color: 'linear-gradient(135deg, #16A34A, #15803D)',
        shadow: '#14532D',
        border: '#4ADE80',
        progressKey: 'letterSounds',
        progressType: 'score',
        maxScore: 10,
    },
    {
        id: 'number-counting',
        title: 'Bilang at Suriin',
        Icon: Calculator,
        path: '/games/number-counting',
        color: 'linear-gradient(135deg, #f59e0b, #d97706)',
        shadow: '#b45309',
        border: '#fde68a',
        progressKey: 'numberCounting',
        progressType: 'score',
        maxScore: 10,
    },
    {
        id: 'trace-it',
        title: 'I-trace!',
        Icon: Pencil,
        path: '/games/trace-it',
        color: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
        shadow: '#1e3a8a',
        border: '#93c5fd',
        progressKey: 'traceIt',
        progressType: 'attempts',
        progressGoal: 10,
    },
    {
        id: 'flash-cards',
        title: 'Mga Flash Card',
        Icon: Layers,
        path: '/games/flash-cards',
        color: 'linear-gradient(135deg, #ff5e3a, #ea580c)',
        shadow: '#c2410c',
        border: '#fdba74',
        progressKey: 'flashCard',
        progressType: 'attempts',
        progressGoal: 10,
    },
    {
        id: 'rhyme-time',
        title: 'Tugmang Salita',
        Icon: Music,
        path: '/games/rhyme-time',
        color: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
        shadow: '#5b21b6',
        border: '#c4b5fd',
        progressKey: 'rhymeTime',
        progressType: 'score',
        maxScore: 10,
    },
];

function getTotalPlaysFromProgress(studentProgress = {}) {
    return (studentProgress.memoryMatch?.plays || 0)
        + (studentProgress.spelling?.plays || 0)
        + (studentProgress.letterSounds?.plays || 0)
        + (studentProgress.numberCounting?.plays || 0)
        + (studentProgress.rhymeTime?.plays || 0)
        + (studentProgress.flashCard?.plays || 0)
        + (studentProgress.traceIt?.plays || 0);
}

function getOverallScoreFromProgress(studentProgress = {}) {
    let score = 0;
    let parts = 0;

    if (studentProgress.spelling?.bestScore !== undefined) {
        score += (studentProgress.spelling.bestScore / 8) * 100;
        parts += 1;
    }
    if (studentProgress.letterSounds?.bestScore !== undefined) {
        score += (studentProgress.letterSounds.bestScore / 10) * 100;
        parts += 1;
    }
    if (studentProgress.numberCounting?.bestScore !== undefined) {
        score += (studentProgress.numberCounting.bestScore / 10) * 100;
        parts += 1;
    }
    if (studentProgress.rhymeTime?.bestScore !== undefined) {
        score += (studentProgress.rhymeTime.bestScore / 10) * 100;
        parts += 1;
    }

    if (parts === 0) return 0;
    return Math.min(100, Math.round(score / parts));
}

const StudentDashboard = () => {
    const navigate = useNavigate();
    const [session] = useState(() =>
        JSON.parse(localStorage.getItem('la_current_session') || 'null')
    );
    const [allProgress, setAllProgress] = useState(() => JSON.parse(localStorage.getItem('la_progress') || '{}'));
    const [classmates, setClassmates] = useState([]);
    const [classroom, setClassroom] = useState(null);
    const [gameLevelCounts, setGameLevelCounts] = useState({});
    const [leaderboardError, setLeaderboardError] = useState('');
    const [showLeaderboard, setShowLeaderboard] = useState(false);

    const currentProgress = session?.id ? (allProgress[session.id] || {}) : {};

    useEffect(() => {
        const syncLocalProgressState = () => {
            try {
                setAllProgress(JSON.parse(localStorage.getItem('la_progress') || '{}'));
            } catch {
                setAllProgress({});
            }
        };

        window.addEventListener('storage', syncLocalProgressState);
        window.addEventListener('la_progress_updated', syncLocalProgressState);

        return () => {
            window.removeEventListener('storage', syncLocalProgressState);
            window.removeEventListener('la_progress_updated', syncLocalProgressState);
        };
    }, []);

    useEffect(() => {
        if (!session || session.type !== 'student') {
            navigate('/student/login');
            return;
        }

        let active = true;

        api.getStudentClassmates()
            .then((data) => {
                if (!active) return;
                const studentsList = Array.isArray(data.students) ? data.students : [];
                setClassmates(studentsList);
                setClassroom(data.classroom || null);

                setAllProgress((prev) => {
                    const merged = { ...prev };
                    studentsList.forEach((student) => {
                        const sid = student.id || student._id;
                        if (!sid) return;
                        if (student.progress && typeof student.progress === 'object') {
                            merged[String(sid)] = { ...(merged[String(sid)] || {}), ...student.progress };
                        }
                    });
                    localStorage.setItem('la_progress', JSON.stringify(merged));
                    return merged;
                });

                setLeaderboardError('');
            })
            .catch(() => {
                if (!active) return;
                setClassmates([
                    {
                        id: session.id,
                        name: session.name || 'Ikaw',
                        username: session.username || 'ikaw',
                    },
                ]);
                setClassroom(null);
                setLeaderboardError('Ipinapakita lang ang available na data ng talaan ng ranggo.');
            });

        return () => {
            active = false;
        };
    }, [session, navigate]);

    useEffect(() => {
        if (!session || session.type !== 'student') return;

        let active = true;

        Promise.all(
            GAMES.map((game) =>
                api.getPublicGameLevels(game.id)
                    .then((levels) => [game.id, Array.isArray(levels) ? levels.length : 0])
                    .catch(() => [game.id, 0])
            )
        ).then((entries) => {
            if (!active) return;
            setGameLevelCounts(Object.fromEntries(entries));
        });

        return () => {
            active = false;
        };
    }, [session]);

    useEffect(() => {
        if (!session || session.type !== 'student' || !session.id) return;
        const progressForSync = allProgress[session.id] || {};
        if (!Object.keys(progressForSync).length) return;

        const timer = window.setTimeout(() => {
            api.syncStudentProgress(progressForSync).catch(() => { });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [session, allProgress]);

    const handleLogout = () => {
        localStorage.removeItem('la_current_session');
        navigate('/');
    };

    const toggleLeaderboard = () => {
        setShowLeaderboard((prev) => !prev);
    };

    const closeLeaderboard = () => {
        setShowLeaderboard(false);
    };

    useEffect(() => {
        if (!showLeaderboard) return undefined;

        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setShowLeaderboard(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [showLeaderboard]);

    const totalPlays = Object.values(currentProgress).reduce((acc, g) => acc + (g.plays || 0), 0);

    const mergedClassmates = (() => {
        const byId = new Map();
        classmates.forEach((student) => {
            const sid = student.id || student._id;
            if (!sid) return;
            byId.set(String(sid), {
                id: String(sid),
                name: student.name,
                username: student.username,
            });
        });

        if (session?.id && !byId.has(String(session.id))) {
            byId.set(String(session.id), {
                id: String(session.id),
                name: session.name || 'Ikaw',
                username: session.username || 'ikaw',
            });
        }

        return Array.from(byId.values());
    })();

    const leaderboard = mergedClassmates
        .map((student) => {
            const studentProgress = allProgress[student.id] || {};
            return {
                ...student,
                totalPlays: getTotalPlaysFromProgress(studentProgress),
                overallScore: getOverallScoreFromProgress(studentProgress),
                isMe: String(student.id) === String(session?.id),
            };
        })
        .sort((a, b) => b.totalPlays - a.totalPlays || b.overallScore - a.overallScore)
        .slice(0, 10);

    const myRankIndex = leaderboard.findIndex((s) => s.isMe);
    const myRank = myRankIndex !== -1 ? myRankIndex + 1 : 1;

    return (
        <div
            className="sd-root"
            style={{
                backgroundImage: `url(${bg})`,
            }}
        >
            <div className="sd-grid-overlay" aria-hidden="true" />

            <div className="sd-stars" aria-hidden="true">
                <div className="sd-star s1" />
                <div className="sd-star s2" />
                <div className="sd-star s3" />
                <div className="sd-star s4" />
                <div className="sd-star s5" />
                <div className="sd-star s6" />
                <div className="sd-star s7" />
                <div className="sd-sparkle-cross spc1" />
                <div className="sd-sparkle-cross spc2" />
                <div className="sd-sparkle-cross spc3" />
            </div>

            <div className="sd-cloud c1" aria-hidden="true" />
            <div className="sd-cloud c2" aria-hidden="true" />
            <div className="sd-cloud c3" aria-hidden="true" />

            <header className="sd-header">
                <div className="sd-greeting-card">
                    <div className="sd-greeting-icon-badge">
                        <Smile size={30} />
                    </div>
                    <div className="sd-greeting-text-group">
                        <h1 className="sd-greeting">
                            Kumusta, {session?.name?.split(' ')[0] || 'Estudyante'}!
                        </h1>
                        <div className="sd-greeting-sub-row">
                            <p className="sd-greeting-sub">Ano ang gusto mong pag-aralan ngayon?</p>
                            {classroom?.name && (
                                <span className="sd-greeting-class-pill">Klase: {classroom.name}</span>
                            )}
                        </div>
                    </div>
                </div>
                <button className="sd-logout-btn" onClick={handleLogout}>
                    <LogOut size={16} /> Mag-logout
                </button>
            </header>

            <div className="sd-content">
                <div className="sd-dashboard-layout">
                    <aside className="sd-model-sidebar">
                        <div className="sd-model-box" id="student-model-container">
                            <div className="sd-model-viewport" id="student-model-viewport">
                                <div className="sd-model-stage-halo" />
                                <img
                                    src={studentCharacterImg}
                                    alt="Karakter ng Estudyante"
                                    className="sd-model-character-preview"
                                />
                                <div className="sd-model-pedestal" />
                            </div>
                            <div className="sd-model-rank-pill">
                                <div className="sd-rank-pill-icon">
                                    <Trophy size={18} fill="#f59e0b" color="#f59e0b" />
                                </div>
                                <span>#{myRank} Ranggo</span>
                            </div>
                            <div className="sd-model-info-card">
                                <h3 className="sd-model-name">
                                    {session?.name || 'Estudyante'}
                                </h3>
                                <p className="sd-model-role">
                                    {classroom?.name ? `Klase: ${classroom.name}` : 'Munting Mag-aaral'}
                                </p>
                                <div className="sd-model-stats-row">
                                    <div className="sd-model-stat-pill">
                                        <Star size={14} fill="#fbbf24" color="#fbbf24" />
                                        <span>{totalPlays} Laro</span>
                                    </div>
                                    <div className="sd-model-stat-pill">
                                        <Trophy size={14} fill="#fb923c" color="#fb923c" />
                                        <span>{leaderboard.find((s) => s.isMe)?.overallScore || 100}% Puntos</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>

                    <main className="sd-games-main">
                        <div className="sd-section-badge sd-section-label">
                            <Gamepad2 size={18} />
                            <span>Pumili ng Laro at mag-enjoy!</span>

                        </div>

                        <div className="sd-game-grid">
                            {GAMES.map((game) => {
                                const prog = currentProgress[game.progressKey] || {};
                                const { Icon } = game;
                                const plays = Number(prog.plays || 0);
                                const bestScore = Number(prog.bestScore || 0);
                                const addedLevels = Number(gameLevelCounts[game.id] || 0);

                                let progressCurrent = 0;
                                let progressTotal = 10;
                                let extraLabel = '';

                                if (game.progressType === 'score') {
                                    progressTotal = game.maxScore || 10;
                                    progressCurrent = Math.max(0, Math.min(progressTotal, bestScore));
                                    if (plays > 0) extraLabel = ` · Beses: ${plays}`;
                                } else {
                                    progressTotal = game.progressGoal || 10;
                                    progressCurrent = Math.min(progressTotal, plays);
                                    if (game.progressKey === 'memoryMatch' && prog.bestScore !== undefined) {
                                        extraLabel = ` · Pinakamahusay: ${prog.bestScore} galaw`;
                                    }
                                }

                                const progressPercent = Math.min((progressCurrent / progressTotal) * 100, 100);
                                const progressText = `Progreso: ${progressCurrent}/${progressTotal}${extraLabel}`;
                                const isFeatured = game.id === 'memory-match';

                                if (isFeatured) {
                                    return (
                                        <button
                                            key={game.id}
                                            className="sd-game-card sd-game-card--featured"
                                            onClick={() => navigate(game.path)}
                                            style={{
                                                backgroundImage: `url(${tugmaanCardBg})`,
                                            }}
                                            aria-label={game.title}
                                        >
                                            <h2 className="sr-only">{game.title}</h2>
                                            {addedLevels > 0 && (
                                                <div className="sd-featured-top-bar">
                                                    <span className="sd-level-badge sd-featured-level-badge">
                                                        {addedLevels} bagong level
                                                    </span>
                                                </div>
                                            )}
                                            <div className="sd-featured-kid-hud">
                                                <div className="sd-kid-hud-star">
                                                    <Star size={14} fill="#f59e0b" color="#f59e0b" />
                                                </div>
                                                <div className="sd-kid-hud-info">
                                                    <div className="sd-kid-hud-label-row">
                                                        <span className="sd-kid-hud-label">Progreso</span>
                                                        <span className="sd-kid-hud-val">{progressCurrent}/{progressTotal}</span>
                                                        {prog.bestScore !== undefined && (
                                                            <span className="sd-kid-hud-best">
                                                                <Trophy size={11} fill="#f59e0b" color="#f59e0b" /> {prog.bestScore} galaw
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="sd-kid-hud-track">
                                                        <div
                                                            className="sd-kid-hud-fill"
                                                            style={{ width: `${progressPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="sd-card-play-pill sd-featured-play-pill">
                                                <span>Laruin</span>
                                                <Play size={12} fill="#ffffff" color="#ffffff" />
                                            </div>
                                        </button>
                                    );
                                }

                                return (
                                    <button
                                        key={game.id}
                                        className="sd-game-card"
                                        onClick={() => navigate(game.path)}
                                        style={{
                                            background: game.color,
                                            borderColor: game.border,
                                            boxShadow: `0 8px 0 ${game.shadow}, 0 14px 28px rgba(0,0,0,0.22)`,
                                        }}
                                    >
                                        <div className="sd-game-pixel-icon">
                                            <Icon size={44} strokeWidth={2.4} color="#ffffff" />
                                        </div>
                                        <h2 className="sd-game-title">{game.title}</h2>
                                        {addedLevels > 0 && (
                                            <span className="sd-level-badge">
                                                {addedLevels} bagong level
                                            </span>
                                        )}
                                        <div className="sd-progress-track">
                                            <div
                                                className="sd-progress-fill"
                                                style={{ width: `${progressPercent}%` }}
                                            />
                                        </div>
                                        <p className="sd-progress-label">
                                            {progressText}
                                        </p>
                                        <div className="sd-card-play-pill">
                                            <span>Laruin</span>
                                            <Play size={11} fill="#ffffff" color="#ffffff" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="sd-activity-panel">
                            <div className="sd-activity-info">
                                <span className="sd-activity-icon">
                                    <Star size={34} fill="#fbbf24" color="#fbbf24" />
                                </span>
                                <div className="sd-activity-text">
                                    <h3 className="sd-activity-title">Aktibidad Mo</h3>
                                    <p className="sd-activity-sub">
                                        {totalPlays > 0
                                            ? `Nakapaglaro ka ng ${totalPlays} laro — tuloy lang!`
                                            : 'Pumili ng laro sa itaas para magsimulang matuto!'}
                                    </p>
                                </div>
                            </div>

                            <div className="sd-activity-action">
                                <button
                                    type="button"
                                    className="sd-activity-leaderboard-btn"
                                    onClick={toggleLeaderboard}
                                >
                                    <Trophy size={18} /> Tingnan ang Talaan ng Ranggo
                                </button>
                            </div>
                        </div>
                    </main>
                </div>
            </div>

            {showLeaderboard && <button className="sd-leaderboard-backdrop" onClick={closeLeaderboard} aria-label="Isara ang talaan ng ranggo" />}

            <aside className={`sd-leaderboard-drawer ${showLeaderboard ? 'open' : ''}`} aria-hidden={!showLeaderboard}>
                <div className="sd-leaderboard-panel">
                    <div className="sd-leaderboard-drawer-head">
                        <div className="sd-leaderboard-head">
                            <h3 className="sd-leaderboard-title">
                                <Trophy size={20} /> Talaan ng Ranggo ng Klase
                            </h3>
                            <p className="sd-leaderboard-sub">Tingnan kung sino ang nangunguna sa klase</p>
                        </div>
                        <button className="sd-leaderboard-close-btn" onClick={closeLeaderboard}>
                            <X size={18} />
                        </button>
                    </div>

                    {leaderboardError && <p className="sd-leaderboard-note">{leaderboardError}</p>}

                    {leaderboard.length === 0 ? (
                        <p className="sd-leaderboard-empty">Wala pang data sa talaan ng ranggo.</p>
                    ) : (
                        <div className="sd-leaderboard-list">
                            {leaderboard.map((student, index) => {
                                const rankIcon =
                                    index === 0 ? (
                                        <Crown size={20} color="#fbbf24" fill="#fbbf24" />
                                    ) : index === 1 ? (
                                        <Medal size={20} color="#e2e8f0" fill="#e2e8f0" />
                                    ) : index === 2 ? (
                                        <Medal size={20} color="#fed7aa" fill="#fed7aa" />
                                    ) : (
                                        `#${index + 1}`
                                    );
                                const topClass = index === 0 ? 'first' : index === 1 ? 'second' : index === 2 ? 'third' : '';

                                return (
                                    <div key={student.id} className={`sd-rank-row ${topClass} ${student.isMe ? 'is-me' : ''}`}>
                                        <div className="sd-rank-left">
                                            <span className="sd-rank-icon">{rankIcon}</span>
                                            <div>
                                                <p className="sd-rank-name">{student.isMe ? `${student.name} (Ikaw)` : student.name}</p>
                                                <p className="sd-rank-user">@{student.username}</p>
                                            </div>
                                        </div>
                                        <div className="sd-rank-stats">
                                            <span>{student.totalPlays} laro</span>
                                            <span>{student.overallScore}%</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </aside>
        </div>
    );
};

export default StudentDashboard;
