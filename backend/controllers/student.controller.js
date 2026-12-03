import Student from '../models/Student.js';

const ALLOWED_GAMES = ['memoryMatch', 'spelling', 'letterSounds', 'numberCounting', 'rhymeTime', 'flashCard', 'traceIt'];

function sanitizeProgressPayload(progress) {
    if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
        return null;
    }

    const sanitized = {};

    ALLOWED_GAMES.forEach((gameKey) => {
        const gameProgress = progress[gameKey];
        if (!gameProgress || typeof gameProgress !== 'object' || Array.isArray(gameProgress)) {
            return;
        }

        const cleanEntry = {};
        const plays = Number(gameProgress.plays);
        const bestScore = Number(gameProgress.bestScore);

        if (Number.isFinite(plays) && plays >= 0) {
            cleanEntry.plays = Math.floor(plays);
        }

        if (Number.isFinite(bestScore)) {
            cleanEntry.bestScore = Math.round(bestScore * 100) / 100;
        }

        if (typeof gameProgress.lastPlayed === 'string' && gameProgress.lastPlayed.trim()) {
            cleanEntry.lastPlayed = gameProgress.lastPlayed.trim();
        }

        if (Object.keys(cleanEntry).length > 0) {
            sanitized[gameKey] = cleanEntry;
        }
    });

    return sanitized;
}

// GET /api/student/classmates
export const getClassmates = async (req, res) => {
    try {
        const me = await Student.findById(req.user.id).select('name username teacherId classId progress').populate('classId', 'name teacherId');
        if (!me) {
            return res.status(404).json({ message: 'Student not found.' });
        }

        const activeClassId = me.classId?._id || me.classId || null;
        const classQuery = activeClassId
            ? { classId: activeClassId }
            : (me.teacherId ? { teacherId: me.teacherId } : { _id: me._id });
        const classmates = await Student.find(classQuery)
            .select('name username teacherId classId progress')
            .populate('classId', 'name teacherId')
            .sort({ name: 1 });

        res.json({
            classroom: activeClassId
                ? {
                    id: activeClassId,
                    name: me.classId.name,
                    teacherId: me.classId.teacherId,
                }
                : null,
            students: classmates.map((student) => ({
                id: student._id,
                name: student.name,
                username: student.username,
                classId: student.classId,
                teacherId: student.teacherId,
                progress: student.progress || {},
            })),
        });
    } catch (err) {
        console.error('getClassmates error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// PATCH /api/student/progress
export const updateProgress = async (req, res) => {
    try {
        const sanitizedProgress = sanitizeProgressPayload(req.body?.progress);

        if (!sanitizedProgress || !Object.keys(sanitizedProgress).length) {
            return res.status(400).json({ message: 'No valid progress payload provided.' });
        }

        const student = await Student.findByIdAndUpdate(
            req.user.id,
            { $set: { progress: sanitizedProgress } },
            { new: true, runValidators: false }
        ).select('_id progress teacherId classId');

        if (!student) {
            return res.status(404).json({ message: 'Student not found.' });
        }

        const io = req.app.get('io');
        if (io && (student.classId || student.teacherId)) {
            const roomKeys = new Set();
            if (student.classId) {
                roomKeys.add(`class:${String(student.classId)}`);
            }
            if (student.teacherId) {
                roomKeys.add(`teacher:${String(student.teacherId)}`);
            }

            roomKeys.forEach((roomKey) => io.to(roomKey).emit('progress:update', {
                studentId: String(student._id),
                progress: student.progress || {},
                updatedAt: new Date().toISOString(),
            }));
        }

        res.json({
            message: 'Progress synced.',
            progress: student.progress || {},
        });
    } catch (err) {
        console.error('updateProgress error:', err);
        res.status(500).json({ message: 'Server error.' });
    }
};
