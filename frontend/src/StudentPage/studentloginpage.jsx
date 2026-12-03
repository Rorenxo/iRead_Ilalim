import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MiniLearningBadge, PortalLogo, StudentBadgeLogo } from '../components/KidLogos';
import { api } from '../utils/api';
import './studentloginpage.scss';

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

const StudentLoginPage = () => {
    const navigate = useNavigate();
    const [isSignup, setIsSignup] = useState(false);
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!USERNAME_PATTERN.test(username.trim())) {
            setError('Gumamit lang ng letra, numero, tuldok, underscore, o dash sa username. Bawal ang emoji at ibang simbolo.');
            return;
        }

        if (isSignup && password !== confirmPassword) {
            setError('Hindi magkapareho ang password at confirm password.');
            return;
        }

        setLoading(true);
        try {
            const cleanUsername = username.trim().toLowerCase();
            const data = isSignup
                ? await api.studentRegister({ name: name.trim(), username: cleanUsername, password })
                : await api.studentLogin({ username: cleanUsername, password });
            localStorage.setItem('la_token', data.token);
            localStorage.setItem('la_current_session', JSON.stringify({
                type: 'student',
                id: data.user.id,
                name: data.user.name,
                classId: data.user.classId || null,
            }));

            try {
                const allProgress = JSON.parse(localStorage.getItem('la_progress') || '{}');
                const myProgress = allProgress[data.user.id] || {};
                if (Object.keys(myProgress).length) {
                    api.syncStudentProgress(myProgress).catch(() => { });
                }
            } catch {
                // Ignore malformed local progress and continue login flow.
            }

            navigate('/student/dashboard');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="student-login-root min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
            <div className="pixel-grid-overlay" aria-hidden="true" />

            <div className="pixel-stars" aria-hidden="true">
                <span className="pixel-star s1" />
                <span className="pixel-star s2" />
                <span className="pixel-star s3" />
                <span className="pixel-star s4" />
                <span className="pixel-star s5" />
            </div>

            <div className="pixel-cloud c1" aria-hidden="true" />
            <div className="pixel-cloud c2" aria-hidden="true" />
            <div className="pixel-cloud c3" aria-hidden="true" />

            <div className="student-login-shell z-10">
                <div className="student-login-badges" aria-hidden="true">
                    <MiniLearningBadge className="student-badge-mini mini-a" />
                    <StudentBadgeLogo className="student-badge-mini mini-b" />
                    <MiniLearningBadge className="student-badge-mini mini-c" />
                </div>

                <div className="student-login-card w-full max-w-md z-10">
                    <div className="text-center mb-8">
                        <div className="student-login-logo-stack">
                            <PortalLogo className="student-login-portal-logo" />
                            <StudentBadgeLogo className="student-login-icon" />
                        </div>
                        <div className="student-login-chip">Student Portal</div>
                        <h1 className="student-login-title">{isSignup ? 'MAG-SIGN UP (ESTUDYANTE)' : 'PAG-LOGIN (ESTUDYANTE)'}</h1>
                        <p className="student-login-subtitle">
                            {isSignup ? 'Gumawa ng account para makapagsimula sa masasayang aralin.' : 'Maligayang pagbabalik sa ating masayang portal!'}
                        </p>
                    </div>

                    <div className="student-login-switch mb-5 flex gap-2 rounded-xl p-1">
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => { setIsSignup(false); setError(''); setConfirmPassword(''); }}
                            className="flex-1 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors"
                            style={{
                                background: !isSignup ? '#ff9f1c' : 'transparent',
                                color: !isSignup ? '#fff' : '#c2410c',
                            }}
                        >
                            Mag-login
                        </button>
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => { setIsSignup(true); setError(''); }}
                            className="flex-1 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors"
                            style={{
                                background: isSignup ? '#ff9f1c' : 'transparent',
                                color: isSignup ? '#fff' : '#c2410c',
                            }}
                        >
                            Mag-sign up
                        </button>
                    </div>

                    {error && (
                        <div className="student-login-error" role="alert">
                            May kailangang ayusin: {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {isSignup && (
                            <div>
                                <label className="student-login-label">Buong Pangalan</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Ilagay ang buong pangalan"
                                    autoComplete="name"
                                    className="student-login-input"
                                    disabled={loading}
                                />
                            </div>
                        )}

                        <div>
                            <label className="student-login-label">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.replace(/[^A-Za-z0-9._-]/g, ''))}
                                placeholder="Ilagay ang username"
                                autoComplete="username"
                                className="student-login-input"
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label className="student-login-label">Password</label>
                            <div className="student-login-password-wrap">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Ilagay ang password"
                                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                                    className="student-login-input student-login-input--password"
                                    disabled={loading}
                                />
                                <button
                                    type="button"
                                    className="student-login-show-password"
                                    onClick={() => setShowPassword((v) => !v)}
                                    disabled={loading}
                                >
                                    {showPassword ? 'Itago' : 'Ipakita'}
                                </button>
                            </div>
                        </div>

                        {isSignup && (
                            <div>
                                <label className="student-login-label">Confirm Password</label>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Ulitin ang password"
                                    autoComplete="new-password"
                                    className="student-login-input"
                                    disabled={loading}
                                />
                            </div>
                        )}

                        <button
                            type="submit"
                            className="student-login-button"
                            disabled={loading}
                        >
                            {loading ? (isSignup ? 'Ginagawa ang account...' : 'Nagla-login...') : (isSignup ? 'Gumawa ng Account' : 'Maglaro na!')}
                        </button>
                    </form>

                    {isSignup && (
                        <p className="student-login-password-note mt-4 text-center text-xs font-semibold">
                            Ang password ay dapat hindi bababa sa 3 karakter.
                            Username: letra, numero, tuldok, underscore, o dash lang.
                        </p>
                    )}

                    <div className="text-center mt-6">
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="student-login-back"
                            disabled={loading}
                        >
                            Bumalik sa Home
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentLoginPage;
