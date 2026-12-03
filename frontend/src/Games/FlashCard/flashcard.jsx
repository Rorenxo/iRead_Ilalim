import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';

/* ── Pixel SVG — Flashcard icon ── */
const IconFlash = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="1" y="2" width="14" height="10" fill="rgba(255,255,255,0.85)" />
        <rect x="3" y="4" width="10" height="2" fill="rgba(255,94,58,0.9)" />
        <rect x="3" y="7" width="7" height="2" fill="rgba(255,94,58,0.6)" />
        <rect x="5" y="13" width="6" height="2" fill="rgba(255,255,255,0.7)" />
        <rect x="7" y="12" width="2" height="2" fill="rgba(255,255,255,0.7)" />
    </svg>
);

// ── Warm TTS ──────────────────────────────────────────────────────────────────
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
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voice = pickWarmVoice();
    if (voice) utt.voice = voice;
    utt.rate = rate; utt.pitch = 1.0; utt.volume = 1.0; utt.lang = 'fil-PH';
    window.speechSynthesis.speak(utt);
}

// ── Flashcard Decks ───────────────────────────────────────────────────────────
const DECKS = {
    alphabet: {
        label: 'Alpabeto',
        color: 'linear-gradient(160deg,#e74c3c,#c0392b,#922b21)',
        shadow: '#7b241c',
        border: '#f1948a',
        cards: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => ({
            front: l,
            back: `"${l}" — ${({ A:'Aso',B:'Bola',C:'Cake',D:'Daga',E:'Elepante',F:'Fusô',G:'Gatas',H:'Halaman',I:'Isda',J:'Dyaket',K:'Keso',L:'Lapis',M:'Mesa',N:'Niyog',O:'Oso',P:'Pato',Q:'Keso',R:'Relo',S:'Saging',T:'Tasa',U:'Ubas',V:'Plorera',W:'Watawat',X:'Xylophone',Y:'Yoyo',Z:'Zebra' }[l])}`,
            speak: `Ang letrang ${l}. ${l} ay para sa ${{ A:'Aso',B:'Bola',C:'Cake',D:'Daga',E:'Elepante',F:'Fusô',G:'Gatas',H:'Halaman',I:'Isda',J:'Dyaket',K:'Keso',L:'Lapis',M:'Mesa',N:'Niyog',O:'Oso',P:'Pato',Q:'Keso',R:'Relo',S:'Saging',T:'Tasa',U:'Ubas',V:'Plorera',W:'Watawat',X:'Xylophone',Y:'Yoyo',Z:'Zebra' }[l]}!`,
            frontBg:  '#e74c3c', backBg: '#c0392b', emoji: { A:'🐶',B:'⚽',C:'🎂',D:'🐭',E:'🐘',F:'🧵',G:'🥛',H:'🌿',I:'🐟',J:'🧥',K:'🧀',L:'✏️',M:'🪵',N:'🥥',O:'🐻',P:'🦆',Q:'🧀',R:'⌚',S:'🍌',T:'☕',U:'🍇',V:'🏺',W:'🏳️',X:'🎼',Y:'🪀',Z:'🦓' }[l],
        })),
    },
    numbers: {
        label: 'Mga Numero 1–20',
        color: 'linear-gradient(160deg,#2563eb,#1e40af,#1e3a8a)',
        shadow: '#1e3a8a',
        border: '#60a5fa',
        cards: Array.from({ length: 20 }, (_, i) => {
            const n = i + 1;
            const words = ['isa','dalawa','tatlo','apat','lima','anim','pito','walo','siyam','sampu','labing-isa','labindalawa','labintatlo','labing-apat','labinlima','labin-anim','labimpito','labinwalo','labinsiyam','dalawampu'];
            const emojis = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','1️⃣1️⃣','1️⃣2️⃣','1️⃣3️⃣','1️⃣4️⃣','1️⃣5️⃣','1️⃣6️⃣','1️⃣7️⃣','1️⃣8️⃣','1️⃣9️⃣','2️⃣0️⃣'];
            return {
                front: String(n),
                back: words[i].toUpperCase(),
                speak: `Ang bilang ${n}. Ito ay ${words[i]}!`,
                frontBg: '#2563eb', backBg: '#1e40af',
                emoji: emojis[i],
            };
        }),
    },
    shapes: {
        label: 'Mga Hugis',
        color: 'linear-gradient(160deg,#059669,#047857,#065f46)',
        shadow: '#065f46',
        border: '#34d399',
        cards: [
            { front: '🔴', back: 'BILOG', speak: 'Bilog! Parang araw!', frontBg: '#059669', backBg: '#047857', emoji: '🔴' },
            { front: '🟦', back: 'KWADRADO', speak: 'Kwadrado! Apat na magkakapantay na gilid!', frontBg: '#059669', backBg: '#047857', emoji: '🟦' },
            { front: '🔺', back: 'TATSULOK', speak: 'Tatsulok! Tatlong gilid!', frontBg: '#059669', backBg: '#047857', emoji: '🔺' },
            { front: '⬜', back: 'PARIHABA', speak: 'Parihaba! Dalawang mahaba at dalawang maikli!', frontBg: '#059669', backBg: '#047857', emoji: '⬜' },
            { front: '⭐', back: 'BITUIN', speak: 'Bituin! Limang dulo!', frontBg: '#059669', backBg: '#047857', emoji: '⭐' },
            { front: '💎', back: 'DIYAMANTE', speak: 'Diyamante! Parang pahilis na kwadrado!', frontBg: '#059669', backBg: '#047857', emoji: '💎' },
            { front: '❤️', back: 'PUSO', speak: 'Puso! Simbolo ng pagmamahal!', frontBg: '#059669', backBg: '#047857', emoji: '❤️' },
            { front: '🔶', back: 'HEKSAGON', speak: 'Heksagon! Anim na gilid!', frontBg: '#059669', backBg: '#047857', emoji: '🔶' },
        ],
    },
    colors: {
        label: 'Mga Kulay',
        color: 'linear-gradient(160deg,#d97706,#b45309,#92400e)',
        shadow: '#92400e',
        border: '#fcd34d',
        cards: [
            { front: '🔴', back: 'PULA', speak: 'Pula! Tulad ng mansanas!', frontBg: '#dc2626', backBg: '#b91c1c', emoji: '🔴' },
            { front: '🟠', back: 'KAHEL', speak: 'Kahel! Tulad ng prutas na kahel!', frontBg: '#ea580c', backBg: '#c2410c', emoji: '🟠' },
            { front: '🟡', back: 'DILAW', speak: 'Dilaw! Tulad ng araw!', frontBg: '#ca8a04', backBg: '#a16207', emoji: '🟡' },
            { front: '🟢', back: 'BERDE', speak: 'Berde! Tulad ng damo at puno!', frontBg: '#16a34a', backBg: '#15803d', emoji: '🟢' },
            { front: '🔵', back: 'ASUL', speak: 'Asul! Tulad ng langit at dagat!', frontBg: '#2563eb', backBg: '#1d4ed8', emoji: '🔵' },
            { front: '🟣', back: 'LILA', speak: 'Lila! Tulad ng ubas!', frontBg: '#7c3aed', backBg: '#6d28d9', emoji: '🟣' },
            { front: '🩷', back: 'ROSA', speak: 'Rosa! Tulad ng flamingo!', frontBg: '#db2777', backBg: '#be185d', emoji: '🩷' },
            { front: '⬛', back: 'ITIM', speak: 'Itim! Tulad ng gabi!', frontBg: '#374151', backBg: '#1f2937', emoji: '⬛' },
            { front: '⬜', back: 'PUTI', speak: 'Puti! Tulad ng ulap!', frontBg: '#6b7280', backBg: '#4b5563', emoji: '⬜' },
            { front: '🟤', back: 'KAYUMANGGI', speak: 'Kayumanggi! Tulad ng tsokolate!', frontBg: '#92400e', backBg: '#78350f', emoji: '🟤' },
        ],
    },
    animals: {
        label: 'Mga Hayop',
        color: 'linear-gradient(160deg,#6c5ce7,#a29bfe,#fd79a8)',
        shadow: '#553db8',
        border: '#a29bfe',
        cards: [
            { front: '🐶', back: 'ASO', speak: 'Aso! Tahol ito!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐶' },
            { front: '🐱', back: 'PUSA', speak: 'Pusa! Mingaw ito!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐱' },
            { front: '🐮', back: 'BAKA', speak: 'Baka! Gumagawa ng gatas!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐮' },
            { front: '🐷', back: 'BABOY', speak: 'Baboy! Oink!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐷' },
            { front: '🐔', back: 'INAHEN', speak: 'Inahen! Itlog ang binibigay!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐔' },
            { front: '🐸', back: 'PALAKA', speak: 'Palaka! Tumatalon!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐸' },
            { front: '🐟', back: 'ISDA', speak: 'Isda! Nasa tubig!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐟' },
            { front: '🦁', back: 'LEON', speak: 'Leon! Hari ng gubat!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🦁' },
            { front: '🐘', back: 'ELEPANTE', speak: 'Elepante! Napakalaki!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐘' },
            { front: '🐒', back: 'UNGGOY', speak: 'Unggoy! Mahilig sa saging!', frontBg: '#6c5ce7', backBg: '#553db8', emoji: '🐒' },
        ],
    },
};
const FLASHCARD_TUTORIAL_STEPS = [
    'Piliin mo muna kung anong deck ang gusto mong pag-aralan, tulad ng alpabeto o numero.',
    'Pag nasa deck ka na, pindutin ang malaking card para mabaligtad at makita ang sagot.',
    'Pwede mong pakinggan ang card at markahan ng Alam ko kapag kabisado mo na ito.',
    'Gamitin ang Nakaraan, Susunod, at Halo para ulit-ulitin ang pag-aaral sa sarili mong bilis.',
];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ── Component ─────────────────────────────────────────────────────────────────
const FlashCard = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'flash-cards',
        title: 'Demo ng Mga Flash Card',
        narrator: {
            name: 'Luna ang Leon',
            emoji: '🦁',
            role: 'Study buddy narrator',
            intro: 'Ako si Luna na leon.',
        },
        steps: FLASHCARD_TUTORIAL_STEPS,
    });
    const [deckKey, setDeckKey] = useState(null);   // null = deck picker screen
    const [cards, setCards] = useState([]);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [known, setKnown] = useState(new Set());   // indices the kid marked ✓
    const [shuffled, setShuffled] = useState(false); // eslint-disable-line no-unused-vars
    const autoRef = useRef(null);

    const deck = deckKey ? DECKS[deckKey] : null;
    const card = cards[index];

    // Pre-warm voices
    useEffect(() => {
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
            window.speechSynthesis.onvoiceschanged = () => { _cachedVoice = null; pickWarmVoice(); };
        }
        return () => window.speechSynthesis?.cancel();
    }, []);

    useEffect(() => {
        if (deckKey) return;
        const t = setTimeout(() => {
            speakText('Pumili ng deck para makapag-aral. Pindutin ang kard para baligtarin at pakinggan ang tamang salita o sagot.', 0.82);
        }, 250);
        return () => clearTimeout(t);
    }, [deckKey]);

    // Auto-read front when card changes
    useEffect(() => {
        if (!card || !deck) return;
        clearTimeout(autoRef.current);
        autoRef.current = setTimeout(() => {
            setFlipped(false);
            speakText(card.speak, 0.80);
        }, 0);
        return () => clearTimeout(autoRef.current);
    }, [index, deckKey]);   // eslint-disable-line react-hooks/exhaustive-deps

    const startDeck = (key) => {
        setDeckKey(key);
        setCards([...DECKS[key].cards]);
        setIndex(0);
        setFlipped(false);
        setKnown(new Set());
        setShuffled(false);
    };

    const doShuffle = () => {
        setCards(c => shuffle([...c]));
        setIndex(0);
        setFlipped(false);
        setShuffled(true);
    };

    const prev = () => {
        if (index > 0) { setIndex(i => i - 1); setFlipped(false); }
    };
    const next = () => {
        if (index < cards.length - 1) { setIndex(i => i + 1); setFlipped(false); }
    };
    const markKnown = () => {
        setKnown(s => new Set([...s, index]));
        speakText('Ang galing! Alam mo ito!', 0.85);
        setTimeout(() => {
            if (index < cards.length - 1) next();
        }, 600);
    };

    const saveProgress = useCallback(() => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev2 = prog[sess.id]?.flashCard || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            flashCard: {
                plays: (prev2.plays || 0) + 1,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    }, []);

    const exitDeck = () => {
        saveProgress();
        window.speechSynthesis?.cancel();
        setDeckKey(null);
    };

    // ── Deck Picker ───────────────────────────────────────────────────────────
    if (!deckKey) {
        return (
            <div className="game-root" style={{ background: 'linear-gradient(160deg,#FF5E3A,#FF8C42,#FFB347)' }}>
                <div className="game-grid-overlay" aria-hidden="true" />
                <div className="game-stars" aria-hidden="true">
                    {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
                </div>
                <div className="game-cloud c1" aria-hidden="true" />
                <div className="game-cloud c2" aria-hidden="true" />

                <header className="game-header">
                    <button className="game-back-btn" onClick={() => navigate('/student/dashboard')}>← Balik</button>
                    <h1 className="game-title">
                        <span className="game-title-icon"><IconFlash size={24} /></span>
                        Mga Flash Card
                    </h1>
                    <div className="game-counter" style={{ opacity: 0, pointerEvents: 'none' }}>__</div>
                </header>

                <div style={{ maxWidth: 440, margin: '0 auto', padding: '8px 20px 32px' }}>
                    <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', fontWeight: 700, fontSize: 14, marginBottom: 24 }}>
                        Pumili ng deck para mag-aral! 📚
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                        {Object.entries(DECKS).map(([key, d]) => (
                            <button
                                key={key}
                                onClick={() => startDeck(key)}
                                style={{
                                    padding: '20px 10px',
                                    background: d.color,
                                    border: `3px solid ${d.border}`,
                                    boxShadow: `0 6px 0 ${d.shadow}`,
                                    color: '#fff',
                                    fontWeight: 900,
                                    fontSize: 14,
                                    cursor: 'pointer',
                                    textAlign: 'center',
                                    fontFamily: "'Press Start 2P', monospace",
                                    lineHeight: 1.6,
                                }}
                            >
                                <div style={{ fontSize: 28, marginBottom: 8 }}>
                                    {key === 'alphabet' ? '🔤' : key === 'numbers' ? '🔢' : key === 'shapes' ? '🔷' : key === 'colors' ? '🎨' : '🐾'}
                                </div>
                                {d.label}
                                <div style={{ fontSize: 10, opacity: 0.75, marginTop: 4 }}>{d.cards.length} kard</div>
                            </button>
                        ))}
                    </div>
                </div>

                {tutorialOverlay}
                <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                    🦁 Demo
                </button>
            </div>
        );
    }

    // ── Flashcard Study View ──────────────────────────────────────────────────
    const pct = ((index + 1) / cards.length) * 100;
    const allKnown = known.size === cards.length;

    return (
        <div className="game-root" style={{ background: deck.color }}>
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            <header className="game-header">
                <button className="game-back-btn" onClick={exitDeck}>← Mga Deck</button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconFlash size={24} /></span>
                    {deck.label}
                </h1>
                <div className="game-counter">{index + 1}/{cards.length}</div>
            </header>

            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div style={{ maxWidth: 440, margin: '0 auto', padding: '4px 20px 32px', position: 'relative', zIndex: 10 }}>
                {/* Known pill */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <span className="game-score-pill" style={{ background: '#fff', color: deck.shadow }}>
                        ✅ {known.size} alam
                    </span>
                    <button className="game-speak-btn" onClick={doShuffle}>🔀 Halo</button>
                </div>

                {/* All-known banner */}
                {allKnown && (
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.22)', border: '3px solid rgba(255,255,255,0.6)', padding: '14px 20px', marginBottom: 16, fontWeight: 900, color: '#fff', fontSize: 15 }}>
                        🎉 Alam mo na ang lahat ng {cards.length} kard! Ang galing!
                    </div>
                )}

                {/* The flashcard */}
                <div
                    onClick={() => { setFlipped(f => !f); if (!flipped) speakText(card.speak, 0.80); }}
                    style={{
                        minHeight: 200,
                        background: flipped ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.18)',
                        border: `5px solid ${known.has(index) ? '#4ade80' : 'rgba(255,255,255,0.55)'}`,
                        boxShadow: '0 12px 0 rgba(0,0,0,0.16)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px 20px',
                        marginBottom: 16,
                        textAlign: 'center',
                        transition: 'background 200ms ease',
                        position: 'relative',
                        userSelect: 'none',
                    }}
                >
                    {/* Known badge */}
                    {known.has(index) && (
                        <div style={{ position: 'absolute', top: -2, right: -2, background: '#16a34a', color: '#fff', fontWeight: 900, fontSize: 11, padding: '4px 10px' }}>
                            ✓ KNOWN
                        </div>
                    )}

                    {!flipped ? (
                        /* Front */
                        <>
                            <div style={{ fontSize: 80, lineHeight: 1, marginBottom: 12 }}>{card.front}</div>
                            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: 700 }}>PINDUTIN PARA BALIGTARIN</p>
                        </>
                    ) : (
                        /* Back */
                        <>
                            <div style={{ fontSize: 40, lineHeight: 1, marginBottom: 10 }}>{card.emoji}</div>
                            <div style={{
                                fontSize: card.back.length > 8 ? 22 : 32,
                                fontWeight: 900,
                                color: deck.shadow,
                                letterSpacing: 3,
                                fontFamily: "'Press Start 2P', monospace",
                                marginBottom: 6,
                            }}>{card.back}</div>
                            <button
                                className="game-speak-btn"
                                onClick={e => { e.stopPropagation(); speakText(card.speak, 0.80); }}
                                style={{ marginTop: 8 }}
                            >
                                🔊 Basahin!
                            </button>
                        </>
                    )}
                </div>

                {/* Navigation */}
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 12 }}>
                    <button
                        className="game-btn game-btn--glass"
                        onClick={prev}
                        disabled={index === 0}
                        style={{ fontSize: 13, padding: '10px 20px' }}
                    >
                        ◀ Nakaraan
                    </button>
                    <button
                        className="game-btn"
                        onClick={markKnown}
                        disabled={known.has(index)}
                        style={{
                            fontSize: 12, padding: '10px 18px',
                            background: known.has(index) ? '#16a34a' : 'linear-gradient(135deg,#16a34a,#15803d)',
                            boxShadow: '0 5px 0 #14532d',
                        }}
                    >
                        {known.has(index) ? '✓ Alam' : '✅ Alam ko!'}
                    </button>
                    <button
                        className="game-btn game-btn--glass"
                        onClick={next}
                        disabled={index === cards.length - 1}
                        style={{ fontSize: 13, padding: '10px 20px' }}
                    >
                        Susunod ▶
                    </button>
                </div>

                {/* Hear front */}
                <div style={{ textAlign: 'center' }}>
                    <button className="game-speak-btn" onClick={() => speakText(card.speak, 0.80)}>
                        🔊 Pakinggan!
                    </button>
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🦁 Demo
            </button>
        </div>
    );
};

export default FlashCard;
