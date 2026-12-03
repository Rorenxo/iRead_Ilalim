import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import GameLevel from '../models/GameLevel.js';
import Classroom from '../models/Classroom.js';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin.newilalim@ilalim.edu.ph';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Eduph.Ilalim.Admin+2026';
const MAX_IMPORT_STUDENTS = 200;
const MAX_BULK_LINK_STUDENTS = 300;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
const GAME_IDS = new Set([
    'memory-match',
    'spelling',
    'letter-sounds',
    'number-counting',
    'rhyme-time',
    'flash-cards',
    'trace-it',
]);

const signAdminToken = () =>
    jwt.sign({ id: 'default-admin', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '7d' });

function normalizeStudentInput(row = {}, fallbackRowNumber = null) {
    const name = String(row.name ?? row.Name ?? row.fullName ?? row['Full Name'] ?? '').trim();
    const username = String(row.username ?? row.Username ?? row.userName ?? row['User Name'] ?? '').trim().toLowerCase();
    const password = String(row.password ?? row.Password ?? row.pass ?? row.Pass ?? '').trim();
    const classId = String(row.classId ?? row.ClassId ?? row.class ?? row.Class ?? '').trim();
    const teacherId = String(row.teacherId ?? row.TeacherId ?? row.teacher ?? row.Teacher ?? '').trim();
    const rowNumber = Number.isInteger(row.rowNumber) ? row.rowNumber : fallbackRowNumber;

    return { name, username, password, classId, teacherId, rowNumber };
}

function validateGameId(gameId) {
    const normalizedGameId = String(gameId || '').trim().toLowerCase();
    return GAME_IDS.has(normalizedGameId) ? normalizedGameId : '';
}

export const adminLogin = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        if (email !== ADMIN_EMAIL.toLowerCase() || password !== ADMIN_PASSWORD) {
            return res.status(401).json({ message: 'Invalid admin email or password.' });
        }

        res.json({
            token: signAdminToken(),
            user: {
                id: 'default-admin',
                name: 'Admin',
                email: ADMIN_EMAIL,
                role: 'admin',
            },
        });
    } catch (err) {
        console.error('adminLogin error:', err);
        res.status(500).json({ message: 'Server error. Please try again.' });
    }
};

export const getAdminOverview = async (req, res) => {
    try {
        const [students, teachers, gameLevels, classrooms] = await Promise.all([
            Student.countDocuments(),
            Teacher.countDocuments(),
            GameLevel.countDocuments(),
            Classroom.countDocuments(),
        ]);

        res.json({ students, teachers, gameLevels, classrooms });
    } catch (err) {
        console.error('getAdminOverview error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getClassrooms = async (req, res) => {
    try {
        const classrooms = await Classroom.find()
            .populate('teacherId', 'name email')
            .sort({ createdAt: -1 });

        res.json(classrooms);
    } catch (err) {
        console.error('getClassrooms error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getPublicClassrooms = async (req, res) => {
    try {
        const classrooms = await Classroom.find({ isActive: true })
            .populate('teacherId', 'name email')
            .sort({ name: 1 });

        res.json(classrooms);
    } catch (err) {
        console.error('getPublicClassrooms error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const createClassroom = async (req, res) => {
    try {
        const name = String(req.body?.name || '').trim();
        const description = String(req.body?.description || '').trim();
        const teacherId = String(req.body?.teacherId || '').trim();

        if (!name || !teacherId) {
            return res.status(400).json({ message: 'Class name and teacher are required.' });
        }

        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).json({ message: 'Invalid teacher ID.' });
        }

        const teacher = await Teacher.findById(teacherId).select('_id name email');
        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found.' });
        }

        const duplicate = await Classroom.findOne({ teacherId, name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } });
        if (duplicate) {
            return res.status(409).json({ message: 'A class with this name already exists for that teacher.' });
        }

        const classroom = await Classroom.create({ name, description, teacherId });
        const populated = await Classroom.findById(classroom._id).populate('teacherId', 'name email');
        res.status(201).json(populated);
    } catch (err) {
        console.error('createClassroom error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const updateClassroom = async (req, res) => {
    try {
        const classroomId = String(req.params?.id || '').trim();
        const teacherId = String(req.body?.teacherId || '').trim();

        if (!mongoose.Types.ObjectId.isValid(classroomId)) {
            return res.status(400).json({ message: 'Invalid class ID.' });
        }

        if (!teacherId || !mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).json({ message: 'Valid teacher ID is required.' });
        }

        const classroom = await Classroom.findById(classroomId);
        if (!classroom) {
            return res.status(404).json({ message: 'Class not found.' });
        }

        const teacher = await Teacher.findById(teacherId).select('_id name email');
        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found.' });
        }

        classroom.teacherId = teacher._id;
        await classroom.save();

        await Student.updateMany(
            { classId: classroom._id },
            { $set: { teacherId: classroom.teacherId } }
        );

        const populated = await Classroom.findById(classroom._id).populate('teacherId', 'name email');
        res.json(populated);
    } catch (err) {
        console.error('updateClassroom error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getTeachers = async (req, res) => {
    try {
        const teachers = await Teacher.find().select('name email').sort({ name: 1, email: 1 });
        res.json(teachers);
    } catch (err) {
        console.error('getTeachers error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getAllStudents = async (req, res) => {
    try {
        const students = await Student.find()
            .select('-password')
            .populate('classId', 'name teacherId')
            .populate('teacherId', 'name email')
            .sort({ createdAt: -1 });

        res.json(students);
    } catch (err) {
        console.error('getAllStudents error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const createAdminStudent = async (req, res) => {
    try {
        const { name, username, password } = req.body;
        const classId = String(req.body?.classId || '').trim() || null;
        const teacherId = String(req.body?.teacherId || '').trim() || null;

        if (!name?.trim() || !username?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const normalizedUsername = username.toLowerCase().trim();
        if (!USERNAME_PATTERN.test(normalizedUsername)) {
            return res.status(400).json({ message: 'Username can only use letters, numbers, dots, underscores, and dashes.' });
        }

        if (classId && !mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).json({ message: 'Invalid class ID.' });
        }

        if (teacherId && !mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).json({ message: 'Invalid teacher ID.' });
        }

        let classroom = null;
        if (classId) {
            classroom = await Classroom.findById(classId).select('_id teacherId isActive');
            if (!classroom || !classroom.isActive) {
                return res.status(404).json({ message: 'Class not found.' });
            }
        } else if (teacherId) {
            const teacherExists = await Teacher.exists({ _id: teacherId });
            if (!teacherExists) {
                return res.status(404).json({ message: 'Teacher not found.' });
            }
        }

        const exists = await Student.findOne({ username: normalizedUsername });
        if (exists) {
            return res.status(409).json({ message: 'Username already taken. Choose another.' });
        }

        const student = await Student.create({
            name: name.trim(),
            username: normalizedUsername,
            password,
            classId: classroom ? classroom._id : null,
            teacherId: classroom ? classroom.teacherId : teacherId,
        });

        const populated = await Student.findById(student._id).select('-password').populate('classId', 'name teacherId').populate('teacherId', 'name email');
        res.status(201).json(populated);
    } catch (err) {
        console.error('createAdminStudent error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const importAdminStudents = async (req, res) => {
    try {
        const incomingStudents = Array.isArray(req.body.students) ? req.body.students : [];
        const defaultClassId = String(req.body?.classId || '').trim();
        const defaultTeacherId = String(req.body?.teacherId || '').trim();

        if (!incomingStudents.length) {
            return res.status(400).json({ message: 'Please upload at least one student row.' });
        }

        if (incomingStudents.length > MAX_IMPORT_STUDENTS) {
            return res.status(400).json({ message: `Please import ${MAX_IMPORT_STUDENTS} students or fewer at a time.` });
        }

        if (defaultClassId && !mongoose.Types.ObjectId.isValid(defaultClassId)) {
            return res.status(400).json({ message: 'Invalid class ID.' });
        }

        if (defaultTeacherId && !mongoose.Types.ObjectId.isValid(defaultTeacherId)) {
            return res.status(400).json({ message: 'Invalid teacher ID.' });
        }

        const normalizedStudents = [];
        const skipped = [];
        const seenUsernames = new Set();

        incomingStudents.forEach((row, index) => {
            const normalized = normalizeStudentInput(row, index + 2);
            normalized.classId = normalized.classId || defaultClassId || null;
            normalized.teacherId = normalized.teacherId || defaultTeacherId || null;

            if (!normalized.name || !normalized.username || !normalized.password) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username || '(missing username)', reason: 'Missing name, username, or password.' });
                return;
            }

            if (normalized.password.length < 3) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username, reason: 'Password must be at least 3 characters.' });
                return;
            }

            if (!USERNAME_PATTERN.test(normalized.username)) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username, reason: 'Username can only use letters, numbers, dots, underscores, and dashes.' });
                return;
            }

            if (normalized.classId && !mongoose.Types.ObjectId.isValid(normalized.classId)) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username, reason: 'Invalid class ID.' });
                return;
            }

            if (normalized.teacherId && !mongoose.Types.ObjectId.isValid(normalized.teacherId)) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username, reason: 'Invalid teacher ID.' });
                return;
            }

            if (seenUsernames.has(normalized.username)) {
                skipped.push({ rowNumber: normalized.rowNumber, username: normalized.username, reason: 'Duplicate username in the uploaded file.' });
                return;
            }

            seenUsernames.add(normalized.username);
            normalizedStudents.push(normalized);
        });

        if (!normalizedStudents.length) {
            return res.status(400).json({
                message: 'No valid student rows were found in the uploaded file.',
                summary: { received: incomingStudents.length, created: 0, skipped: skipped.length },
                skipped,
            });
        }

        const classIds = [...new Set(normalizedStudents.map((student) => student.classId).filter(Boolean))];
        if (classIds.length) {
            const classrooms = await Classroom.find({ _id: { $in: classIds } }).select('_id teacherId isActive');
            const classroomMap = new Map(classrooms.map((classroom) => [String(classroom._id), classroom]));

            normalizedStudents.forEach((student) => {
                if (!student.classId) return;

                const classroom = classroomMap.get(String(student.classId));
                if (!classroom || !classroom.isActive) {
                    skipped.push({ rowNumber: student.rowNumber, username: student.username, reason: 'Class not found.' });
                    student.skip = true;
                    return;
                }

                student.teacherId = classroom.teacherId || student.teacherId || null;
            });
        }

        const teacherIds = [...new Set(normalizedStudents.map((student) => student.teacherId).filter(Boolean))];
        if (teacherIds.length) {
            const teachers = await Teacher.find({ _id: { $in: teacherIds } }).select('_id');
            const foundTeacherIds = new Set(teachers.map((teacher) => String(teacher._id)));
            normalizedStudents.forEach((student) => {
                if (student.teacherId && !foundTeacherIds.has(String(student.teacherId))) {
                    skipped.push({ rowNumber: student.rowNumber, username: student.username, reason: 'Teacher not found.' });
                    student.skip = true;
                }
            });
        }

        const validStudents = normalizedStudents.filter((student) => !student.skip);
        const usernames = validStudents.map((student) => student.username);
        const existingStudents = await Student.find({ username: { $in: usernames } }).select('username');
        const existingUsernames = new Set(existingStudents.map((student) => student.username));
        const studentsToCreate = validStudents.filter((student) => {
            if (existingUsernames.has(student.username)) {
                skipped.push({ rowNumber: student.rowNumber, username: student.username, reason: 'Username already exists.' });
                return false;
            }
            return true;
        });

        if (!studentsToCreate.length) {
            return res.status(409).json({
                message: 'All uploaded usernames already exist or were skipped.',
                summary: { received: incomingStudents.length, created: 0, skipped: skipped.length },
                skipped,
            });
        }

        const hashedStudents = await Promise.all(
            studentsToCreate.map(async (student) => ({
                name: student.name,
                username: student.username,
                password: await bcrypt.hash(student.password, 10),
                classId: student.classId || null,
                teacherId: student.teacherId || null,
            }))
        );

        const createdStudents = await Student.insertMany(hashedStudents, { ordered: false });
        res.status(201).json({
            message: `Imported ${createdStudents.length} student${createdStudents.length === 1 ? '' : 's'} successfully.`,
            students: createdStudents,
            summary: { received: incomingStudents.length, created: createdStudents.length, skipped: skipped.length },
            skipped,
        });
    } catch (err) {
        console.error('importAdminStudents error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const linkStudentsToTeacher = async (req, res) => {
    try {
        const classId = String(req.body?.classId || '').trim();
        const teacherId = String(req.body?.teacherId || '').trim();
        const rawIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds : [];
        const studentIds = [...new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))];

        if (!classId && !teacherId) {
            return res.status(400).json({ message: 'Valid class ID or teacher ID is required.' });
        }

        if (classId && !mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).json({ message: 'Invalid class ID.' });
        }

        if (teacherId && !mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(400).json({ message: 'Valid teacher ID is required.' });
        }

        if (!studentIds.length) {
            return res.status(400).json({ message: 'At least one student is required.' });
        }

        if (studentIds.length > MAX_BULK_LINK_STUDENTS) {
            return res.status(400).json({ message: `Please link ${MAX_BULK_LINK_STUDENTS} students or fewer at a time.` });
        }

        const invalidIds = studentIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
        if (invalidIds.length) {
            return res.status(400).json({ message: 'One or more student IDs are invalid.' });
        }

        let classroom = null;
        if (classId) {
            classroom = await Classroom.findById(classId).select('_id name teacherId isActive');
            if (!classroom || !classroom.isActive) {
                return res.status(404).json({ message: 'Class not found.' });
            }
        } else {
            const teacher = await Teacher.findById(teacherId).select('name email');
            if (!teacher) {
                return res.status(404).json({ message: 'Teacher not found.' });
            }
        }

        const result = await Student.updateMany(
            { _id: { $in: studentIds } },
            classroom
                ? { $set: { classId: classroom._id, teacherId: classroom.teacherId } }
                : { $set: { teacherId, classId: null } }
        );
        res.json({
            message: classroom
                ? `Added ${result.modifiedCount} student${result.modifiedCount === 1 ? '' : 's'} to ${classroom.name}.`
                : `Added ${result.modifiedCount} student${result.modifiedCount === 1 ? '' : 's'} to class.`,
            modified: result.modifiedCount,
        });
    } catch (err) {
        console.error('linkStudentsToTeacher error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const unlinkAdminStudent = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid student ID.' });
        }

        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found.' });
        }

        student.teacherId = null;
        student.classId = null;
        await student.save();
        res.json({ message: 'Student removed from class.' });
    } catch (err) {
        console.error('unlinkAdminStudent error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getGameLevels = async (req, res) => {
    try {
        const gameId = req.query.gameId ? validateGameId(req.query.gameId) : '';
        const query = gameId ? { gameId } : {};
        const levels = await GameLevel.find(query).sort({ gameId: 1, createdAt: -1 });
        res.json(levels);
    } catch (err) {
        console.error('getGameLevels error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const createGameLevel = async (req, res) => {
    try {
        const gameId = validateGameId(req.body?.gameId);
        const title = String(req.body?.title || '').trim();
        const description = String(req.body?.description || '').trim();
        const payload = req.body?.payload && typeof req.body.payload === 'object' ? req.body.payload : {};

        if (!gameId) {
            return res.status(400).json({ message: 'Please choose a valid game.' });
        }

        if (!title) {
            return res.status(400).json({ message: 'Level title is required.' });
        }

        const level = await GameLevel.create({ gameId, title, description, payload, isActive: true });
        res.status(201).json(level);
    } catch (err) {
        console.error('createGameLevel error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const updateGameLevel = async (req, res) => {
    try {
        const updates = {};
        if (req.body?.title !== undefined) updates.title = String(req.body.title || '').trim();
        if (req.body?.description !== undefined) updates.description = String(req.body.description || '').trim();
        if (req.body?.payload !== undefined) updates.payload = req.body.payload && typeof req.body.payload === 'object' ? req.body.payload : {};
        if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

        const level = await GameLevel.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!level) {
            return res.status(404).json({ message: 'Game level not found.' });
        }

        res.json(level);
    } catch (err) {
        console.error('updateGameLevel error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const deleteGameLevel = async (req, res) => {
    try {
        const level = await GameLevel.findByIdAndDelete(req.params.id);
        if (!level) {
            return res.status(404).json({ message: 'Game level not found.' });
        }

        res.json({ message: 'Game level deleted.' });
    } catch (err) {
        console.error('deleteGameLevel error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getPublicGameLevels = async (req, res) => {
    try {
        const gameId = validateGameId(req.params.gameId);
        if (!gameId) {
            return res.status(400).json({ message: 'Invalid game.' });
        }

        const levels = await GameLevel.find({ gameId, isActive: true }).sort({ createdAt: 1 });
        res.json(levels);
    } catch (err) {
        console.error('getPublicGameLevels error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};
