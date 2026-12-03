import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import '../../StudentPage/studentloginpage.scss';
import './TeacherLoginPage.scss';

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const TeacherLoginPage = () => {
    const navigate = useNavigate();
    const [isSignup, setIsSignup] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (isSignup && !name.trim()) {
            setError('Pakilagay ang buong pangalan.');
            return;
        }

        if (!EMAIL_PATTERN.test(email.trim())) {
            setError('Pakilagay ang tamang email. Bawal ang emoji at ibang simbolo.');
            return;
        }

        if (password.length < 6) {
            setError('Ang password ay dapat hindi bababa sa 6 karakter.');
            return;
        }

        if (isSignup && password !== confirmPassword) {
            setError('Hindi magkapareho ang password at confirm password.');
            return;
        }

        setLoading(true);
        try {
            const data = isSignup
                ? await api.teacherRegister({ name: name.trim(), email: email.trim().toLowerCase(), password })
                : await api.teacherLogin({ email: email.trim().toLowerCase(), password });

            localStorage.setItem('la_token', data.token);
            localStorage.setItem(
                'la_current_session',
                JSON.stringify({
                    type: 'teacher',
                    id: data.user.id,
                    name: data.user.name,
                })
            );

            navigate('/teacher/dashboard');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="teacher-login-root student-login-root min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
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

            <div className="student-login-card w-full max-w-md z-10">
                <div className="text-center mb-8">
                    <div className="student-login-icon teacher-login-icon select-none" aria-hidden="true">🍎</div>
                    <div className="teacher-login-brand">GURO</div>
                    <h1 className="student-login-title">{isSignup ? 'MAG-SIGN UP (GURO)' : 'PAG-LOGIN (GURO)'}</h1>
                    <p className="student-login-subtitle">{isSignup ? 'Gumawa ng teacher account para mamahala ng klase!' : 'Maligayang pagbabalik, guro!'}</p>
                </div>

                <div className="mb-5 flex gap-2 rounded-xl bg-white/60 p-1" style={{ border: '2px solid #93C5FD' }}>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => { setIsSignup(false); setError(''); setConfirmPassword(''); }}
                        className="flex-1 rounded-lg px-3 py-2 text-sm font-extrabold transition-colors"
                        style={{
                            background: !isSignup ? '#2563EB' : 'transparent',
                            color: !isSignup ? '#fff' : '#1E40AF',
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
                            background: isSignup ? '#2563EB' : 'transparent',
                            color: isSignup ? '#fff' : '#1E40AF',
                        }}
                    >
                        Mag-sign up
                    </button>
                </div>

                {error && (
                    <div className="student-login-error" role="alert">
                        Error: {error}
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
                        <label className="student-login-label">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value.replace(/[^A-Za-z0-9._%+-@]/g, ''))}
                            placeholder="guro@paaralan.com"
                            autoComplete="email"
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

                    <button type="submit" className="student-login-button" disabled={loading}>
                        {loading ? (isSignup ? 'Ginagawa ang account...' : 'Nagla-login...') : (isSignup ? 'Gumawa ng Account' : 'Buksan ang Dashboard')}
                    </button>
                </form>

                {isSignup && (
                    <p className="mt-4 text-center text-xs font-semibold" style={{ color: '#1E40AF' }}>
                        Ang password ay dapat hindi bababa sa 6 karakter.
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
    );
};

export default TeacherLoginPage;
