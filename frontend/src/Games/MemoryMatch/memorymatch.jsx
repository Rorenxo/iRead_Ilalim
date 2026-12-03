import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';

/* ── Pixel SVG icon — two card pairs ── */
const IconMemory = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="1" y="1" width="6" height="6" rx="1" fill="rgba(255,255,255,0.9)" />
        <rect x="9" y="1" width="6" height="6" rx="1" fill="rgba(255,255,255,0.5)" />
        <rect x="1" y="9" width="6" height="6" rx="1" fill="rgba(255,255,255,0.5)" />
        <rect x="9" y="9" width="6" height="6" rx="1" fill="rgba(255,255,255,0.9)" />
        <rect x="3" y="3" width="2" height="2" fill="#7C3AED" />
        <rect x="11" y="11" width="2" height="2" fill="#7C3AED" />
    </svg>
);

const WORD_PAIRS = [
    { id: 'pusa', word: 'PUSA', emoji: '🐱' },
    { id: 'aso', word: 'ASO', emoji: '🐶' },
    { id: 'araw', word: 'ARAW', emoji: '☀️' },
    { id: 'sumbrero', word: 'SUMBRERO', emoji: '🎩' },
    { id: 'bus', word: 'BUS', emoji: '🚌' },
    { id: 'baso', word: 'BASO', emoji: '🥤' },
    { id: 'isda', word: 'ISDA', emoji: '🐟' },
    { id: 'puno', word: 'PUNO', emoji: '🌳' },
];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

const PAIRS_PER_GAME = 6;
const MEMORY_TUTORIAL_STEPS = [
    'Pindutin mo ang dalawang card para buksan sila at makita kung ano ang nakatago.',
    'Kapag magkapareho ang salita at larawan, mananatiling bukas ang pares na iyon.',
    'Kapag hindi tugma, babalik silang nakatakip kaya tandaan mo kung saan sila naroon.',
    'Hanapin ang lahat ng pares para matapos ang laro at subukang kaunti lang ang galaw mo.',
];

function buildDeck() {
    const chosen = shuffle(WORD_PAIRS).slice(0, PAIRS_PER_GAME);
    return shuffle([
        ...chosen.map((p) => ({ ...p, type: 'word', uid: `${p.id}-word` })),
        ...chosen.map((p) => ({ ...p, type: 'emoji', uid: `${p.id}-emoji` })),
    ]);
}

function getMemoryStars(totalMoves) {
    if (totalMoves <= 10) return 3;
    if (totalMoves <= 15) return 2;
    return 1;
}

const MemoryMatch = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'memory-match',
        title: 'Demo ng Tugmahan sa Memorya',
        narrator: {
            name: 'Bruno ang Oso',
            emoji: '🐻',
            role: 'Memory buddy narrator',
            intro: 'Ako si Bruno na oso.',
        },
        steps: MEMORY_TUTORIAL_STEPS,
    });
    const [cards, setCards] = useState(buildDeck);
    const [flipped, setFlipped] = useState([]);
    const [matched, setMatched] = useState([]);
    const [moves, setMoves] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [lockBoard, setLockBoard] = useState(false);
    const movesRef = useRef(0);
    const stars = gameOver ? getMemoryStars(moves) : 0;

    const initGame = () => {
        movesRef.current = 0;
        setCards(buildDeck());
        setFlipped([]);
        setMatched([]);
        setMoves(0);
        setGameOver(false);
        setLockBoard(false);
    };

    const isMatchedId = (pairId) => matched.includes(pairId);
    const isFlipped = (uid) => flipped.includes(uid);

    const handleFlip = (uid) => {
        const pairId = uid.split('-')[0];
        if (lockBoard || isFlipped(uid) || isMatchedId(pairId)) return;

        const newFlipped = [...flipped, uid];
        setFlipped(newFlipped);

        if (newFlipped.length === 2) {
            movesRef.current += 1;
            setMoves(movesRef.current);
            setLockBoard(true);

            const idA = newFlipped[0].split('-')[0];
            const idB = newFlipped[1].split('-')[0];

            if (idA === idB && newFlipped[0] !== newFlipped[1]) {
                const newMatched = [...matched, idA];
                setMatched(newMatched);
                setFlipped([]);
                setLockBoard(false);
                if (newMatched.length === PAIRS_PER_GAME) {
                    setGameOver(true);
                    saveProgress(movesRef.current);
                }
            } else {
                setTimeout(() => {
                    setFlipped([]);
                    setLockBoard(false);
                }, 900);
            }
        }
    };

    const saveProgress = (totalMoves) => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.memoryMatch || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            memoryMatch: {
                plays: (prev.plays || 0) + 1,
                bestScore: prev.bestScore !== undefined ? Math.min(prev.bestScore, totalMoves) : totalMoves,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    };

    return (
        <div className="game-root game-root--memory">
            {/* Pixel bg decorations */}
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            {/* Header */}
            <header className="game-header">
                <button className="game-back-btn" onClick={() => navigate('/student/dashboard')}>← Balik</button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconMemory size={24} /></span>
                    Tugmahan sa Memorya
                </h1>
                <div className="game-counter">Galaw: {moves}</div>
            </header>

            {/* Progress bar */}
            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${(matched.length / PAIRS_PER_GAME) * 100}%` }} />
            </div>

            {/* Content */}
            <div style={{ maxWidth: 520, margin: '0 auto', padding: '4px 16px', position: 'relative', zIndex: 10 }}>
                <p className="game-section-label">{matched.length} / {PAIRS_PER_GAME} tugma</p>

                {/* Card grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                    {cards.map((card) => {
                        const pairId = card.uid.split('-')[0];
                        const revealed = isFlipped(card.uid) || isMatchedId(pairId);
                        const done = isMatchedId(pairId);

                        return (
                            <div
                                key={card.uid}
                                onClick={() => handleFlip(card.uid)}
                                style={{
                                    aspectRatio: '1',
                                    borderRadius: 8,
                                    border: done ? '4px solid #4ADE80' : revealed ? '4px solid #FFD700' : '4px solid #A78BFA',
                                    background: done
                                        ? 'linear-gradient(135deg,#16A34A,#15803D)'
                                        : revealed
                                        ? '#fff'
                                        : 'linear-gradient(135deg,#7C3AED,#5B21B6)',
                                    boxShadow: done ? '0 6px 0 #14532D' : revealed ? '0 6px 0 #CC8C00' : '0 6px 0 #3B0764',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    userSelect: 'none',
                                    transform: revealed ? 'scale(1.04)' : 'scale(1)',
                                    transition: 'transform 160ms ease, box-shadow 160ms ease',
                                    position: 'relative',
                                }}
                            >
                                {/* dashed inner on unrevealed */}
                                {!revealed && (
                                    <div style={{
                                        position: 'absolute', inset: 6,
                                        border: '2px dashed rgba(255,255,255,0.28)',
                                        borderRadius: 4, pointerEvents: 'none',
                                    }} />
                                )}
                                {revealed ? (
                                    card.type === 'emoji' ? (
                                        <span style={{ fontSize: 36 }}>{card.emoji}</span>
                                    ) : (
                                        <span style={{
                                            fontSize: 18,
                                            fontWeight: 900,
                                            color: done ? '#fff' : '#1E3A8A',
                                            letterSpacing: '0.04em',
                                        }}>
                                            {card.word}
                                        </span>
                                    )
                                ) : (
                                    /* pixel "?" — 5x7 dot grid */
                                    <svg viewBox="0 0 14 18" width={28} height={36} style={{ imageRendering: 'pixelated' }}>
                                        <rect x="4" y="0" width="6" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="2" y="2" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="10" y="2" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="10" y="4" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="8"  y="6" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="6"  y="8" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                        <rect x="6" y="12" width="2" height="2" fill="rgba(255,255,255,0.7)" />
                                    </svg>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* New game button */}
                <div style={{ textAlign: 'center', paddingBottom: 24 }}>
                    <button className="game-btn game-btn--glass" onClick={initGame}>
                        <svg viewBox="0 0 16 16" width={16} height={16} style={{ imageRendering: 'pixelated', marginRight: 4 }}>
                            <rect x="7" y="1" width="2" height="4" fill="#fff" />
                            <rect x="3" y="3" width="2" height="2" fill="#fff" />
                            <rect x="1" y="7" width="4" height="2" fill="#fff" />
                            <rect x="3" y="11" width="2" height="2" fill="#fff" />
                            <rect x="7" y="11" width="2" height="4" fill="#fff" />
                            <rect x="11" y="11" width="2" height="2" fill="#fff" />
                            <rect x="11" y="7" width="4" height="2" fill="#fff" />
                            <rect x="11" y="3" width="2" height="2" fill="#fff" />
                        </svg>
                        Bagong Laro
                    </button>
                </div>
            </div>

            {/* Win modal */}
            {gameOver && (
                <div style={{
                    position: 'fixed', inset: 0, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', zIndex: 50, background: 'rgba(0,0,0,0.55)',
                }}>
                    <div className="gameover-card" style={{ borderTop: '6px solid #A78BFA' }}>
                        <span className="gameover-medal">
                            <svg viewBox="0 0 24 24" width={64} height={64} style={{ imageRendering: 'pixelated' }}>
                                <rect x="9" y="0" width="6" height="3" fill="#FFD700" />
                                <rect x="6" y="3" width="12" height="3" fill="#FFD700" />
                                <rect x="4" y="6" width="16" height="2" fill="#FFC107" />
                                <rect x="3" y="8" width="18" height="10" rx="2" fill="#FFD700" />
                                <rect x="9" y="18" width="6" height="4" fill="#FFD700" />
                                <rect x="7" y="22" width="10" height="2" fill="#FFC107" />
                                <rect x="7" y="11" width="2" height="2" fill="#FFC107" />
                                <rect x="11" y="10" width="2" height="4" fill="#FFC107" />
                                <rect x="15" y="11" width="2" height="2" fill="#FFC107" />
                            </svg>
                        </span>
                        <h2 className="gameover-title" style={{ color: '#7C3AED' }}>Mahusay!</h2>
                        <div className="gameover-stars">
                            {[0,1,2].map(i => <span key={i} style={{ opacity: i < stars ? 1 : 0.25 }}>⭐</span>)}
                        </div>
                        <p className="gameover-score" style={{ color: '#5B21B6' }}>{moves}</p>
                        <p className="gameover-sub">kabuuang galaw</p>
                        <p className="gameover-msg">Ang galing ng memorya! Tuloy lang ⭐</p>
                        <div className="gameover-actions">
                            <button className="game-btn game-btn--orange" onClick={initGame}>Maglaro Ulit</button>
                            <button className="game-btn game-btn--blue" onClick={() => navigate('/student/dashboard')}>Balik sa Dashboard</button>
                        </div>
                    </div>
                </div>
            )}

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🐻 Demo
            </button>
        </div>
    );
};

export default MemoryMatch;
