import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Student from '../models/Student.js';

const MAX_IMPORT_STUDENTS = 200;
const MAX_BULK_LINK_STUDENTS = 300;
const MAX_BULK_LINK_USERNAMES = 500;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

function normalizeStudentInput(row = {}, fallbackRowNumber = null) {
    const name = String(row.name ?? row.Name ?? row.fullName ?? row['Full Name'] ?? '').trim();
    const username = String(row.username ?? row.Username ?? row.userName ?? row['User Name'] ?? '').trim().toLowerCase();
    const password = String(row.password ?? row.Password ?? row.pass ?? row.Pass ?? '').trim();
    const rowNumber = Number.isInteger(row.rowNumber) ? row.rowNumber : fallbackRowNumber;

    return { name, username, password, rowNumber };
}

// ── GET /api/teacher/students ──────────────────────────────────────
export const getStudents = async (req, res) => {
    try {
        const students = await Student.find({ teacherId: req.user.id }).select('-password');
        res.json(students);
    } catch (err) {
        console.error('getStudents error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── GET /api/teacher/students/available ───────────────────────────
export const getAvailableStudents = async (req, res) => {
    try {
        const students = await Student.find({
            teacherId: null,
            name: { $exists: true, $ne: '' },
            username: { $exists: true, $ne: '' },
        })
            .select('name username')
            .sort({ name: 1, username: 1 });

        res.json(students);
    } catch (err) {
        console.error('getAvailableStudents error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── POST /api/teacher/students ─────────────────────────────────────
export const createStudent = async (req, res) => {
    try {
        const { name, username, password } = req.body;

        if (!name?.trim() || !username?.trim() || !password?.trim()) {
            return res.status(400).json({ message: 'All fields are required.' });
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
            password,
            classId: null,
            teacherId: req.user.id,
        });

        res.status(201).json({
            id: student._id,
            name: student.name,
            username: student.username,
        });
    } catch (err) {
        console.error('createStudent error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── POST /api/teacher/students/link ───────────────────────────────
export const linkStudentToClass = async (req, res) => {
    try {
        const username = String(req.body?.username || '').trim().toLowerCase();
        const studentId = String(req.body?.studentId || '').trim();

        if (!username && !studentId) {
            return res.status(400).json({ message: 'Student username or student ID is required.' });
        }

        if (studentId && !mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({ message: 'Invalid student ID.' });
        }

        const student = studentId
            ? await Student.findById(studentId)
            : await Student.findOne({ username });

        if (!student) {
            return res.status(404).json({ message: 'Student not found.' });
        }

        if (!student.name || !student.username) {
            return res.status(400).json({ message: 'Only student accounts can be added to class.' });
        }

        if (student.teacherId) {
            if (String(student.teacherId) === String(req.user.id)) {
                return res.status(409).json({ message: 'Student is already in your class.' });
            }
            return res.status(409).json({ message: 'Student is already assigned to another teacher.' });
        }

        student.teacherId = req.user.id;
        student.classId = null;
        await student.save();

        res.json({
            message: 'Student successfully added to your class.',
            student: {
                id: student._id,
                name: student.name,
                username: student.username,
            },
        });
    } catch (err) {
        console.error('linkStudentToClass error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── POST /api/teacher/students/link-many ──────────────────────────
export const linkManyStudentsToClass = async (req, res) => {
    try {
        const rawIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds : [];
        const rawUsernames = Array.isArray(req.body?.usernames) ? req.body.usernames : [];
        const studentIds = [...new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))];
        const usernames = [...new Set(rawUsernames.map((username) => String(username || '').trim().toLowerCase()).filter(Boolean))];

        if (!studentIds.length && !usernames.length) {
            return res.status(400).json({ message: 'At least one student ID or username is required.' });
        }

        if (studentIds.length > MAX_BULK_LINK_STUDENTS) {
            return res.status(400).json({ message: `Please link ${MAX_BULK_LINK_STUDENTS} students or fewer at a time.` });
        }

        if (usernames.length > MAX_BULK_LINK_USERNAMES) {
            return res.status(400).json({ message: `Please link ${MAX_BULK_LINK_USERNAMES} usernames or fewer at a time.` });
        }

        const invalidIds = studentIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
        if (invalidIds.length) {
            return res.status(400).json({ message: 'One or more student IDs are invalid.' });
        }

        const query = [];
        if (studentIds.length) {
            query.push({ _id: { $in: studentIds } });
        }
        if (usernames.length) {
            query.push({ username: { $in: usernames } });
        }

        const students = await Student.find(query.length === 1 ? query[0] : { $or: query });
        const studentById = new Map(students.map((student) => [String(student._id), student]));
        const studentByUsername = new Map(students.map((student) => [student.username, student]));

        const toLinkById = new Map();
        const skipped = [];

        const queueStudentForLink = (student, source = {}) => {
            const id = String(student._id);

            if (!student.name || !student.username) {
                skipped.push({ ...source, reason: 'Only student accounts can be added.' });
                return;
            }

            if (student.teacherId) {
                if (String(student.teacherId) === String(req.user.id)) {
                    skipped.push({ ...source, reason: 'Already in your class.' });
                    return;
                }

                skipped.push({ ...source, reason: 'Already assigned to another teacher.' });
                return;
            }

            if (!toLinkById.has(id)) {
                student.classId = null;
                student.teacherId = req.user.id;
                toLinkById.set(id, student);
            }
        };

        studentIds.forEach((id) => {
            const student = studentById.get(id);

            if (!student) {
                skipped.push({ studentId: id, reason: 'Student not found.' });
                return;
            }

            queueStudentForLink(student, { studentId: id, username: student.username });
        });

        usernames.forEach((username) => {
            const student = studentByUsername.get(username);

            if (!student) {
                skipped.push({ username, reason: 'No existing student account found for this username.' });
                return;
            }

            queueStudentForLink(student, { studentId: String(student._id), username });
        });

        const toLink = [...toLinkById.values()];

        if (toLink.length) {
            await Promise.all(toLink.map((student) => student.save()));
        }

        const requestedCount = studentIds.length + usernames.length;
        const linkedCount = toLink.length;
        const skippedCount = skipped.length;

        res.json({
            message: `Added ${linkedCount} student${linkedCount === 1 ? '' : 's'} to class.${skippedCount ? ` Could not add ${skippedCount}.` : ''}`,
            students: toLink.map((student) => ({
                id: student._id,
                name: student.name,
                username: student.username,
            })),
            summary: {
                requested: requestedCount,
                requestedById: studentIds.length,
                requestedByUsername: usernames.length,
                linked: linkedCount,
                skipped: skippedCount,
            },
            skipped,
        });
    } catch (err) {
        console.error('linkManyStudentsToClass error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const importStudents = async (req, res) => {
    try {
        const incomingStudents = Array.isArray(req.body.students) ? req.body.students : [];

        if (!incomingStudents.length) {
            return res.status(400).json({ message: 'Please upload at least one student row.' });
        }

        if (incomingStudents.length > MAX_IMPORT_STUDENTS) {
            return res.status(400).json({ message: `Please import ${MAX_IMPORT_STUDENTS} students or fewer at a time.` });
        }

        const seenUsernames = new Set();
        const normalizedStudents = [];
        const skipped = [];

        incomingStudents.forEach((row, index) => {
            const normalized = normalizeStudentInput(row, index + 2);

            if (!normalized.name || !normalized.username || !normalized.password) {
                skipped.push({
                    rowNumber: normalized.rowNumber,
                    username: normalized.username || '(missing username)',
                    reason: 'Missing name, username, or password.',
                });
                return;
            }

            if (normalized.password.length < 3) {
                skipped.push({
                    rowNumber: normalized.rowNumber,
                    username: normalized.username,
                    reason: 'Password must be at least 3 characters.',
                });
                return;
            }

            if (!USERNAME_PATTERN.test(normalized.username)) {
                skipped.push({
                    rowNumber: normalized.rowNumber,
                    username: normalized.username,
                    reason: 'Username can only use letters, numbers, dots, underscores, and dashes.',
                });
                return;
            }

            if (seenUsernames.has(normalized.username)) {
                skipped.push({
                    rowNumber: normalized.rowNumber,
                    username: normalized.username,
                    reason: 'Duplicate username in the uploaded file.',
                });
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

        const usernames = normalizedStudents.map((student) => student.username);
        const existingStudents = await Student.find({ username: { $in: usernames } }).select('username');
        const existingUsernames = new Set(existingStudents.map((student) => student.username));

        const studentsToCreate = normalizedStudents.filter((student) => {
            if (existingUsernames.has(student.username)) {
                skipped.push({
                    rowNumber: student.rowNumber,
                    username: student.username,
                    reason: 'Username already exists.',
                });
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
                teacherId: req.user.id,
            }))
        );

        const createdStudents = await Student.insertMany(hashedStudents, { ordered: false });

        res.status(201).json({
            message: `Imported ${createdStudents.length} student${createdStudents.length === 1 ? '' : 's'} successfully.`,
            students: createdStudents.map((student) => ({
                id: student._id,
                name: student.name,
                username: student.username,
            })),
            summary: {
                received: incomingStudents.length,
                created: createdStudents.length,
                skipped: skipped.length,
            },
            skipped,
        });
    } catch (err) {
        console.error('importStudents error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── PATCH /api/teacher/students/:id/unlink ─────────────────────────
export const unlinkStudentFromClass = async (req, res) => {
    try {
        const student = await Student.findOne({
            _id: req.params.id,
            teacherId: req.user.id,
        });

        if (!student) {
            return res.status(404).json({ message: 'Student not found in your class.' });
        }

        student.teacherId = null;
        student.classId = null;
        await student.save();

        res.json({
            message: 'Student removed from your class.',
            student: {
                id: student._id,
                name: student.name,
                username: student.username,
            },
        });
    } catch (err) {
        console.error('unlinkStudentFromClass error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// ── DELETE /api/teacher/students/:id ─────────────────────────────
export const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findOneAndDelete({
            _id: req.params.id,
            teacherId: req.user.id,
        });
        if (!student) {
            return res.status(404).json({ message: 'Student not found or not yours.' });
        }
        res.json({ message: 'Student removed.' });
    } catch (err) {
        console.error('deleteStudent error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};
