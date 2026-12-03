import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';
import { speakHappyTagalog, warmHappyTagalogVoices } from '../../utils/voice';

/* ── Pixel SVG — Pencil/Spelling icon ── */
const IconSpell = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="2" y="12" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="4" y="10" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="6" y="8" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="8" y="6" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="10" y="4" width="2" height="2" fill="rgba(255,255,255,0.75)" />
        <rect x="12" y="2" width="2" height="2" fill="rgba(255,255,255,0.75)" />
        <rect x="2" y="10" width="2" height="2" fill="rgba(255,255,255,0.5)" />
        <rect x="4" y="8" width="2" height="2" fill="rgba(255,255,255,0.5)" />
    </svg>
);

const WORDS = [
    { word: 'PUSA',   emoji: '🐱', hint: 'malambing na alagang hayop',      img: 'https://em-content.zobj.net/source/apple/354/cat-face_1f431.png' },
    { word: 'ASO',    emoji: '🐶', hint: 'tapat na alagang hayop',          img: 'https://em-content.zobj.net/source/apple/354/dog-face_1f436.png' },
    { word: 'ARAW',   emoji: '☀️', hint: 'maliwanag sa langit',            img: 'https://em-content.zobj.net/source/apple/354/sun_2600-fe0f.png' },
    { word: 'SUMBRERO', emoji: '🎩', hint: 'isinusuot sa ulo',             img: 'https://em-content.zobj.net/source/apple/354/top-hat_1f3a9.png' },
    { word: 'BUS',    emoji: '🚌', hint: 'sasakyang maraming tao',         img: 'https://em-content.zobj.net/source/apple/354/bus_1f68c.png' },
    { word: 'BASO',   emoji: '🥤', hint: 'inuman ng tubig',                img: 'https://em-content.zobj.net/source/apple/354/cup-with-straw_1f964.png' },
    { word: 'ISDA',   emoji: '🐟', hint: 'nabubuhay sa tubig',             img: 'https://em-content.zobj.net/source/apple/354/fish_1f41f.png' },
    { word: 'PUNO',   emoji: '🌳', hint: 'may dahon at sanga',             img: 'https://em-content.zobj.net/source/apple/354/deciduous-tree_1f333.png' },
    { word: 'BOLA',   emoji: '⚽', hint: 'bilog na sinisipa',              img: 'https://em-content.zobj.net/source/apple/354/soccer-ball_26bd.png' },
    { word: 'LIBRO',  emoji: '📚', hint: 'binabasa',                       img: 'https://em-content.zobj.net/source/apple/354/books_1f4da.png' },
    { word: 'IBON',   emoji: '🐦', hint: 'may pakpak at nakakalipad',       img: 'https://em-content.zobj.net/source/apple/354/bird_1f426.png' },
    { word: 'CAKE',   emoji: '🎂', hint: 'matamis na pagkain',             img: 'https://em-content.zobj.net/source/apple/354/birthday-cake_1f382.png' },
    { word: 'BITUIN', emoji: '⭐', hint: 'kumikinang sa gabi',             img: 'https://em-content.zobj.net/source/apple/354/star_2b50.png' },
    { word: 'PALAKA', emoji: '🐸', hint: 'tumatalon at maingay',           img: 'https://em-content.zobj.net/source/apple/354/frog_1f438.png' },
    { word: 'GATAS',  emoji: '🥛', hint: 'puting inumin',                  img: 'https://em-content.zobj.net/source/apple/354/glass-of-milk_1f95b.png' },
];

const ROUNDS = 8;
const TILE_COLORS = [
    { bg: 'linear-gradient(135deg,#FF6B6B,#ee5a24)', shadow: '#c0392b' },
    { bg: 'linear-gradient(135deg,#FFC048,#e67e22)', shadow: '#d35400' },
    { bg: 'linear-gradient(135deg,#48DBFB,#0abde3)', shadow: '#0097ab' },
    { bg: 'linear-gradient(135deg,#1dd1a1,#10ac84)', shadow: '#0e8a6a' },
    { bg: 'linear-gradient(135deg,#A29BFE,#6c5ce7)', shadow: '#553db8' },
    { bg: 'linear-gradient(135deg,#fd79a8,#e84393)', shadow: '#c0306f' },
];
const SPELLING_TUTORIAL_STEPS = [
    'Tingnan ang larawan sa taas at pakinggan ang salitang gustong ipabaybay ng laro.',
    'Pindutin ang mga letra sa ibaba para mabuo ang tamang spelling sa answer boxes.',
    'Kapag may maling letra, pindutin mo lang ito sa sagot para maibalik at mapalitan.',
    'Kapag buo na ang salita, pindutin ang Suriin para malaman kung tama ang baybay mo.',
];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ── Happy Tagalog TTS ────────────────────────────────────────────────────────
warmHappyTagalogVoices();
function speakText(text, rate = 0.92) {
    speakHappyTagalog(text, { rate, pitch: 1.26 });
}

const SpellingGame = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'spelling',
        title: 'Demo ng Larong Baybay',
        narrator: {
            name: 'Sandy ang Pating',
            emoji: '🦈',
            role: 'Spelling coach narrator',
            intro: 'Ako si Sandy na pating.',
        },
        steps: SPELLING_TUTORIAL_STEPS,
    });
    const [order, setOrder] = useState(() => shuffle([...Array(WORDS.length).keys()]).slice(0, ROUNDS));
    const [round, setRound] = useState(0);
    const [letters, setLetters] = useState([]);
    const [answer, setAnswer] = useState([]);
    const [status, setStatus] = useState('playing'); // 'playing' | 'correct' | 'wrong' | 'gameover'
    const [score, setScore] = useState(0);
    const [shake, setShake] = useState(false);
    const [bounce, setBounce] = useState(false);
    const [imgError, setImgError] = useState(false);

    const currentWord = WORDS[order[round]];

    // Pre-warm voices
    useEffect(() => {
        warmHappyTagalogVoices();
    }, []);

    // Setup letters on new round
    useEffect(() => {
        if (currentWord) {
            setLetters(shuffle(currentWord.word.split('').map((l, i) => ({ l, uid: `${l}-${i}`, colorIdx: i % TILE_COLORS.length }))));
            setAnswer([]);
            setImgError(false);
            setTimeout(() => speakText('Tingnan ang larawan! Kaya mo bang baybayin ang salita? Subukan natin!'), 300);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [round, order]);

    const hearWord = () => speakText(`Ang larawan ay: ${currentWord.word.toLowerCase()}. Kaya mo bang baybayin?`);

    const addLetter = (letterObj) => {
        if (status !== 'playing') return;
        setAnswer((prev) => [...prev, letterObj]);
        setLetters((prev) => prev.filter((l) => l.uid !== letterObj.uid));
    };

    const removeLetter = (idx) => {
        if (status !== 'playing') return;
        const letter = answer[idx];
        setAnswer((prev) => prev.filter((_, i) => i !== idx));
        setLetters((prev) => [...prev, letter]);
    };

    const saveProgress = (finalScore) => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.spelling || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            spelling: {
                plays: (prev.plays || 0) + 1,
                bestScore: prev.bestScore !== undefined ? Math.max(prev.bestScore, finalScore) : finalScore,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    };

    const checkAnswer = () => {
        if (answer.length === 0) return;
        const typed = answer.map((l) => l.l).join('');
        if (typed === currentWord.word) {
            const newScore = score + 1;
            setStatus('correct');
            setScore(newScore);
            setBounce(true);
            speakText(`Tama! Ang galing! Nabaybay mo ang ${currentWord.word.toLowerCase()}! Ang talino mo!`);
            setTimeout(() => {
                setBounce(false);
                if (round + 1 >= ROUNDS) {
                    saveProgress(newScore);
                    setStatus('gameover');
                } else {
                    setRound((r) => r + 1);
                    setStatus('playing');
                }
            }, 1800);
        } else {
            setShake(true);
            setStatus('wrong');
            speakText('Ay, hindi pa! Subukan ulit! Kaya mo yan!');
            setTimeout(() => {
                setLetters(shuffle(currentWord.word.split('').map((l, i) => ({ l, uid: `${l}-${i}`, colorIdx: i % TILE_COLORS.length }))));
                setAnswer([]);
                setShake(false);
                setStatus('playing');
            }, 1400);
        }
    };

    const restart = () => {
        const newOrder = shuffle([...Array(WORDS.length).keys()]).slice(0, ROUNDS);
        setOrder(newOrder);
        setRound(0);
        setScore(0);
        setStatus('playing');
        setShake(false);
        setBounce(false);
    };

    // ── Stars rating ──
    const stars = score >= 7 ? 3 : score >= 5 ? 2 : score >= 3 ? 1 : 0;

    // ── Game Over Screen ──────────────────────────────────────────────────────
    if (status === 'gameover') {
        const msgs = [
            'Tuloy-tuloy lang ang praktis! Kaya mo yan!',
            'Magaling! Subukan ulit!',
            'Ayos! Mas gumagaling ka!',
            'Napakahusay! Bituin ka sa pagbabaybay!',
        ];
        const pct2 = Math.round((score / ROUNDS) * 100);
        return (
            <div className="gameover-root" style={{ background: 'linear-gradient(160deg,#667eea,#764ba2,#f093fb)' }}>
                <div className="gameover-card" style={{ borderTop: '6px solid #764ba2' }}>
                    <span className="gameover-medal">
                        <svg viewBox="0 0 16 16" width={64} height={64} style={{ imageRendering: 'pixelated' }}>
                            <rect x="5" y="1" width="6" height="2" fill="#764ba2" />
                            <rect x="3" y="3" width="10" height="2" fill="#a78bfa" />
                            <rect x="2" y="5" width="12" height="4" fill="#764ba2" />
                            <rect x="3" y="9" width="10" height="2" fill="#a78bfa" />
                            <rect x="5" y="11" width="6" height="2" fill="#764ba2" />
                            <rect x="6" y="13" width="4" height="2" fill="#553db8" />
                        </svg>
                    </span>
                    <h2 className="gameover-title" style={{ color: '#4c1d95' }}>Tapos na!</h2>
                    <div className="gameover-stars">
                        {[0,1,2].map(i => <span key={i} style={{ opacity: i < stars ? 1 : 0.25 }}>⭐</span>)}
                    </div>
                    <p className="gameover-score" style={{ color: '#764ba2' }}>{score}/{ROUNDS}</p>
                    <p className="gameover-sub">salitang nabaybay nang tama!</p>
                    <p className="gameover-msg">{msgs[stars]}</p>
                    <div className="gameover-bar-track">
                        <div className="gameover-bar-fill" style={{ width: `${pct2}%`, background: 'linear-gradient(90deg,#764ba2,#f093fb)' }} />
                    </div>
                    <div className="gameover-actions">
                        <button className="game-btn game-btn--orange" onClick={restart}>Maglaro Ulit</button>
                        <button className="game-btn game-btn--blue" onClick={() => navigate('/student/dashboard')}>Balik sa Dashboard</button>
                    </div>
                </div>
            </div>
        );
    }

    // ── Progress bar ─────────────────────────────────────────────────────────
    const pct = (round / ROUNDS) * 100;

    // ── Answer tile color based on status ─────────────────────────────────────
    const answerBg =
        status === 'correct' ? 'linear-gradient(135deg,#1dd1a1,#10ac84)' :
        status === 'wrong'   ? 'linear-gradient(135deg,#FF6B6B,#ee5a24)' :
                               'linear-gradient(135deg,#4f8ef7,#2563EB)';
    const answerShadow =
        status === 'correct' ? '#0e8a6a' :
        status === 'wrong'   ? '#c0392b' : '#1E3A8A';

    return (
        <div className="game-root game-root--spell">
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
                    <span className="game-title-icon"><IconSpell size={24} /></span>
                    Baybay!
                </h1>
                <div className="game-counter">{round + 1}/{ROUNDS}</div>
            </header>

            {/* Progress bar */}
            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div style={{ maxWidth: 440, margin: '0 auto', padding: '0 16px 32px' }}>
                {/* Score strip */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <span className="game-score-pill" style={{ background: '#fff', color: '#FF6B00' }}>⭐ {score} puntos</span>
                    <button className="game-speak-btn" onClick={hearWord}>🔊 Pakinggan!</button>
                </div>

                {/* Picture card */}
                <div
                    className="game-card game-card--white"
                    style={{ marginBottom: 18, textAlign: 'center', borderTop: '4px solid #764ba2', position: 'relative', animation: bounce ? 'gameBounce 0.5s ease' : 'none' }}
                >
                    {status === 'correct' && (
                        <div style={{ position: 'absolute', top: -16, right: -16, fontSize: 32, animation: 'popIn 0.5s ease' }}>🌟</div>
                    )}
                    {!imgError ? (
                        <img
                            src={currentWord?.img}
                            alt={currentWord?.word}
                            style={{ width: 112, height: 112, margin: '0 auto 8px', objectFit: 'contain', display: 'block' }}
                            onError={() => setImgError(true)}
                        />
                    ) : (
                        <div style={{ fontSize: 80, marginBottom: 8, lineHeight: 1 }}>{currentWord?.emoji}</div>
                    )}
                    <p style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: 13, fontWeight: 600 }}>{currentWord?.hint}</p>
                    {status === 'correct' && <p style={{ color: '#059669', fontWeight: 900, fontSize: 16, marginTop: 4 }}>✅ Tama!</p>}
                    {status === 'wrong' && <p style={{ color: '#dc2626', fontWeight: 900, fontSize: 16, marginTop: 4 }}>❌ Subukan ulit!</p>}
                </div>

                {/* Answer slots */}
                <p className="game-section-label" style={{ marginBottom: 8 }}>Sagot Mo</p>
                <div
                    style={{
                        display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 18, minHeight: 56, flexWrap: 'wrap', alignItems: 'center',
                        animation: shake ? 'shakeX 0.5s' : 'none',
                    }}
                >
                    {answer.length === 0 ? (
                        currentWord?.word.split('').map((_, i) => (
                            <div key={i} style={{ width: 44, height: 44, border: '2px dashed rgba(255,255,255,0.5)' }} />
                        ))
                    ) : (
                        answer.map((letter, i) => (
                            <button
                                key={letter.uid}
                                onClick={() => removeLetter(i)}
                                style={{
                                    width: 44, height: 44, background: answerBg, boxShadow: `0 4px 0 ${answerShadow}`,
                                    color: '#fff', fontWeight: 900, fontSize: 18, border: 'none', cursor: 'pointer',
                                    fontFamily: "'Press Start 2P', monospace",
                                }}
                            >
                                {letter.l}
                            </button>
                        ))
                    )}
                </div>

                {/* Available letter tiles */}
                <p className="game-section-label" style={{ marginBottom: 8 }}>Pindutin ang Letra</p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
                    {letters.map((letter) => {
                        const c = TILE_COLORS[letter.colorIdx];
                        return (
                            <button
                                key={letter.uid}
                                onClick={() => addLetter(letter)}
                                className="game-btn"
                                style={{
                                    width: 52, height: 52, background: c.bg, boxShadow: `0 5px 0 ${c.shadow}`,
                                    fontSize: 18, fontFamily: "'Press Start 2P', monospace",
                                }}
                            >
                                {letter.l}
                            </button>
                        );
                    })}
                </div>

                {/* Check button */}
                <div style={{ textAlign: 'center', paddingBottom: 24 }}>
                    <button
                        className="game-btn game-btn--blue"
                        onClick={checkAnswer}
                        disabled={answer.length === 0 || status !== 'playing'}
                        style={{ fontSize: 14, padding: '14px 36px', opacity: (answer.length === 0 || status !== 'playing') ? 0.4 : 1 }}
                    >
                        ✅ Suriin!
                    </button>
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🦈 Demo
            </button>
        </div>
    );
};

export default SpellingGame;
