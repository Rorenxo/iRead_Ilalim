import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import Classroom from '../models/Classroom.js';

const signToken = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

// ── POST /api/auth/teacher/register ──────────────────────────────
export const teacherRegister = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name?.trim() || !email?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }
        if (!EMAIL_PATTERN.test(email.trim())) {
            return res.status(400).json({ message: 'Please enter a valid email without emoji or unsupported symbols.' });
        }

        const exists = await Teacher.findOne({ email: email.toLowerCase().trim() });
        if (exists) {
            return res.status(409).json({ message: 'Email already registered. Please log in.' });
        }

        const teacher = await Teacher.create({ name: name.trim(), email: email.toLowerCase().trim(), password });
        const token = signToken(teacher._id, 'teacher');

        res.status(201).json({
            token,
            user: { id: teacher._id, name: teacher.name, email: teacher.email, role: 'teacher' },
        });
    } catch (err) {
        console.error('teacherRegister error:', err);
        res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// ── POST /api/auth/teacher/login ──────────────────────────────────
export const teacherLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const teacher = await Teacher.findOne({ email: email.toLowerCase().trim() });
        if (!teacher) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const isMatch = await teacher.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const token = signToken(teacher._id, 'teacher');

        res.json({
            token,
            user: { id: teacher._id, name: teacher.name, email: teacher.email, role: 'teacher' },
        });
    } catch (err) {
        console.error('teacherLogin error:', err);
        res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// ── POST /api/auth/student/register ──────────────────────────────
export const studentRegister = async (req, res) => {
    try {
        const { name, username, password } = req.body;

        if (!name?.trim() || !username?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        if (password.trim().length < 3) {
            return res.status(400).json({ message: 'Password must be at least 3 characters.' });
        }

        const normalizedUsername = username.toLowerCase().trim();
        if (!USERNAME_PATTERN.test(normalizedUsername)) {
            return res.status(400).json({ message: 'Username can only use letters, numbers, dots, underscores, and dashes.' });
        }

        const exists = await Student.findOne({ username: normalizedUsername });
        if (exists) {
            return res.status(409).json({ message: 'Username already taken. Choose another.' });
        }

        const student = await Student.create({
            name: name.trim(),
            username: normalizedUsername,
            password: password.trim(),
            classId: null,
            teacherId: null,
        });

        const token = signToken(student._id, 'student');

        res.status(201).json({
            token,
            user: {
                id: student._id,
                name: student.name,
                username: student.username,
                role: 'student',
                classId: student.classId,
                teacherId: student.teacherId,
            },
        });
    } catch (err) {
        console.error('studentRegister error:', err);
        res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

// ── POST /api/auth/student/login ──────────────────────────────────
export const studentLogin = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const student = await Student.findOne({ username: username.toLowerCase().trim() });
        if (!student) {
            return res.status(401).json({ message: 'Wrong username or password. Ask your teacher!' });
        }

        const isMatch = await student.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Wrong username or password. Ask your teacher!' });
        }

        const token = signToken(student._id, 'student');

        res.json({
            token,
            user: {
                id: student._id,
                name: student.name,
                username: student.username,
                role: 'student',
                classId: student.classId || null,
                teacherId: student.teacherId,
            },
        });
    } catch (err) {
        console.error('studentLogin error:', err);
        res.status(500).json({ message: 'Server error. Please try again.' });
    }
};
