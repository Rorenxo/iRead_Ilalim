import React from 'react';

const GameTutorialOverlay = ({
    isOpen,
    title,
    narrator,
    narratorMessage,
    stepIndex,
    steps,
    onClose,
    onNext,
    onPrev,
    onReplayVoice,
}) => {
    if (!isOpen) return null;

    const currentStep = steps[stepIndex];
    const isFirstStep = stepIndex === 0;
    const isLastStep = stepIndex === steps.length - 1;

    return (
        <div className="game-tutorial-overlay" role="dialog" aria-modal="true" aria-label={`${title} na demo`}>
            <div className="game-tutorial-card">
                <div className="game-tutorial-badge">First Time Demo</div>
                <div className="game-tutorial-narrator">
                    <div className="game-tutorial-avatar" aria-hidden="true">{narrator.emoji}</div>
                    <div>
                        <p className="game-tutorial-name">{narrator.name}</p>
                        <p className="game-tutorial-role">{narrator.role}</p>
                    </div>
                </div>

                <h2 className="game-tutorial-title">{title}</h2>
                <p className="game-tutorial-step-label">Hakbang {stepIndex + 1} sa {steps.length}</p>
                <p className="game-tutorial-message">{currentStep}</p>
                <p className="game-tutorial-submessage">{narratorMessage}</p>

                <div className="game-tutorial-dots" aria-hidden="true">
                    {steps.map((_, index) => (
                        <span
                            key={`${title}-step-${index}`}
                            className={`game-tutorial-dot ${index === stepIndex ? 'is-active' : ''}`}
                        />
                    ))}
                </div>

                <div className="game-tutorial-actions">
                    <button type="button" className="game-btn game-btn--glass" onClick={onClose}>
                        Laktawan
                    </button>
                    <button type="button" className="game-btn game-btn--glass" onClick={onReplayVoice}>
                        Ulitin
                    </button>
                    {!isFirstStep && (
                        <button type="button" className="game-btn game-btn--blue" onClick={onPrev}>
                            Nakaraan
                        </button>
                    )}
                    <button type="button" className="game-btn game-btn--orange" onClick={onNext}>
                        {isLastStep ? 'Tapos na' : 'Susunod'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GameTutorialOverlay;
