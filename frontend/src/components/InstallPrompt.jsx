import React, { useState, useEffect } from 'react';

const DISMISSED_KEY = 'pwa-install-dismissed';

const InstallPrompt = () => {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showBanner, setShowBanner] = useState(false);

    useEffect(() => {
        // Don't show if already running as installed PWA
        if (window.matchMedia('(display-mode: standalone)').matches) return;
        // Don't show if user already dismissed within 7 days
        const dismissedAt = localStorage.getItem(DISMISSED_KEY);
        if (dismissedAt && Date.now() - Number(dismissedAt) < 7 * 24 * 60 * 60 * 1000) return;

        const handler = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setShowBanner(true);
        };

        const installedHandler = () => {
            setShowBanner(false);
            setDeferredPrompt(null);
            localStorage.removeItem(DISMISSED_KEY);
        };

        window.addEventListener('beforeinstallprompt', handler);
        window.addEventListener('appinstalled', installedHandler);

        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
            window.removeEventListener('appinstalled', installedHandler);
        };
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        setShowBanner(false);
        setDeferredPrompt(null);
        if (outcome === 'dismissed') {
            localStorage.setItem(DISMISSED_KEY, Date.now().toString());
        }
    };

    const handleDismiss = () => {
        setShowBanner(false);
        localStorage.setItem(DISMISSED_KEY, Date.now().toString());
    };

    if (!showBanner) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            style={{
                position: 'fixed',
                bottom: '1.25rem',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                background: '#4f46e5',
                color: '#fff',
                padding: '0.85rem 1.25rem',
                borderRadius: '1rem',
                boxShadow: '0 8px 32px rgba(79,70,229,0.35)',
                maxWidth: '92vw',
                width: '420px',
                fontFamily: 'inherit',
                animation: 'pwaSlideUp 0.35s ease',
            }}
        >
            <span style={{ fontSize: '1.6rem', flexShrink: 0 }} aria-hidden="true">📚</span>
            <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.15rem' }}>
                    I-install ang App sa Pagkatuto
                </div>
                <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>
                    Idagdag sa home screen para sa mas magandang karanasan!
                </div>
            </div>
            <button
                onClick={handleInstall}
                aria-label="I-install ang App sa Pagkatuto"
                style={{
                    background: '#fff',
                    color: '#4f46e5',
                    border: 'none',
                    borderRadius: '0.5rem',
                    padding: '0.45rem 0.9rem',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'opacity 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
                I-install
            </button>
            <button
                onClick={handleDismiss}
                aria-label="Isara ang paalala sa install"
                style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#fff',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                    padding: '0.2rem',
                    lineHeight: 1,
                    opacity: 0.75,
                    flexShrink: 0,
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '0.75')}
            >
                ✕
            </button>
            <style>{`
                @keyframes pwaSlideUp {
                    from { opacity: 0; transform: translateX(-50%) translateY(20px); }
                    to   { opacity: 1; transform: translateX(-50%) translateY(0); }
                }
            `}</style>
        </div>
    );
};

export default InstallPrompt;
