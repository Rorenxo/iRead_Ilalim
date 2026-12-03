import React, { useCallback, useEffect, useMemo, useState } from 'react';
import GameTutorialOverlay from '../components/GameTutorialOverlay';
import { speakHappyTagalog, stopHappyTagalogSpeech, warmHappyTagalogVoices } from '../utils/voice';

const TUTORIAL_STORAGE_KEY = 'la_game_tutorial_state_v1';

function getSessionScope() {
    if (typeof window === 'undefined') return 'guest';

    try {
        const session = JSON.parse(window.localStorage.getItem('la_current_session') || 'null');
        if (session?.type === 'student' && session?.id) {
            return `student:${session.id}`;
        }
    } catch {
        return 'guest';
    }

    return 'guest';
}

function readTutorialState() {
    if (typeof window === 'undefined') return {};

    try {
        return JSON.parse(window.localStorage.getItem(TUTORIAL_STORAGE_KEY) || '{}');
    } catch {
        return {};
    }
}

function writeTutorialState(nextState) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(nextState));
}

function hasSeenTutorial(scope, gameId) {
    const state = readTutorialState();
    return Boolean(state?.[scope]?.[gameId]);
}

function markTutorialSeen(scope, gameId) {
    const state = readTutorialState();
    writeTutorialState({
        ...state,
        [scope]: {
            ...(state[scope] || {}),
            [gameId]: true,
        },
    });
}

export function stopNarratorSpeech() {
    stopHappyTagalogSpeech();
}

export function useGameTutorial({ gameId, title, narrator, steps }) {
    const scope = useMemo(() => getSessionScope(), []);
    const [stepIndex, setStepIndex] = useState(0);
    const [isOpen, setIsOpen] = useState(() => !hasSeenTutorial(scope, gameId));

    const narratorMessage = `${narrator.name} ang narrator mo sa demo na ito.`;

    const speakCurrentStep = useCallback((index) => {
        const step = steps[index];
        if (!step) return;
        speakHappyTagalog(`${narrator.intro} ${step}`);
    }, [narrator.intro, steps]);

    useEffect(() => {
        if (!isOpen) return undefined;

        speakCurrentStep(stepIndex);
        return () => {
            stopNarratorSpeech();
        };
    }, [isOpen, speakCurrentStep, stepIndex]);

    useEffect(() => {
        warmHappyTagalogVoices();
        if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;

        const previousHandler = window.speechSynthesis.onvoiceschanged;
        window.speechSynthesis.onvoiceschanged = () => {
            warmHappyTagalogVoices();
            if (typeof previousHandler === 'function') previousHandler();
        };

        return () => {
            window.speechSynthesis.onvoiceschanged = previousHandler || null;
        };
    }, []);

    const closeTutorial = useCallback(() => {
        markTutorialSeen(scope, gameId);
        stopNarratorSpeech();
        setIsOpen(false);
        setStepIndex(0);
    }, [gameId, scope]);

    const nextStep = useCallback(() => {
        if (stepIndex >= steps.length - 1) {
            closeTutorial();
            return;
        }

        setStepIndex((value) => value + 1);
    }, [closeTutorial, stepIndex, steps.length]);

    const prevStep = useCallback(() => {
        setStepIndex((value) => Math.max(0, value - 1));
    }, []);

    const replayVoice = useCallback(() => {
        speakCurrentStep(stepIndex);
    }, [speakCurrentStep, stepIndex]);

    const openTutorial = useCallback(() => {
        setStepIndex(0);
        setIsOpen(true);
    }, []);

    const overlay = (
        <GameTutorialOverlay
            isOpen={isOpen}
            title={title}
            narrator={narrator}
            narratorMessage={narratorMessage}
            stepIndex={stepIndex}
            steps={steps}
            onClose={closeTutorial}
            onNext={nextStep}
            onPrev={prevStep}
            onReplayVoice={replayVoice}
        />
    );

    return {
        isTutorialOpen: isOpen,
        openTutorial,
        closeTutorial,
        tutorialOverlay: overlay,
    };
}
