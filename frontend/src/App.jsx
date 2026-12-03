import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Landing from './Landing/landing';
import StudentLoginPage from './StudentPage/studentloginpage';
import StudentDashboard from './StudentPage/StudentDashboard/studentdashboard';
import TeacherLoginPage from './TeacherPage/LoginPage/TeacherLoginPage';
import TeacherDashboard from './TeacherPage/Dashboard/teacherdashboard';
import { AdminDashboard, AdminLogin } from './AdminPage/AdminPortal';
import MemoryMatch from './Games/MemoryMatch/memorymatch';
import SpellingGame from './Games/SpellingGame/spellinggame';
import LetterSounds from './Games/LetterSounds/lettersounds';
import NumberCounting from './Games/NumberCounting/numbercounting';
import RhymeTime from './Games/RhymeTime/rhymetime';
import FlashCard from './Games/FlashCard/flashcard';
import TraceIt from './Games/TraceIt/traceit';
import InstallPrompt from './components/InstallPrompt';

const App = () => {
    return (
        <Router>
            <InstallPrompt />
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/student/login" element={<StudentLoginPage />} />
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/teacher/login" element={<TeacherLoginPage />} />
                <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/games/memory-match" element={<MemoryMatch />} />
                <Route path="/games/spelling" element={<SpellingGame />} />
                <Route path="/games/letter-sounds" element={<LetterSounds />} />
                <Route path="/games/number-counting" element={<NumberCounting />} />
                <Route path="/games/rhyme-time" element={<RhymeTime />} />
                <Route path="/games/flash-cards" element={<FlashCard />} />
                <Route path="/games/trace-it" element={<TraceIt />} />
            </Routes>
        </Router>
    );
};

export default App;
