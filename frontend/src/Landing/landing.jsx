import React from 'react';
import { useNavigate } from 'react-router-dom';
import studentImg from '../assets/bata.png';
import teacherImg from '../assets/teacher.png';
import adminImg from '../assets/admin1.png';
import ilalimImg from '../assets/ilalim.jpg';
import logo from '../assets/logo.png';
import './landing.scss';

const Landing = () => {
    const navigate = useNavigate();
    return (
        <div className="landing-root">
            <div className="landing-grid-overlay" />

            <div className="landing-stars">
                <div className="landing-star s1" />
                <div className="landing-star s2" />
                <div className="landing-star s3" />
                <div className="landing-star s4" />
                <div className="landing-star s5" />
                <div className="landing-star s6" />
                <div className="landing-star s7" />
            </div>

            <div className="landing-cloud c1" />
            <div className="landing-cloud c2" />
            <div className="landing-cloud c3" />

            <div className="landing-hero">
                <div className="landing-logo-wrap">
                    <img src={logo} alt="Logo" className="landing-logo" />
                </div>
                <div className="landing-chip">Ilalim Elementary School</div>
                <h1 className="landing-title">APLIKASYONG PAGKATUTO</h1>
                <p className="landing-subtitle">Baitang 1 | Pagbasa, tunog, bilang, at masasayang laro</p>
            </div>

            <div className="landing-buttons">


                <button
                    onClick={() => navigate('/student/login')}
                    className="landing-btn landing-btn--student"
                >
                    <div className="landing-btn-bg" style={{ backgroundImage: `url(${ilalimImg})` }} aria-hidden="true" />
                    <div className="landing-btn-icon-wrapper">
                        <div className="landing-btn-bubble" />
                        <img src={studentImg} alt="Ako ay Estudyante" className="landing-btn-logo" />
                    </div>
                    <span className="landing-btn-label">Ako ay Estudyante</span>
                    <span className="landing-btn-note">Matuto, maglaro, at tumuklas ng bagong kaalaman!</span>
                    <span className="landing-btn-pop" aria-hidden="true">
                        <img src={studentImg} alt="" className="landing-btn-pop-img" />
                    </span>
                </button>

                <button
                    onClick={() => navigate('/teacher/login')}
                    className="landing-btn landing-btn--teacher"
                >
                    <div className="landing-btn-bg" style={{ backgroundImage: `url(${ilalimImg})` }} aria-hidden="true" />
                    <div className="landing-btn-icon-wrapper">
                        <div className="landing-btn-bubble" />
                        <img src={teacherImg} alt="Ako ay Guro" className="landing-btn-logo" />
                    </div>
                    <span className="landing-btn-label">Ako ay Guro</span>
                    <span className="landing-btn-note">Pamahalaan ang mga klase at subaybayan ang pagkatuto</span>

                    <span className="landing-btn-pop" aria-hidden="true">
                        <img src={teacherImg} alt="" className="landing-btn-pop-img" />
                    </span>
                </button>

                <button
                    onClick={() => navigate('/admin/login')}
                    className="landing-btn landing-btn--admin"
                >
                    <div className="landing-btn-bg" style={{ backgroundImage: `url(${ilalimImg})` }} aria-hidden="true" />
                    <div className="landing-btn-icon-wrapper">
                        <div className="landing-btn-bubble" />
                        <img src={adminImg} alt="Admin Portal" className="landing-btn-logo" />
                    </div>
                    <span className="landing-btn-label">Ako ay Admin</span>
                    <span className="landing-btn-note">Pamahalaan ang mga account at sistema ng pagkatuto.</span>

                    <span className="landing-btn-pop" aria-hidden="true">
                        <img src={adminImg} alt="" className="landing-btn-pop-img" />
                    </span>
                </button>
            </div>

            <div className="landing-ground" />
        </div>
    );
};

export default Landing;