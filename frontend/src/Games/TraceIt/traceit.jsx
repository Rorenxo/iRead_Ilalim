import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../games.scss';
import { useGameTutorial } from '../../hooks/useGameTutorial';
import { api } from '../../utils/api';
import { speakHappyTagalog, warmHappyTagalogVoices } from '../../utils/voice';

/* ── Pixel SVG — Pencil trace icon ── */
const IconTrace = ({ size = 22 }) => (
    <svg viewBox="0 0 16 16" width={size} height={size} style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
        <rect x="3" y="1" width="8" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="1" y="3" width="2" height="8" fill="rgba(255,255,255,0.9)" />
        <rect x="11" y="3" width="2" height="8" fill="rgba(255,255,255,0.9)" />
        <rect x="3" y="11" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="9" y="11" width="2" height="2" fill="rgba(255,255,255,0.9)" />
        <rect x="5" y="13" width="4" height="2" fill="rgba(255,255,255,0.6)" />
        <rect x="5" y="7" width="6" height="2" fill="rgba(255,255,255,0.5)" />
    </svg>
);

// ── Happy Tagalog TTS ────────────────────────────────────────────────────────
warmHappyTagalogVoices();
function speakText(text, rate = 0.88) {
    speakHappyTagalog(text, { rate, pitch: 1.22 });
}

// ── Trace items ───────────────────────────────────────────────────────────────
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const NUMBERS  = Array.from({ length: 10 }, (_, i) => String(i));  // 0–9

const LETTER_WORDS = {
    A:'Aso',B:'Bola',C:'Cake',D:'Daga',E:'Elepante',F:'Fusô',G:'Gatas',H:'Halaman',
    I:'Isda',J:'Dyaket',K:'Keso',L:'Lapis',M:'Mesa',N:'Niyog',O:'Oso',
    P:'Pato',Q:'Keso',R:'Relo',S:'Saging',T:'Tasa',U:'Ubas',V:'Plorera',
    W:'Watawat',X:'Xylophone',Y:'Yoyo',Z:'Zebra',
};
const NUMBER_WORDS = ['Sero','Isa','Dalawa','Tatlo','Apat','Lima','Anim','Pito','Walo','Siyam'];

// Brush colours for the trace line
const BRUSH_COLORS = ['#e74c3c','#2563eb','#16a34a','#d97706','#7c3aed','#db2777'];
const TRACE_TUTORIAL_STEPS = [
    'Pumili ka muna kung letra o numero ang gusto mong i-trace sa simula ng game.',
    'Gamitin ang daliri o mouse para sundan ang mapusyaw na guide sa loob ng canvas.',
    'Kapag binitawan mo ang daliri o mouse, awtomatikong susuriin ng laro ang trace mo.',
    'Pwede mong palitan ang kulay, laki ng brush, at pindutin ang Burahin kapag gusto mong umulit.',
];

// ── Canvas helpers ────────────────────────────────────────────────────────────
function getPos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    if (evt.touches) {
        const t = evt.touches[0];
        return { x: (t.clientX - rect.left) * scaleX, y: (t.clientY - rect.top) * scaleY };
    }
    return { x: (evt.clientX - rect.left) * scaleX, y: (evt.clientY - rect.top) * scaleY };
}

function drawGuideLetter(ctx, char, w, h) {
    ctx.clearRect(0, 0, w, h);

    // Faint dotted grid
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.07)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.restore();

    // Horizontal guide line at 70% height (baseline)
    ctx.save();
    ctx.strokeStyle = 'rgba(255,100,100,0.25)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, h * 0.72); ctx.lineTo(w - 16, h * 0.72); ctx.stroke();
    ctx.restore();

    // Faint ghost letter as guide
    ctx.save();
    ctx.font = `bold ${Math.min(w, h) * 0.72}px "Press Start 2P", "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillText(char, w / 2, h * 0.75);
    ctx.restore();
}

function isUserDrawPixel(r, g, b, a) {
    if (a < 30) return false;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max - min;
    const brightness = (r + g + b) / 3;
    return saturation >= 35 && brightness < 245;
}

function evaluateTraceStroke(canvas, char) {
    const w = canvas.width;
    const h = canvas.height;

    const traceData = canvas.getContext('2d').getImageData(0, 0, w, h).data;

    const targetCanvas = document.createElement('canvas');
    targetCanvas.width = w;
    targetCanvas.height = h;
    const targetCtx = targetCanvas.getContext('2d');

    targetCtx.font = `bold ${Math.min(w, h) * 0.72}px "Press Start 2P", "Courier New", monospace`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'alphabetic';
    targetCtx.lineJoin = 'round';
    targetCtx.lineCap = 'round';
    targetCtx.lineWidth = Math.max(16, Math.floor(Math.min(w, h) * 0.08));
    targetCtx.strokeStyle = '#000';
    targetCtx.strokeText(char, w / 2, h * 0.75);

    const targetData = targetCtx.getImageData(0, 0, w, h).data;

    let drawnCount = 0;
    let onTargetCount = 0;
    let targetCount = 0;
    let targetMinX = w;
    let targetMaxX = -1;
    let targetMinY = h;
    let targetMaxY = -1;
    let traceMinX = w;
    let traceMaxX = -1;
    let traceMinY = h;
    let traceMaxY = -1;
    const coveredCells = new Set();

    for (let i = 0; i < traceData.length; i += 4) {
        const pixelIdx = i / 4;
        const x = pixelIdx % w;
        const y = Math.floor(pixelIdx / w);

        const target = targetData[i + 3] > 10;
        if (target) {
            targetCount += 1;
            if (x < targetMinX) targetMinX = x;
            if (x > targetMaxX) targetMaxX = x;
            if (y < targetMinY) targetMinY = y;
            if (y > targetMaxY) targetMaxY = y;
        }

        const drawn = isUserDrawPixel(traceData[i], traceData[i + 1], traceData[i + 2], traceData[i + 3]);
        if (!drawn) continue;

        drawnCount += 1;
        if (target) {
            onTargetCount += 1;
            coveredCells.add(`${Math.floor((x / w) * 6)}-${Math.floor((y / h) * 6)}`);
            if (x < traceMinX) traceMinX = x;
            if (x > traceMaxX) traceMaxX = x;
            if (y < traceMinY) traceMinY = y;
            if (y > traceMaxY) traceMaxY = y;
        }
    }

    if (drawnCount < 320 || targetCount === 0 || onTargetCount === 0) {
        return { ok: false };
    }

    const precision = onTargetCount / drawnCount;
    const targetCoverage = onTargetCount / targetCount;

    const targetWidth = Math.max(1, targetMaxX - targetMinX + 1);
    const targetHeight = Math.max(1, targetMaxY - targetMinY + 1);
    const traceWidth = Math.max(1, traceMaxX - traceMinX + 1);
    const traceHeight = Math.max(1, traceMaxY - traceMinY + 1);

    const spanX = traceWidth / targetWidth;
    const spanY = traceHeight / targetHeight;

    return {
        ok: precision >= 0.50 && targetCoverage >= 0.22 && spanX >= 0.78 && spanY >= 0.78 && coveredCells.size >= 7,
    };
}

// ── Component ─────────────────────────────────────────────────────────────────
const TraceIt = () => {
    const navigate = useNavigate();
    const { tutorialOverlay, openTutorial } = useGameTutorial({
        gameId: 'trace-it',
        title: 'Demo ng I-trace!',
        narrator: {
            name: 'Mimi ang Pusa',
            emoji: '🐱',
            role: 'Tracing guide narrator',
            intro: 'Ako si Mimi na pusa.',
        },
        steps: TRACE_TUTORIAL_STEPS,
    });
    const [mode, setMode] = useState(null);           // null | 'letters' | 'numbers'
    const [items, setItems] = useState([]);
    const [index, setIndex] = useState(0);
    const [brushColor, setBrushColor] = useState('#e74c3c');
    const [brushSize, setBrushSize] = useState(10);
    const [hasDrawn, setHasDrawn] = useState(false);
    const [celebrated, setCelebrated] = useState(false);
    const [traceFeedback, setTraceFeedback] = useState('idle'); // idle | correct | wrong

    const canvasRef = useRef(null);
    const drawing   = useRef(false);
    const lastPos   = useRef(null);

    const char = items[index] ?? '';
    const label = mode === 'letters'
        ? `${char} — ${LETTER_WORDS[char] ?? ''}`
        : `${char} — ${NUMBER_WORDS[Number(char)] ?? ''}`;

    // ── Pre-warm voices ──────────────────────────────────────────────────────
    useEffect(() => {
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
            window.speechSynthesis.onvoiceschanged = () => { _cachedVoice = null; pickWarmVoice(); };
        }
        return () => window.speechSynthesis?.cancel();
    }, []);

    useEffect(() => {
        if (mode) return;
        const t = setTimeout(() => {
            speakText('Pumili kung mga letra o mga numero ang gusto mong i-trace. Pagkapili mo, sundan ang gabay sa screen at i-trace ang tamang hugis.', 0.8);
        }, 250);
        return () => clearTimeout(t);
    }, [mode]);

    // ── Draw guide on canvas when char changes ───────────────────────────────
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !char) return;
        const ctx = canvas.getContext('2d');
        drawGuideLetter(ctx, char, canvas.width, canvas.height);
        // Defer state resets so they don't fire synchronously inside the effect
        setTimeout(() => { setHasDrawn(false); setCelebrated(false); setTraceFeedback('idle'); }, 0);
    }, [char, mode]);

    // ── Auto-speak when char changes ─────────────────────────────────────────
    useEffect(() => {
        if (!char || !mode) return;
        const text = mode === 'letters'
            ? `I-trace ang letrang ${char}! ${char} ay para sa ${LETTER_WORDS[char]}!`
            : `I-trace ang numerong ${NUMBER_WORDS[Number(char)]}!`;
        const t = setTimeout(() => speakText(text, 0.80), 350);
        return () => clearTimeout(t);
    }, [char, mode]);

    // ── Resize canvas to its display size ────────────────────────────────────
    const initCanvas = useCallback((el) => {
        if (!el) return;
        // Use 280×280 logical pixels for consistent drawing
        el.width  = 280;
        el.height = 280;
        if (char) {
            const ctx = el.getContext('2d');
            drawGuideLetter(ctx, char, 280, 280);
        }
    }, [char]);

    // ── Drawing handlers ─────────────────────────────────────────────────────
    const startDraw = useCallback((e) => {
        e.preventDefault();
        drawing.current = true;
        const canvas = canvasRef.current;
        if (!canvas) return;
        lastPos.current = getPos(canvas, e);
        setHasDrawn(true);
        if (traceFeedback !== 'idle') setTraceFeedback('idle');
        if (celebrated) setCelebrated(false);
    }, [celebrated, traceFeedback]);

    const doDraw = useCallback((e) => {
        e.preventDefault();
        if (!drawing.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const pos = getPos(canvas, e);

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        if (lastPos.current) {
            ctx.moveTo(lastPos.current.x, lastPos.current.y);
        } else {
            ctx.moveTo(pos.x, pos.y);
        }
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.restore();

        lastPos.current = pos;
    }, [brushColor, brushSize]);

    const goNext = useCallback(() => {
        if (index < items.length - 1) {
            setIndex(i => i + 1);
        } else {
            // Looped back
            setIndex(0);
            speakText('Nai-trace mo na lahat! Simulan natin ulit!', 0.80);
        }
    }, [index, items.length]);

    const goPrev = useCallback(() => {
        if (index > 0) setIndex(i => i - 1);
    }, [index]);

    const endDraw = useCallback((e) => {
        e?.preventDefault();
        if (!drawing.current) return;
        drawing.current = false;
        lastPos.current = null;

        const canvas = canvasRef.current;
        if (!canvas || !char) return;

        const result = evaluateTraceStroke(canvas, char);
        if (result.ok) {
            setTraceFeedback('correct');
            setCelebrated(true);
            const text = mode === 'letters'
                ? `Ang galing mag-trace! Tama ang ${char}!`
                : `Ang galing mag-trace! Tama ang ${NUMBER_WORDS[Number(char)]}!`;
            speakText(text, 0.8);
            setTimeout(() => {
                goNext();
            }, 1600);
        } else {
            setTraceFeedback('wrong');
            setCelebrated(false);
            speakText('Halos! I-trace ang buong letra o numero at sundan ang gabay.', 0.8);
        }
    }, [char, goNext, mode]);

    const clearCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        drawGuideLetter(ctx, char, canvas.width, canvas.height);
        setHasDrawn(false);
        setCelebrated(false);
        setTraceFeedback('idle');
    }, [char]);

    const saveProgress = useCallback(() => {
        const sess = JSON.parse(localStorage.getItem('la_current_session') || 'null');
        if (!sess || sess.type !== 'student') return;
        const prog = JSON.parse(localStorage.getItem('la_progress') || '{}');
        const prev = prog[sess.id]?.traceIt || {};
        prog[sess.id] = {
            ...(prog[sess.id] || {}),
            traceIt: {
                plays: (prev.plays || 0) + 1,
                lastPlayed: new Date().toLocaleDateString(),
            },
        };
        localStorage.setItem('la_progress', JSON.stringify(prog));
        window.dispatchEvent(new Event('la_progress_updated'));
        api.syncStudentProgress(prog[sess.id]).catch(() => {});
    }, []);

    // ── Mode picker ───────────────────────────────────────────────────────────
    if (!mode) {
        return (
            <div className="game-root" style={{ background: 'linear-gradient(160deg,#1e40af,#2563eb,#3b82f6)' }}>
                <div className="game-grid-overlay" aria-hidden="true" />
                <div className="game-stars" aria-hidden="true">
                    {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
                </div>
                <div className="game-cloud c1" aria-hidden="true" />
                <div className="game-cloud c2" aria-hidden="true" />

                <header className="game-header">
                    <button className="game-back-btn" onClick={() => navigate('/student/dashboard')}>← Balik</button>
                    <h1 className="game-title">
                        <span className="game-title-icon"><IconTrace size={24} /></span>
                        I-trace!
                    </h1>
                    <div className="game-counter" style={{ opacity: 0, pointerEvents: 'none' }}>__</div>
                </header>

                <div style={{ maxWidth: 400, margin: '20px auto', padding: '0 20px' }}>
                    <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', fontWeight: 700, fontSize: 14, marginBottom: 28 }}>
                        Ano ang gusto mong i-trace? ✏️
                    </p>

                    <button
                        onClick={() => { setMode('letters'); setItems([...ALPHABET]); setIndex(0); }}
                        style={{
                            width: '100%', display: 'block', marginBottom: 16,
                            padding: '28px 20px',
                            background: 'linear-gradient(135deg,#e74c3c,#c0392b)',
                            border: '4px solid #f1948a',
                            boxShadow: '0 8px 0 #7b241c',
                            color: '#fff', fontWeight: 900, fontSize: 18, cursor: 'pointer',
                            fontFamily: "'Press Start 2P', monospace",
                        }}
                    >
                        🔤 Mga Letra A–Z
                        <div style={{ fontSize: 11, opacity: 0.75, marginTop: 8 }}>26 na letra para i-trace</div>
                    </button>

                    <button
                        onClick={() => { setMode('numbers'); setItems([...NUMBERS]); setIndex(0); }}
                        style={{
                            width: '100%', display: 'block',
                            padding: '28px 20px',
                            background: 'linear-gradient(135deg,#059669,#047857)',
                            border: '4px solid #34d399',
                            boxShadow: '0 8px 0 #065f46',
                            color: '#fff', fontWeight: 900, fontSize: 18, cursor: 'pointer',
                            fontFamily: "'Press Start 2P', monospace",
                        }}
                    >
                        🔢 Mga Numero 0–9
                        <div style={{ fontSize: 11, opacity: 0.75, marginTop: 8 }}>10 numero para i-trace</div>
                    </button>
                </div>

                {tutorialOverlay}
                <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                    🐱 Demo
                </button>
            </div>
        );
    }

    // ── Trace view ────────────────────────────────────────────────────────────
    const bgColor = mode === 'letters'
        ? 'linear-gradient(160deg,#e74c3c,#c0392b,#922b21)'
        : 'linear-gradient(160deg,#059669,#047857,#065f46)';
    const accentDark = mode === 'letters' ? '#7b241c' : '#065f46';

    return (
        <div className="game-root" style={{ background: bgColor }}>
            <div className="game-grid-overlay" aria-hidden="true" />
            <div className="game-stars" aria-hidden="true">
                {['s1','s2','s3','s4','s5','s6'].map(c => <div key={c} className={`game-star ${c}`} />)}
            </div>
            <div className="game-cloud c1" aria-hidden="true" />
            <div className="game-cloud c2" aria-hidden="true" />

            <header className="game-header">
                <button className="game-back-btn" onClick={() => { saveProgress(); window.speechSynthesis?.cancel(); setMode(null); }}>← Mode</button>
                <h1 className="game-title">
                    <span className="game-title-icon"><IconTrace size={24} /></span>
                    I-trace!
                </h1>
                <div className="game-counter">{index + 1}/{items.length}</div>
            </header>

            <div className="game-progress-wrap">
                <div className="game-progress-fill" style={{ width: `${((index + 1) / items.length) * 100}%` }} />
            </div>

            <div style={{ maxWidth: 360, margin: '0 auto', padding: '0 16px 32px', position: 'relative', zIndex: 10 }}>

                {/* Label */}
                <p style={{ textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: 13, marginBottom: 10, fontFamily: "'Press Start 2P', monospace", letterSpacing: 2 }}>
                    {label}
                </p>

                {/* Celebration banner */}
                {celebrated && (
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.22)', border: '3px solid rgba(255,255,255,0.6)', padding: '10px 16px', marginBottom: 10, fontWeight: 900, color: '#fff', fontSize: 13 }}>
                        🌟 Ang galing mag-trace! 🌟
                    </div>
                )}

                {traceFeedback === 'wrong' && (
                    <div style={{ textAlign: 'center', background: 'rgba(239,68,68,0.22)', border: '3px solid rgba(254,202,202,0.7)', padding: '10px 16px', marginBottom: 10, fontWeight: 900, color: '#fff', fontSize: 13 }}>
                        ❌ Hindi pa. I-trace ang buong letra/numero.
                    </div>
                )}

                {/* Canvas */}
                <div style={{ position: 'relative', marginBottom: 12 }}>
                    <canvas
                        ref={(el) => { canvasRef.current = el; initCanvas(el); }}
                        style={{
                            display: 'block',
                            width: '100%',
                            aspectRatio: '1 / 1',
                            background: '#fff',
                            border: `5px solid ${traceFeedback === 'correct' ? '#4ade80' : traceFeedback === 'wrong' ? '#ef4444' : 'rgba(255,255,255,0.75)'}`,
                            boxShadow: `0 10px 0 ${accentDark}`,
                            touchAction: 'none',
                            cursor: 'crosshair',
                            transition: 'border-color 300ms ease',
                        }}
                        onMouseDown={startDraw}
                        onMouseMove={doDraw}
                        onMouseUp={endDraw}
                        onMouseLeave={endDraw}
                        onTouchStart={startDraw}
                        onTouchMove={doDraw}
                        onTouchEnd={endDraw}
                    />
                    {traceFeedback !== 'idle' && (
                        <div
                            aria-live="polite"
                            style={{
                                position: 'absolute',
                                top: 10,
                                right: 10,
                                width: 44,
                                height: 44,
                                borderRadius: 8,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: traceFeedback === 'correct' ? '#16a34a' : '#dc2626',
                                color: '#fff',
                                border: '4px solid #fff',
                                boxShadow: '0 5px 0 rgba(0,0,0,0.18)',
                                fontSize: 28,
                                fontWeight: 900,
                                pointerEvents: 'none',
                            }}
                        >
                            {traceFeedback === 'correct' ? '✓' : '×'}
                        </div>
                    )}
                    {/* Corner arrows hint */}
                    {!hasDrawn && (
                        <div style={{
                            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            pointerEvents: 'none',
                        }}>
                            <div style={{ textAlign: 'center', opacity: 0.55 }}>
                                <div style={{ fontSize: 32, animation: 'gameBounce 1.4s ease-in-out infinite' }}>✏️</div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: '#374151', marginTop: 4 }}>I-trace dito!</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Brush color picker */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 10 }}>
                    {BRUSH_COLORS.map(c => (
                        <button
                            key={c}
                            onClick={() => setBrushColor(c)}
                            style={{
                                width: 28, height: 28, background: c, border: brushColor === c ? '3px solid #fff' : '2px solid rgba(255,255,255,0.4)',
                                boxShadow: brushColor === c ? '0 0 0 2px rgba(0,0,0,0.3)' : 'none',
                                cursor: 'pointer', transition: 'transform 120ms ease',
                                transform: brushColor === c ? 'scale(1.2)' : 'scale(1)',
                                flexShrink: 0,
                            }}
                            title={c}
                        />
                    ))}
                    {/* Brush size toggle */}
                    <button
                        onClick={() => setBrushSize(s => s === 10 ? 18 : s === 18 ? 6 : 10)}
                        style={{
                            padding: '0 10px', height: 28, background: 'rgba(255,255,255,0.25)',
                            border: '2px solid rgba(255,255,255,0.5)', color: '#fff', fontWeight: 900, fontSize: 11, cursor: 'pointer',
                        }}
                        title="Palitan ang laki ng brush"
                    >
                        {brushSize === 6 ? 'S' : brushSize === 10 ? 'M' : 'L'}
                    </button>
                </div>

                {/* Action row */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                    <button className="game-btn game-btn--glass" onClick={clearCanvas} style={{ fontSize: 11, padding: '9px 14px' }}>🗑️ Burahin</button>
                    <button
                        className="game-speak-btn"
                        onClick={() => speakText(mode === 'letters'
                            ? `I-trace ang letrang ${char}! ${char} ay para sa ${LETTER_WORDS[char]}!`
                            : `I-trace ang numerong ${NUMBER_WORDS[Number(char)]}!`, 0.80)}
                    >
                        🔊 Pakinggan!
                    </button>
                    <div style={{
                        fontSize: 11,
                        fontWeight: 900,
                        color: '#fff',
                        padding: '9px 12px',
                        background: 'rgba(255,255,255,0.18)',
                        border: '2px solid rgba(255,255,255,0.4)',
                        borderRadius: 8,
                    }}>
                        Awtomatikong susuriin kapag binitawan ang daliri o mouse.
                    </div>
                </div>

                {/* Prev / Next */}
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <button className="game-btn game-btn--glass" onClick={goPrev} disabled={index === 0} style={{ fontSize: 12, padding: '10px 20px' }}>◀ Nakaraan</button>
                    <button
                        className="game-btn game-btn--orange"
                        onClick={goNext}
                        style={{ fontSize: 12, padding: '10px 20px' }}
                    >
                        Susunod ▶
                    </button>
                </div>
            </div>

            {tutorialOverlay}
            <button type="button" className="game-btn game-btn--orange game-demo-fab" onClick={openTutorial}>
                🐱 Demo
            </button>
        </div>
    );
};

export default TraceIt;
