import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';

/* ── Pixel SVG — Music note (rhyme) ── */
const IconRhyme = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="5" y="1" width="2" height="8" fill="rgba(255,255,255,0.9)" />
        <rect x="7" y="1" width="6" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="11" y="3" width="2" height="6" fill="rgba(255,255,255,0.75)" />
        <rect x="3" y="9" width="4" height="4" fill="rgba(255,255,255,0.9)" />
        <rect x="9" y="9" width="4" height="4" fill="rgba(255,255,255,0.75)" />
    </svg>
);

// Each item: a "stem" word + correct rhyme + two distractors
// All words are simple Grade-1 CVC / CVCC level
const RHYME_SETS = [
    { word: 'BATA', emoji: '🧒', correct: 'PATA', choices: ['PATA', 'BOLA', 'SABI', 'PUSA'] },
    { word: 'MATA', emoji: '👀', correct: 'LATA', choices: ['LATA', 'BOLA', 'GABI', 'PUSA'] },
    { word: 'BOLA', emoji: '⚽', correct: 'LOLA', choices: ['LOLA', 'BATA', 'SABI', 'PUSA'] },
    { word: 'PUSA', emoji: '🐱', correct: 'KUSA', choices: ['KUSA', 'BOLA', 'GABI', 'BATA'] },
    { word: 'SABI', emoji: '🗣️', correct: 'GABI', choices: ['GABI', 'BOLA', 'PUSA', 'BATA'] },
    { word: 'TAMA', emoji: '✅', correct: 'SAMA', choices: ['SAMA', 'BOLA', 'PUSA', 'SABI'] },
    { word: 'BALA', emoji: '💥', correct: 'DALA', choices: ['DALA', 'BOLA', 'PUSA', 'SABI'] },
    { word: 'PALA', emoji: '⛏️', correct: 'SALA', choices: ['SALA', 'BOLA', 'PUSA', 'SABI'] },
    { word: 'SANA', emoji: '🌈', correct: 'MANA', choices: ['MANA', 'BOLA', 'PUSA', 'SABI'] },
    { word: 'GATA', emoji: '🥛', correct: 'LATA', choices: ['LATA', 'BOLA', 'PUSA', 'SABI'] },
    { word: 'BASO', emoji: '🥤', correct: 'LASO', choices: ['LASO', 'BATA', 'PUSA', 'BOLA'] },
    { word: 'TASA', emoji: '☕', correct: 'KASA', choices: ['KASA', 'BATA', 'PUSA', 'BOLA'] },
];

const ROUNDS = 10;
const RHYME_TUTORIAL_STEPS = [
    'Basahin o pakinggan ang salitang nasa gitna at tandaan ang tunog ng dulo nito.',
    'Tingnan ang apat na pagpipilian at hanapin ang salitang magkatunog sa main word.',
    'Kapag hindi ka sigurado, pindutin ang Pakinggan para ulitin ang choices at clue.',
    'Pumili ng katunog na salita para makakuha ng puntos at umusad sa susunod na round.',
];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// Choice button color palette
const CHOICE_COLORS = [
    { bg: 'linear-gradient(135deg,#FF6B6B,#ee5a24)', sh: '#c0392b' },
    { bg: 'linear-gradient(135deg,#48DBFB,#0abde3)', sh: '#0097ab' },
    { bg: 'linear-gradient(135deg,#1dd1a1,#10ac84)', sh: '#0e8a6a' },
    { bg: 'linear-gradient(135deg,#ffd32a,#ffa801)', sh: '#cc7b00' },
];

// ── Warm TTS ────────────────────────────────────────────────────────────────
let _cachedVoice = null;
function pickWarmVoice() {
    if (_cachedVoice) return _cachedVoice;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const tagalog = voices.find((v) => /^(fil|tl)/i.test(v.lang));
    if (tagalog) { _cachedVoice = tagalog; return tagalog; }
    const priority = ['Samantha', 'Karen', 'Moira', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Google UK English Female', 'Google US English'];
    for (const name of priority) {
        const v = voices.find(v => v.name.includes(name));
        if (v) { _cachedVoice = v; return v; }
    }
    return voices[0];
}
function speakText(text, rate = 0.95) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voice = pickWarmVoice();
    if (voice) utt.voice = voice;
    utt.rate = rate;
    utt.pitch = 1.0;
    utt.lang = 'fil-PH';
    window.speechSynthesis.speak(utt);
}

const RhymeTime = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'rhyme-time',
        title: 'Demo ng Tugmang Salita',
        narrator: {
            name: 'Maya ang Ibon',
            emoji: '🐦',
            role: 'Rhyme singer narrator',
            intro: 'Ako si Maya na ibon.',
        },
        steps: RHYME_TUTORIAL_STEPS,
    });
    const [order] = useState(() => shuffle([...Array(RHYME_SETS.length).keys()]).slice(0, ROUNDS));
    const [current, setCurrent] = useState(0);
    const [score, setScore] = useState(0);
    const [chosen, setChosen] = useState(null);
    const [status, setStatus] = useState('playing'); // 'playing' | 'correct' | 'wrong' | 'gameover'
    const [shuffledChoices, setShuffledChoices] = useState([]);
    const [showStar, setShowStar] = useState(false);

    const round = RHYME_SETS[order[current]];

    useEffect(() => {
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
            window.speechSynthesis.onvoiceschanged = () => { _cachedVoice = null; pickWarmVoice(); };
        }
    }, []);

    useEffect(() => {
        if (round) {
            setShuffledChoices(shuffle(round.choices));
            setChosen(null);
            setTimeout(() => {
                speakText(`Aling salita ang katunog ng ${round.word}?`);
            }, 400);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current]);

    const saveProgress = useCallback((finalScore) => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.rhymeTime || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            rhymeTime: {
                plays: (prev.plays || 0) + 1,
                bestScore: prev.bestScore !== undefined ? Math.max(prev.bestScore, finalScore) : finalScore,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    }, []);

    const readChoices = () => {
        const list = shuffledChoices.join(', ');
        speakText(`${round.word} ay katunog ng... ${round.correct}! Mga pagpipilian: ${list}`);
    };

    const pick = (word) => {
        if (status !== 'playing') return;
        setChosen(word);
        if (word === round.correct) {
            const newScore = score + 1;
            setScore(newScore);
            setStatus('correct');
            setShowStar(true);
            speakText(`Tama! Magkatunog ang ${round.word} at ${word}! Ang galing!`);
            setTimeout(() => {
                setShowStar(false);
                if (current + 1 >= ROUNDS) {
                    saveProgress(newScore);
                    setStatus('gameover');
                } else {
                    setCurrent(c => c + 1);
                    setStatus('playing');
                }
            }, 2000);
        } else {
            setStatus('wrong');
            speakText(`Ay! Hindi katunog ang ${word} at ${round.word}. Ang katunog ng ${round.word} ay ${round.correct}!`);
            setTimeout(() => {
                setChosen(null);
                setStatus('playing');
            }, 2000);
        }
    };

    const restart = () => {
        setCurrent(0);
        setScore(0);
        setChosen(null);
        setStatus('playing');
        setShowStar(false);
    };

    const stars = score >= 9 ? 3 : score >= 6 ? 2 : score >= 3 ? 1 : 0;

    // ── Game Over ────────────────────────────────────────────────────────────
    if (status === 'gameover') {
        const msgs = [
            'Tuloy-tuloy lang! Makukuha mo yan!',
            'Magaling! Kailangan lang ng praktis!',
            'Magaling kang maghanap ng katunog!',
            'Ikaw ang kampeon sa Tugmang Salita!',
        ];
        const pct2 = Math.round((score / ROUNDS) * 100);
        return (
            <div className="gameover-root" style={{ background: 'linear-gradient(160deg,#6c5ce7,#a29bfe,#fd79a8)' }}>
                <div className="gameover-card" style={{ borderTop: '6px solid #6c5ce7' }}>
                    <span className="gameover-medal">
                        <svg viewBox="0 0 16 16" width={64} height={64} style={{ imageRendering: 'pixelated' }}>
                            <rect x="5" y="1" width="2" height="8" fill="#6c5ce7" />
                            <rect x="7" y="1" width="6" height="2" fill="#A29BFE" />
                            <rect x="11" y="3" width="2" height="6" fill="#6c5ce7" />
                            <rect x="3" y="9" width="4" height="4" fill="#A29BFE" />
                            <rect x="9" y="9" width="4" height="4" fill="#6c5ce7" />
                            <rect x="6" y="13" width="4" height="2" fill="#553db8" />
                        </svg>
                    </span>
                    <h2 className="gameover-title" style={{ color: '#4c1d95' }}>Tugmang Salita!</h2>
                    <div className="gameover-stars">
                        {[0,1,2].map(i => <span key={i} style={{ opacity: i < stars ? 1 : 0.2 }}>⭐</span>)}
                    </div>
                    <p className="gameover-score" style={{ color: '#6c5ce7' }}>{score}/{ROUNDS}</p>
                    <p className="gameover-sub">tamang tugmang salita!</p>
                    <p className="gameover-msg">{msgs[stars]}</p>
                    <div className="gameover-bar-track">
                        <div className="gameover-bar-fill" style={{ width: `${pct2}%`, background: 'linear-gradient(90deg,#6c5ce7,#fd79a8)' }} />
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

    return (
        <div className="game-root game-root--rhyme">
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            {/* Floating music notes */}
            {['🎵','🎶','🎵','🎶','🎵'].map((n, i) => (
                <div key={i} aria-hidden="true" style={{
                    position: 'fixed', pointerEvents: 'none', userSelect: 'none',
                    color: 'rgba(255,255,255,0.25)', fontSize: 28,
                    left: `${i * 22 + 5}%`, top: `${(i % 3) * 10 + 5}%`,
                    animation: `floatNote ${3 + i}s ease-in-out infinite ${i * 0.4}s`,
                }}>
                    {n}
                </div>
            ))}

            {/* Star burst */}
            {showStar && (
                <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 60 }}>
                    <span style={{ fontSize: 80, animation: 'popIn 0.6s ease-out forwards' }}>🌟</span>
                </div>
            )}

            {/* Header */}
            <header className="game-header">
                <button className="game-back-btn" onClick={() => navigate('/student/dashboard')}>← Balik</button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconRhyme size={24} /></span>
                    Tugmang Salita!
                </h1>
                <div className="game-counter">{current + 1}/{ROUNDS}</div>
            </header>

            {/* Progress bar */}
            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div style={{ maxWidth: 440, margin: '0 auto', padding: '0 16px 32px' }}>
                {/* Score strip */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                    <span className="game-score-pill" style={{ background: '#fff', color: '#6c5ce7' }}>⭐ {score} puntos</span>
                    <button className="game-speak-btn" onClick={readChoices}>🔊 Pakinggan!</button>
                </div>

                {/* Instruction */}
                <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.8)', fontWeight: 700, fontSize: 14, marginBottom: 14 }}>
                    Aling salita ang <span style={{ color: '#ffd32a', fontWeight: 900 }}>katunog</span> ng...
                </p>

                {/* Main word card */}
                <div className="game-card game-card--white" style={{ marginBottom: 20, textAlign: 'center', borderTop: '4px solid #A29BFE', position: 'relative' }}>
                    {status === 'correct' && (
                        <div style={{ position: 'absolute', top: -16, right: -16, background: '#16a34a', color: '#fff', padding: '4px 12px', fontWeight: 700, fontSize: 12 }}>
                            ✅ Tama!
                        </div>
                    )}
                    <div style={{ fontSize: 56, marginBottom: 10, lineHeight: 1, animation: 'gameBounce 1s ease infinite' }}>
                        {round.emoji}
                    </div>
                    {/* Letter tiles */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
                        {round.word.split('').map((ch, i) => (
                            <div key={i} style={{
                                width: 36, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: 'linear-gradient(135deg,#A29BFE,#6c5ce7)', color: '#fff', fontWeight: 900, fontSize: 20,
                                fontFamily: "'Press Start 2P', monospace",
                            }}>
                                {ch}
                            </div>
                        ))}
                    </div>
                    {status === 'correct' && (
                        <p style={{ color: '#059669', fontWeight: 700, fontSize: 13, marginTop: 4 }}>
                            🎵 "{round.word}" ay katunog ng "<span style={{ color: '#6c5ce7' }}>{round.correct}</span>"!
                        </p>
                    )}
                    {status === 'wrong' && chosen && (
                        <p style={{ color: '#dc2626', fontWeight: 700, fontSize: 13, marginTop: 4 }}>
                            ❌ "{chosen}" hindi katunog! Subukan ulit!
                        </p>
                    )}
                </div>

                {/* Choice buttons */}
                <p className="game-section-label" style={{ marginBottom: 10 }}>Pindutin ang katunog na salita!</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
                    {shuffledChoices.map((word, idx) => {
                        const c = CHOICE_COLORS[idx % CHOICE_COLORS.length];
                        const isChosen = chosen === word;
                        const isCorrect = word === round.correct;
                        let bg = c.bg, sh = c.sh;
                        if (isChosen && status === 'correct') { bg = 'linear-gradient(135deg,#1dd1a1,#10ac84)'; sh = '#0e8a6a'; }
                        if (isChosen && status === 'wrong')   { bg = 'linear-gradient(135deg,#FF6B6B,#ee5a24)'; sh = '#c0392b'; }
                        if (!isChosen && status !== 'playing' && isCorrect) { bg = 'linear-gradient(135deg,#1dd1a1,#10ac84)'; sh = '#0e8a6a'; }
                        return (
                            <button
                                key={word}
                                onClick={() => pick(word)}
                                disabled={status !== 'playing'}
                                style={{
                                    padding: '18px 0', background: bg, boxShadow: `0 6px 0 ${sh}`,
                                    color: '#fff', fontWeight: 900, border: 'none',
                                    cursor: status !== 'playing' ? 'default' : 'pointer',
                                    transform: isChosen ? 'scale(1.05)' : '',
                                    transition: 'transform .15s',
                                }}
                            >
                                {/* Letter tiles inside */}
                                <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 4 }}>
                                    {word.split('').map((ch, i) => (
                                        <span key={i} style={{
                                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                            width: 30, height: 34, background: 'rgba(255,255,255,0.22)',
                                            fontWeight: 900, fontSize: 16, fontFamily: "'Press Start 2P', monospace",
                                        }}>
                                            {ch}
                                        </span>
                                    ))}
                                </div>
                                <div style={{ fontSize: 12, opacity: 0.8, fontFamily: "'Press Start 2P', monospace" }}>{word}</div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🐦 Demo
            </button>
        </div>
    );
};

export default RhymeTime;
