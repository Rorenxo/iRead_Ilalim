let cachedHappyTagalogVoice = null;

function getVoicePreferenceScore(voice) {
    let score = 0;
    const lang = String(voice?.lang || '').toLowerCase();
    const name = String(voice?.name || '').toLowerCase();

    if (/^(fil|tl)/i.test(lang)) {
        score += 100;
    }

    if (lang === 'fil-ph' || lang.startsWith('fil')) {
        score += 40;
    }

    if (/child|kid|youth|young|girl|female|woman|female/i.test(name)) {
        score += 20;
    }

    if (/microsoft|google|samantha|karen|moira|angelica|bernadette|jenny|aria|zira/.test(name)) {
        score += 10;
    }

    if (lang.startsWith('en')) {
        score -= 10;
    }

    return score;
}

export function pickHappyTagalogVoice() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    if (cachedHappyTagalogVoice) return cachedHappyTagalogVoice;

    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const sortedVoices = [...voices].sort((left, right) => getVoicePreferenceScore(right) - getVoicePreferenceScore(left));
    const selectedVoice = sortedVoices[0] || null;
    cachedHappyTagalogVoice = selectedVoice;
    return selectedVoice;
}

export function warmHappyTagalogVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.getVoices();
    cachedHappyTagalogVoice = null;
    pickHappyTagalogVoice();
}

export function stopHappyTagalogSpeech() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
}

export function speakHappyTagalog(text, options = {}) {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;

    const { rate = 0.92, pitch = 1.22, volume = 1 } = options;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickHappyTagalogVoice();

    if (voice) {
        utterance.voice = voice;
    }

    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    utterance.lang = 'fil-PH';

    window.speechSynthesis.speak(utterance);
}
