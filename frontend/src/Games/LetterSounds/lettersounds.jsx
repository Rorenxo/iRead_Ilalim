import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';
import { speakHappyTagalog, warmHappyTagalogVoices } from '../../utils/voice';

/* ── Pixel SVG — Letter "A" strokes ── */
const IconLetter = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="2" y="2" width="2" height="12" fill="rgba(255,255,255,0.9)" />
        <rect x="12" y="2" width="2" height="12" fill="rgba(255,255,255,0.9)" />
        <rect x="4" y="4" width="4" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="8" y="4" width="4" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="4" y="7" width="8" height="2" fill="rgba(255,255,255,0.6)" />
        <rect x="4" y="10" width="4" height="2" fill="rgba(255,255,255,0.6)" />
        <rect x="8" y="10" width="4" height="2" fill="rgba(255,255,255,0.6)" />
    </svg>
);

// ── Letter data ────────────────────────────────────────────────────────────────
const LETTERS = [
    { letter: 'A', sound: 'Ah',   word: 'Aso',       emoji: '🐶' },
    { letter: 'B', sound: 'Buh',  word: 'Bola',      emoji: '⚽' },
    { letter: 'C', sound: 'Kuh',  word: 'Cake',      emoji: '🎂' },
    { letter: 'D', sound: 'Duh',  word: 'Daga',      emoji: '🐭' },
    { letter: 'E', sound: 'Eh',   word: 'Elepante',  emoji: '🐘' },
    { letter: 'F', sound: 'Fuh',  word: 'Fusô',      emoji: '🧵' },
    { letter: 'G', sound: 'Guh',  word: 'Gatas',     emoji: '🥛' },
    { letter: 'H', sound: 'Huh',  word: 'Halaman',   emoji: '🌿' },
    { letter: 'I', sound: 'Ih',   word: 'Isda',      emoji: '🐟' },
    { letter: 'J', sound: 'Juh',  word: 'Dyaket',    emoji: '🧥' },
    { letter: 'K', sound: 'Kuh',  word: 'Keso',      emoji: '🧀' },
    { letter: 'L', sound: 'Luh',  word: 'Lapis',     emoji: '✏️' },
    { letter: 'M', sound: 'Muh',  word: 'Mesa',      emoji: '🪵' },
    { letter: 'N', sound: 'Nuh',  word: 'Niyog',     emoji: '🥥' },
    { letter: 'O', sound: 'Oh',   word: 'Oso',       emoji: '🐻' },
    { letter: 'P', sound: 'Puh',  word: 'Pato',      emoji: '🦆' },
    { letter: 'Q', sound: 'Kwuh', word: 'Keso',      emoji: '🧀' },
    { letter: 'R', sound: 'Ruh',  word: 'Relo',      emoji: '⌚' },
    { letter: 'S', sound: 'Suh',  word: 'Saging',    emoji: '🍌' },
    { letter: 'T', sound: 'Tuh',  word: 'Tasa',      emoji: '☕' },
    { letter: 'U', sound: 'Uh',   word: 'Ubas',      emoji: '🍇' },
    { letter: 'V', sound: 'Vuh',  word: 'Plorera',   emoji: '🏺' },
    { letter: 'W', sound: 'Wuh',  word: 'Watawat',   emoji: '🏳️' },
    { letter: 'X', sound: 'Eks',  word: 'Xylophone', emoji: '🎼' },
    { letter: 'Y', sound: 'Yuh',  word: 'Yoyo',      emoji: '🪀' },
    { letter: 'Z', sound: 'Zuh',  word: 'Zebra',     emoji: '🦓' },
];

const ROUNDS = 10;
const LETTER_TUTORIAL_STEPS = [
    'Tingnan ang larawan at salita, tapos isipin kung anong unang letra ang maririnig mo.',
    'Pumili ng sagot gamit ang letter buttons sa gitna ng screen.',
    'Pwede mo ring pindutin ang mikropono at sabihin nang malakas ang letra kung gusto mo.',
    'Kapag tama, lilipat ka agad sa susunod na round hanggang matapos ang sampung tanong.',
];

// ── What the browser's speech API might return for each letter ─────────────────
// (kids naturally use letter names or phonetic sounds)
const LETTER_ALIASES = {
    A: ['A', 'AY', 'AH', 'ASO'],
    B: ['B', 'BEE', 'BE', 'BOLA'],
    C: ['C', 'SEE', 'CEE', 'SEA', 'CAKE'],
    D: ['D', 'DEE', 'DE', 'DAGA'],
    E: ['E', 'EE', 'EH', 'ELEPANTE'],
    F: ['F', 'EF', 'EFF', 'FUSO', 'FUSÔ'],
    G: ['G', 'GEE', 'JEE', 'GATAS'],
    H: ['H', 'AITCH', 'HAITCH', 'HALAMAN'],
    I: ['I', 'EYE', 'AYE', 'ISDA'],
    J: ['J', 'JAY', 'JACKET', 'DYAKET'],
    K: ['K', 'KAY', 'KEY', 'KESO'],
    L: ['L', 'EL', 'ELLE', 'LAPIS'],
    M: ['M', 'EM', 'EMM', 'MESA'],
    N: ['N', 'EN', 'ENN', 'NIYOG'],
    O: ['O', 'OH', 'OWE', 'OSO'],
    P: ['P', 'PEE', 'PE', 'PATO'],
    Q: ['Q', 'CUE', 'QUE', 'QUEUE', 'QUESO', 'KESO'],
    R: ['R', 'AR', 'ARE', 'RELO'],
    S: ['S', 'ES', 'ESS', 'SAGING'],
    T: ['T', 'TEE', 'TE', 'TASA'],
    U: ['U', 'YOU', 'EWE', 'UBAS'],
    V: ['V', 'VEE', 'VE', 'VASO', 'PLORERA'],
    W: ['W', 'DOUBLE YOU', 'DOUBLE U', 'DOUBLE-YOU', 'WATAWAT'],
    X: ['X', 'EX', 'EKS', 'XYLOPHONE'],
    Y: ['Y', 'WHY', 'WYE', 'YOYO', 'YO-YO'],
    Z: ['Z', 'ZEE', 'ZED', 'ZEBRA'],
};

// Build reverse lookup: alias → letter
const ALIAS_TO_LETTER = {};
for (const [letter, aliases] of Object.entries(LETTER_ALIASES)) {
    for (const alias of aliases) ALIAS_TO_LETTER[alias] = letter;
}

// Extract the most likely intended letter from speech transcripts
function extractLetter(transcripts) {
    for (const raw of transcripts) {
        const t = raw.trim().toUpperCase();

        // Single character
        if (t.length === 1 && t >= 'A' && t <= 'Z') return t;

        // Exact alias match
        if (ALIAS_TO_LETTER[t]) return ALIAS_TO_LETTER[t];

        // Word-by-word check
        const words = t.split(/\s+/);
        for (const w of words) {
            if (w.length === 1 && w >= 'A' && w <= 'Z') return w;
            if (ALIAS_TO_LETTER[w]) return ALIAS_TO_LETTER[w];
        }

        // Multi-word alias (e.g. "double you")
        for (const [alias, letter] of Object.entries(ALIAS_TO_LETTER)) {
            if (alias.includes(' ') && t.includes(alias)) return letter;
        }
    }
    return null;
}

// ── Happy Tagalog voice engine ───────────────────────────────────────────────
warmHappyTagalogVoices();
const speakText = (text, rate = 0.92) => {
    speakHappyTagalog(text, { rate, pitch: 1.26 });
};

// Browser support flags
const SpeechRecognitionAPI =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const hasTTS = typeof window !== 'undefined' && !!window.speechSynthesis;

// ── Helpers ───────────────────────────────────────────────────────────────────
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function getChoices(correct) {
    const others = LETTERS.filter((l) => l.letter !== correct.letter);
    return shuffle([correct, ...shuffle(others).slice(0, 3)]);
}

// ── Component ─────────────────────────────────────────────────────────────────
const LetterSounds = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'letter-sounds',
        title: 'Demo ng Tunog ng Letra',
        narrator: {
            name: 'Kiko ang Kuwago',
            emoji: '🦉',
            role: 'Listening guide narrator',
            intro: 'Ako si Kiko na kuwago.',
        },
        steps: LETTER_TUTORIAL_STEPS,
    });

    const [order, setOrder]       = useState(() => shuffle([...LETTERS]).slice(0, ROUNDS));
    const [round, setRound]       = useState(0);
    const [score, setScore]       = useState(0);
    const [selected, setSelected] = useState(null);   // letter string of chosen button
    const [gameOver, setGameOver] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript]   = useState('');
    const [voiceMsg, setVoiceMsg]       = useState('');

    const lockRef      = useRef(false); // prevents double-answer
    const recognitionRef = useRef(null);

    const current = order[round];
    const choices = useMemo(() => (current ? getChoices(current) : []), [current]);

    // ── Auto-speak question when round changes ──────────────────────────────
    useEffect(() => {
        if (!current || gameOver || !hasTTS) return;
        lockRef.current = false;
        const t = setTimeout(() => {
            setTranscript('');
            setVoiceMsg('');
            speakText(`Tingnan ang larawan! Ito ay ${current.word}! Anong letra ang unang tunog? Hanapin ang letra!`);
        }, 250);
        return () => clearTimeout(t);
    }, [round, gameOver, current]);

    // ── Cleanup on unmount ──────────────────────────────────────────────────
    useEffect(() => {
        return () => {
            window.speechSynthesis?.cancel();
            recognitionRef.current?.abort();
        };
    }, []);

    // ── Save progress ───────────────────────────────────────────────────────
    const saveProgress = (finalScore) => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.letterSounds || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            letterSounds: {
                plays:     (prev.plays || 0) + 1,
                bestScore: prev.bestScore !== undefined ? Math.max(prev.bestScore, finalScore) : finalScore,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    };

    // ── Core: process an answer (letter string) ─────────────────────────────
    const processAnswer = useCallback((chosenLetter) => {
        if (lockRef.current) return;
        lockRef.current = true;

        recognitionRef.current?.abort();
        setIsListening(false);
        setSelected(chosenLetter);

        const correct  = chosenLetter === current.letter;
        const newScore = correct ? score + 1 : score;
        if (correct) setScore(newScore);

        if (hasTTS) {
            if (correct) {
                speakText(`Tama! ${current.word} ay nagsisimula sa letrang ${current.letter}. Ang galing mo!`);
            } else {
                speakText(`Ay, hindi pa! ${current.word} ay nagsisimula sa letrang ${current.letter}. Ayos lang, tuloy tayo!`);
            }
        }

        setTimeout(() => {
            if (round + 1 >= ROUNDS) {
                saveProgress(newScore);
                setGameOver(true);
                if (hasTTS) {
                    const endMsg = newScore >= 8
                            ? `Yehey! Tapos na! Nakakuha ka ng ${newScore} sa ${ROUNDS}! Ang galing mo!`
                            : newScore >= 5
                            ? `Tapos na! Nakakuha ka ng ${newScore} sa ${ROUNDS}. Magaling! Magpraktis pa tayo!`
                            : `Tapos na! Nakakuha ka ng ${newScore} sa ${ROUNDS}. Ayos lang! Magpraktis tayo!`;
                    setTimeout(() => speakText(endMsg, 0.78), 400);
                }
            } else {
                setRound((r) => r + 1);
                setSelected(null);
            }
        }, 1500);
    }, [current, score, round]);

    // ── Click handler ───────────────────────────────────────────────────────
    const handleChoice = (choice) => {
        if (selected || lockRef.current) return;
        processAnswer(choice.letter);
    };

    // ── Voice recognition ───────────────────────────────────────────────────
    const startListening = () => {
        if (!SpeechRecognitionAPI || isListening || selected) return;
        setVoiceMsg('');
        setTranscript('');
        window.speechSynthesis?.cancel();

        const recognition = new SpeechRecognitionAPI();
        recognition.lang            = 'fil-PH';
        recognition.interimResults  = false;
        recognition.maxAlternatives = 5;
        recognition.continuous      = false;
        recognitionRef.current      = recognition;

        recognition.onstart = () => setIsListening(true);
        recognition.onend   = () => setIsListening(false);

        recognition.onerror = (e) => {
            setIsListening(false);
            if (e.error === 'no-speech')
                setVoiceMsg('Wala akong narinig. Subukan ulit! 🎤');
            else if (e.error === 'not-allowed')
                setVoiceMsg('Paki-allow ang mikropono sa browser.');
            else
                setVoiceMsg('Hindi ko marinig nang malinaw. Subukan ulit!');
        };

        recognition.onresult = (e) => {
            const alts = [];
            for (let i = 0; i < e.results[0].length; i++) {
                alts.push(e.results[0][i].transcript.trim());
            }
            const heard = alts[0];
            setTranscript(heard);

            const letter = extractLetter(alts);
            if (letter) {
                // Confirm with voice then process
                if (hasTTS) speakText(`Narinig ko: ${letter}. Suriin natin!`, 0.88);
                setTimeout(() => processAnswer(letter), 700);
            } else {
                setVoiceMsg(`Narinig ko "${heard}". Sabihin ang letra tulad ng "Ay", "Bee", o "See"! 🎤`);
                if (hasTTS) speakText(`Hmm, narinig ko ang ${heard}. Subukan ulit? Sabihin lang ang letra, tulad ng Ay, Bee, o See!`, 0.82);
            }
        };

        try {
            recognition.start();
        } catch {
            setVoiceMsg('Hindi ma-start ang mikropono.');
        }
    };

    // ── Restart ─────────────────────────────────────────────────────────────
    const restart = () => {
        window.speechSynthesis?.cancel();
        recognitionRef.current?.abort();
        lockRef.current = false;
        setOrder(shuffle([...LETTERS]).slice(0, ROUNDS));
        setRound(0);
        setScore(0);
        setSelected(null);
        setGameOver(false);
        setIsListening(false);
        setTranscript('');
        setVoiceMsg('');
    };

    // ══════════════════════════════════════════════════════════════════════════
    // GAME OVER SCREEN
    // ══════════════════════════════════════════════════════════════════════════
    if (gameOver) {
        const pct  = Math.round((score / ROUNDS) * 100);
        const msg  = score >= 8 ? 'Ang Galing!' : score >= 5 ? 'Magaling!' : 'Magpraktis Pa!';
        const stars = score >= 9 ? '⭐⭐⭐' : score >= 6 ? '⭐⭐' : '⭐';
        return (
            <div className="gameover-root" style={{ background: 'linear-gradient(160deg,#059669,#10B981,#6EE7B7)' }}>
                <div className="gameover-card" style={{ borderTop: '6px solid #059669' }}>
                    {/* pixel trophy */}
                    <span className="gameover-medal">
                        <svg viewBox="0 0 16 16" width={64} height={64} style={{ imageRendering: 'pixelated' }}>
                            <rect x="6" y="1" width="4" height="2" fill="#059669" />
                            <rect x="4" y="3" width="8" height="2" fill="#10B981" />
                            <rect x="3" y="5" width="10" height="4" fill="#059669" />
                            <rect x="4" y="9" width="8" height="2" fill="#10B981" />
                            <rect x="6" y="11" width="4" height="2" fill="#059669" />
                            <rect x="5" y="13" width="6" height="2" fill="#047857" />
                            <rect x="1" y="5" width="2" height="2" fill="#34D399" />
                            <rect x="13" y="5" width="2" height="2" fill="#34D399" />
                        </svg>
                    </span>
                    <h2 className="gameover-title" style={{ color: '#065F46' }}>{msg}</h2>
                    <div className="gameover-stars">{stars}</div>
                    <p className="gameover-score" style={{ color: '#059669' }}>{score}/{ROUNDS}</p>
                    <p className="gameover-sub">tamang tunog ng letra!</p>
                    <div className="gameover-bar-track">
                        <div className="gameover-bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#059669,#34D399)' }} />
                    </div>
                    <div className="gameover-actions">
                        <button className="game-btn game-btn--orange" onClick={restart}>Maglaro Ulit</button>
                        <button className="game-btn game-btn--blue" onClick={() => navigate('/student/dashboard')}>Balik sa Dashboard</button>
                    </div>
                </div>
            </div>
        );
    }

    // ══════════════════════════════════════════════════════════════════════════
    // MAIN GAME SCREEN
    // ══════════════════════════════════════════════════════════════════════════
    const progressPct = (round / ROUNDS) * 100;

    return (
        <div className="game-root game-root--letter">
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            {/* ── Header ── */}
            <header className="game-header">
                <button
                    className="game-back-btn"
                    onClick={() => { window.speechSynthesis?.cancel(); navigate('/student/dashboard'); }}
                >
                    ← Balik
                </button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconLetter size={24} /></span>
                    Tunog ng Letra
                </h1>
                <div className="game-counter">{round + 1}/{ROUNDS}</div>
            </header>

            {/* ── Progress bar ── */}
            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <div style={{ maxWidth: 440, margin: '0 auto', padding: '0 16px 32px' }}>
                {/* Score pill */}
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                    <span className="game-score-pill" style={{ background: '#fff', color: '#059669' }}>
                        ⭐ Puntos: {score}
                    </span>
                </div>

                {/* ── Word card ── */}
                <div className="game-card game-card--white" style={{ marginBottom: 20, textAlign: 'center', borderTop: '4px solid #059669' }}>
                    <div style={{ fontSize: 80, marginBottom: 8, userSelect: 'none', lineHeight: 1 }}>{current?.emoji}</div>
                    <p style={{ fontSize: 28, fontWeight: 900, color: '#1f2937', letterSpacing: 2, marginBottom: 4, fontFamily: "'Press Start 2P', monospace" }}>
                        {current?.word}
                    </p>
                    <p style={{ color: '#9ca3af', fontSize: 13, marginBottom: 16 }}>Anong letra ang simula?</p>
                    {hasTTS && (
                        <button
                            className="game-speak-btn"
                            onClick={() => speakText(`Tingnan ang larawan! Ito ay ${current?.word}! Anong letra ang simula? Hanapin ang letra!`)}
                        >
                            🔊 Pakinggan ang Salita
                        </button>
                    )}
                </div>

                {/* ── Choice buttons ── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
                    {choices.map((choice) => {
                        let bg     = 'linear-gradient(135deg,#059669,#047857)';
                        let shadow = '0 5px 0 #065F46';
                        let scale  = '';
                        if (selected) {
                            if (choice.letter === current.letter) {
                                bg = 'linear-gradient(135deg,#16A34A,#15803D)'; shadow = '0 4px 0 #14532D'; scale = 'scale(1.06)';
                            } else if (choice.letter === selected) {
                                bg = 'linear-gradient(135deg,#DC2626,#B91C1C)'; shadow = '0 4px 0 #7F1D1D';
                            } else {
                                bg = '#D1FAE5'; shadow = '0 4px 0 #A7F3D0';
                            }
                        }
                        return (
                            <button
                                key={choice.letter}
                                onClick={() => handleChoice(choice)}
                                disabled={!!selected}
                                style={{
                                    padding: '24px 0',
                                    borderRadius: 0,
                                    border: '3px solid rgba(255,255,255,0.35)',
                                    background: bg,
                                    boxShadow: shadow,
                                    color: '#fff',
                                    fontWeight: 900,
                                    cursor: selected ? 'default' : 'pointer',
                                    transform: scale,
                                    transition: 'transform .15s',
                                    imageRendering: 'pixelated',
                                    fontFamily: "'Press Start 2P', monospace",
                                }}
                            >
                                <div style={{ fontSize: 42, lineHeight: 1, marginBottom: 4 }}>{choice.letter}</div>
                                <div style={{ fontSize: 11, opacity: 0.85 }}>{choice.sound}</div>
                            </button>
                        );
                    })}
                </div>

                {/* Correct / Wrong flash */}
                {selected && (
                    <div
                        className="game-feedback"
                        style={{ color: selected === current.letter ? '#fff' : '#FEF08A', textAlign: 'center', marginBottom: 14 }}
                    >
                        {selected === current.letter
                            ? '✅ Tama!'
                            : `❌ "${current.letter}" ang simula ng ${current.word}!`}
                    </div>
                )}

                {/* ── Voice recognition section ── */}
                <div style={{ textAlign: 'center', paddingBottom: 16 }}>
                    {SpeechRecognitionAPI ? (
                        <>
                            <p className="game-section-label" style={{ marginBottom: 10 }}>— o sabihin ang letra nang malakas! —</p>

                            {/* Mic button with pulse ring */}
                            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                                {isListening && (
                                    <span style={{
                                        position: 'absolute',
                                        width: 90, height: 90,
                                        borderRadius: '50%',
                                        background: 'rgba(220,38,38,0.45)',
                                        animation: 'gameConfetti 1s ease-in-out infinite',
                                        pointerEvents: 'none',
                                    }} />
                                )}
                                <button
                                    className="game-btn"
                                    onClick={startListening}
                                    disabled={isListening || !!selected}
                                    style={{
                                        width: 80, height: 80,
                                        borderRadius: '50%',
                                        fontSize: 32,
                                        background: isListening
                                            ? 'linear-gradient(135deg,#DC2626,#B91C1C)'
                                            : 'linear-gradient(135deg,#2563EB,#1E40AF)',
                                        boxShadow: isListening ? '0 5px 0 #7F1D1D' : '0 5px 0 #1E3A8A',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        opacity: (isListening || !!selected) ? 0.55 : 1,
                                    }}
                                >
                                    {isListening ? '🎙️' : '🎤'}
                                </button>
                            </div>

                            <p style={{ color: '#fff', fontWeight: 700, fontSize: 13, marginBottom: 6 }}>
                                {isListening ? '🔴 Nakikinig… sabihin ang letra!' : selected ? 'Susunod na tanong…' : 'Pindutin ang 🎤 at sabihin ang letra!'}
                            </p>

                            {transcript && (
                                <div style={{ marginTop: 8, display: 'inline-block', padding: '8px 16px', background: 'rgba(255,255,255,0.22)', color: '#fff', fontWeight: 700, fontSize: 13, borderRadius: 0, border: '2px solid rgba(255,255,255,0.4)' }}>
                                    🗣️ Narinig: &ldquo;{transcript}&rdquo;
                                </div>
                            )}
                            {voiceMsg && (
                                <div style={{ marginTop: 8, maxWidth: 300, margin: '8px auto 0', padding: '8px 14px', background: '#FEF9C3', color: '#92400E', fontWeight: 700, fontSize: 13, borderRadius: 0, border: '2px solid #FCD34D' }}>
                                    {voiceMsg}
                                </div>
                            )}
                        </>
                    ) : (
                        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
                            Hindi supported ang voice recognition sa browser na ito. Gamitin ang mga button.
                        </p>
                    )}
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🦉 Demo
            </button>
        </div>
    );
};

export default LetterSounds;
