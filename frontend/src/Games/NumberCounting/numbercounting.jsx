import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';
import { speakHappyTagalog, warmHappyTagalogVoices } from '../../utils/voice';

/* ── Pixel SVG — Bar chart (counting) ── */
const IconCount = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="1" y="12" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="4" y="9" width="2" height="5" fill="rgba(255,255,255,0.9)" />
        <rect x="7" y="6" width="2" height="8" fill="rgba(255,255,255,0.9)" />
        <rect x="10" y="3" width="2" height="11" fill="rgba(255,255,255,0.75)" />
        <rect x="13" y="1" width="2" height="13" fill="rgba(255,255,255,0.6)" />
        <rect x="1" y="14" width="14" height="1" fill="rgba(255,255,255,0.5)" />
    </svg>
);

// Each round: show N copies of an emoji, pick the right number
const GROUPS = [
    { emoji: '🍎', name: 'mansanas',  color: '#e74c3c' },
    { emoji: '⭐', name: 'bituin',    color: '#f39c12' },
    { emoji: '🐝', name: 'bubuyog',   color: '#f1c40f' },
    { emoji: '🐸', name: 'palaka',    color: '#27ae60' },
    { emoji: '🎈', name: 'lobo',      color: '#e91e63' },
    { emoji: '🦋', name: 'paruparo',  color: '#9b59b6' },
    { emoji: '🐟', name: 'isda',      color: '#3498db' },
    { emoji: '🌸', name: 'bulaklak',  color: '#ff69b4' },
    { emoji: '🍪', name: 'biskwit',   color: '#d35400' },
    { emoji: '🌙', name: 'buwan',     color: '#8e44ad' },
];

const ROUNDS = 10;
const MAX_COUNT = 10;
const MIN_COUNT = 1;
const CHOICES = 4;

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function makeChoices(correct) {
    const set = new Set([correct]);
    while (set.size < CHOICES) {
        const n = Math.floor(Math.random() * MAX_COUNT) + MIN_COUNT;
        set.add(n);
    }
    return shuffle([...set]);
}

function buildRound() {
    const group = GROUPS[Math.floor(Math.random() * GROUPS.length)];
    const count = Math.floor(Math.random() * MAX_COUNT) + MIN_COUNT;
    return { group, count, choices: makeChoices(count) };
}

// ── Happy Tagalog TTS ────────────────────────────────────────────────────────
warmHappyTagalogVoices();
function speakText(text, rate = 0.92) {
    speakHappyTagalog(text, { rate, pitch: 1.26 });
}

// Number words for TTS
const NUM_WORDS = ['sero','isa','dalawa','tatlo','apat','lima','anim','pito','walo','siyam','sampu'];

const NumberBubbleColors = [
    { bg: 'linear-gradient(135deg,#FF6B6B,#ee5a24)', sh: '#c0392b' },
    { bg: 'linear-gradient(135deg,#FFC048,#e67e22)', sh: '#d35400' },
    { bg: 'linear-gradient(135deg,#48DBFB,#0abde3)', sh: '#0097ab' },
    { bg: 'linear-gradient(135deg,#1dd1a1,#10ac84)', sh: '#0e8a6a' },
];
const COUNTING_TUTORIAL_STEPS = [
    'Bilangin mong mabuti ang lahat ng larawan sa kahon bago pumili ng sagot.',
    'Pagkatapos magbilang, pindutin ang bilang na tugma sa dami ng nakikita mo.',
    'Pwede mong pindutin ang Bilang button para ulitin ng narrator ang tanong at clue.',
    'Kapag tama ang napili mo, didiretso ang laro sa susunod na set ng larawan.',
];

const NumberCounting = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'number-counting',
        title: 'Demo ng Bilang at Suriin',
        narrator: {
            name: 'Tala ang Pagong',
            emoji: '🐢',
            role: 'Counting helper narrator',
            intro: 'Ako si Tala na pagong.',
        },
        steps: COUNTING_TUTORIAL_STEPS,
    });
    const [rounds] = useState(() => Array.from({ length: ROUNDS }, buildRound));
    const [current, setCurrent] = useState(0);
    const [score, setScore] = useState(0);
    const [chosen, setChosen] = useState(null);   // null | number
    const [status, setStatus] = useState('playing'); // 'playing' | 'correct' | 'wrong' | 'gameover'
    const [streak, setStreak] = useState(0);
    const [showConfetti, setShowConfetti] = useState(false);

    const round = rounds[current];

    useEffect(() => {
        warmHappyTagalogVoices();
    }, []);

    useEffect(() => {
        if (status === 'playing') {
            setTimeout(() => {
                speakText(`Ilan ang ${round.group.name}? Bilangin! ${NUM_WORDS[round.count]}!`);
            }, 400);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current, status]);

    const saveProgress = useCallback((finalScore) => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.numberCounting || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            numberCounting: {
                plays: (prev.plays || 0) + 1,
                bestScore: prev.bestScore !== undefined ? Math.max(prev.bestScore, finalScore) : finalScore,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    }, []);

    const pick = (n) => {
        if (status !== 'playing') return;
        setChosen(n);
        if (n === round.count) {
            const newScore = score + 1;
            const newStreak = streak + 1;
            setScore(newScore);
            setStreak(newStreak);
            setStatus('correct');
            setShowConfetti(true);
            speakText(`Ang galing! Nabilang mo ang ${NUM_WORDS[round.count]} ${round.group.name}!`);
            setTimeout(() => {
                setShowConfetti(false);
                if (current + 1 >= ROUNDS) {
                    saveProgress(newScore);
                    setStatus('gameover');
                } else {
                    setCurrent(c => c + 1);
                    setChosen(null);
                    setStatus('playing');
                }
            }, 1800);
        } else {
            setStreak(0);
            setStatus('wrong');
            speakText(`Ay! Bilangin ulit! May ${NUM_WORDS[round.count]} ${round.group.name}!`);
            setTimeout(() => {
                setChosen(null);
                setStatus('playing');
            }, 1800);
        }
    };

    const restart = () => {
        setCurrent(0);
        setScore(0);
        setStreak(0);
        setChosen(null);
        setStatus('playing');
        setShowConfetti(false);
    };

    const stars = score >= 9 ? 3 : score >= 6 ? 2 : score >= 3 ? 1 : 0;

    // ── Game Over ────────────────────────────────────────────────────────────
    if (status === 'gameover') {
        const msgs = ['Tuloy-tuloy lang! Practice makes perfect!', 'Magaling! Bilangin ulit!', 'Mas gumagaling ka!', 'Napakahusay sa pagbibilang! Bituin ka!'];
        const pct2 = Math.round((score / ROUNDS) * 100);
        return (
            <div className="gameover-root" style={{ background: 'linear-gradient(160deg,#0F766E,#14B8A6,#67E8F9)' }}>
                <div className="gameover-card" style={{ borderTop: '6px solid #0F766E' }}>
                    <span className="gameover-medal">
                        <svg viewBox="0 0 16 16" width={64} height={64} style={{ imageRendering: 'pixelated' }}>
                            <rect x="5" y="1" width="6" height="2" fill="#e67e22" />
                            <rect x="3" y="3" width="10" height="2" fill="#FFC048" />
                            <rect x="2" y="5" width="12" height="4" fill="#e67e22" />
                            <rect x="3" y="9" width="10" height="2" fill="#FFC048" />
                            <rect x="5" y="11" width="6" height="2" fill="#e67e22" />
                            <rect x="6" y="13" width="4" height="2" fill="#d35400" />
                        </svg>
                    </span>
                    <h2 className="gameover-title" style={{ color: '#0F766E' }}>Mahusay!</h2>
                    <div className="gameover-stars">
                        {[0,1,2].map(i => <span key={i} style={{ opacity: i < stars ? 1 : 0.2 }}>⭐</span>)}
                    </div>
                    <p className="gameover-score" style={{ color: '#0F766E' }}>{score}/{ROUNDS}</p>
                    <p className="gameover-sub">tamang sagot!</p>
                    <p className="gameover-msg">{msgs[stars]}</p>
                    <div className="gameover-bar-track">
                        <div className="gameover-bar-fill" style={{ width: `${pct2}%`, background: 'linear-gradient(90deg,#0F766E,#67E8F9)' }} />
                    </div>
                    <div className="gameover-actions">
                        <button className="game-btn game-btn--orange" onClick={restart}>Maglaro Ulit</button>
                        <button className="game-btn game-btn--blue" onClick={() => navigate('/student/dashboard')}>Balik sa Dashboard</button>
                    </div>
                </div>
            </div>
        );
    }

    const pct = (current / ROUNDS) * 100;

    // ── Main ─────────────────────────────────────────────────────────────────
    return (
        <div className="game-root game-root--count">
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            {/* Confetti burst */}
            {showConfetti && (
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {['🎊','🎉','⭐','🌟','✨','💛','🟡'].map((e, i) => (
                        <span key={i} className="game-confetti-item" style={{ top: '40%', left: `${15 * i + 5}%`, animationDelay: `${i * 0.1}s` }}>{e}</span>
                    ))}
                </div>
            )}

            {/* Header */}
            <header className="game-header">
                <button className="game-back-btn" onClick={() => navigate('/student/dashboard')}>← Balik</button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconCount size={24} /></span>
                    Bilang at Suriin!
                </h1>
                <div className="game-counter">{current + 1}/{ROUNDS}</div>
            </header>

            {/* Progress bar */}
            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div style={{ maxWidth: 440, margin: '0 auto', padding: '0 16px 32px' }}>
                {/* Score + streak */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span className="game-score-pill" style={{ background: '#fff', color: '#0F766E' }}>⭐ {score} puntos</span>
                    {streak >= 2 && (
                        <span className="game-score-pill" style={{ background: '#FFC048', color: '#fff' }}>🔥 {streak} sunod!</span>
                    )}
                    <button className="game-speak-btn" onClick={() => speakText(`Ilan ang ${round.group.name}? May ${NUM_WORDS[round.count]}!`)}>
                        🔊 Bilang!
                    </button>
                </div>

                {/* Question label */}
                <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <span style={{ color: '#fff', fontWeight: 900, fontSize: 16, fontFamily: "'Press Start 2P', monospace", textShadow: '2px 2px 0 rgba(0,0,0,0.3)' }}>
                        Ilan ang <span style={{ color: '#FEF08A' }}>{round.group.name}</span>?
                    </span>
                </div>

                {/* Emoji grid */}
                <div style={{ background: 'rgba(15,118,110,0.28)', borderRadius: 0, padding: 20, marginBottom: 18, border: '3px solid rgba(255,255,255,0.6)' }}>
                    {status === 'correct' && (
                        <div style={{ textAlign: 'center', marginBottom: 8 }}>
                            <span style={{ background: '#16a34a', color: '#fff', padding: '4px 14px', fontWeight: 700, fontSize: 13 }}>✅ Tama! {NUM_WORDS[round.count].toUpperCase()}!</span>
                        </div>
                    )}
                    {status === 'wrong' && (
                        <div style={{ textAlign: 'center', marginBottom: 8 }}>
                            <span style={{ background: '#dc2626', color: '#fff', padding: '4px 14px', fontWeight: 700, fontSize: 13 }}>❌ Ang tamang sagot ay {NUM_WORDS[round.count].toUpperCase()}!</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                        {Array.from({ length: round.count }, (_, i) => (
                            <span key={i} style={{ fontSize: 36, lineHeight: 1, userSelect: 'none', animation: `popIn 0.3s ease ${i * 0.05}s both` }}>
                                {round.group.emoji}
                            </span>
                        ))}
                    </div>
                    <div style={{ marginTop: 10, textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2 }}>
                        Bilangin ang bawat {round.group.name}!
                    </div>
                </div>

                {/* Number choices */}
                <p className="game-section-label" style={{ marginBottom: 10 }}>Pindutin ang tamang bilang</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 24 }}>
                    {round.choices.map((n, idx) => {
                        const c = NumberBubbleColors[idx % NumberBubbleColors.length];
                        const isChosen = chosen === n;
                        const isCorrect = n === round.count;
                        let bg = c.bg, sh = c.sh;
                        if (isChosen && status === 'correct') { bg = 'linear-gradient(135deg,#1dd1a1,#10ac84)'; sh = '#0e8a6a'; }
                        if (isChosen && status === 'wrong')   { bg = 'linear-gradient(135deg,#FF6B6B,#ee5a24)'; sh = '#c0392b'; }
                        if (!isChosen && status !== 'playing' && isCorrect) { bg = 'linear-gradient(135deg,#1dd1a1,#10ac84)'; sh = '#0e8a6a'; }
                        return (
                            <button
                                key={n}
                                onClick={() => pick(n)}
                                disabled={status !== 'playing'}
                                style={{
                                    height: 60, background: bg, boxShadow: `0 5px 0 ${sh}`,
                                    color: '#fff', fontWeight: 900, fontSize: 22, border: 'none',
                                    cursor: status !== 'playing' ? 'default' : 'pointer',
                                    transform: isChosen ? 'scale(1.08)' : '',
                                    transition: 'transform .15s',
                                    fontFamily: "'Press Start 2P', monospace",
                                }}
                            >
                                {n}
                            </button>
                        );
                    })}
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🐢 Demo
            </button>
        </div>
    );
};

export default NumberCounting;
