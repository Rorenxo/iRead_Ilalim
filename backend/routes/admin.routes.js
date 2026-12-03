import express from 'express';
import {
    adminLogin,
    createAdminStudent,
    createClassroom,
    createGameLevel,
    deleteGameLevel,
    getAdminOverview,
    getAllStudents,
    getClassrooms,
    getGameLevels,
    getPublicGameLevels,
    getPublicClassrooms,
    getTeachers,
    importAdminStudents,
    linkStudentsToTeacher,
    unlinkAdminStudent,
    updateClassroom,
    updateGameLevel,
} from '../controllers/admin.controller.js';
import { protect } from '../utils/auth.middleware.js';

const router = express.Router();

router.post('/auth/login', adminLogin);
router.get('/classrooms/public', getPublicClassrooms);
router.get('/game-levels/public/:gameId', getPublicGameLevels);

router.use(protect('admin'));

router.get('/overview', getAdminOverview);
router.get('/classrooms', getClassrooms);
router.post('/classrooms', createClassroom);
router.patch('/classrooms/:id', updateClassroom);
router.get('/teachers', getTeachers);
router.get('/students', getAllStudents);
router.post('/students', createAdminStudent);
router.post('/students/import', importAdminStudents);
router.post('/students/link', linkStudentsToTeacher);
router.patch('/students/:id/unlink', unlinkAdminStudent);

router.get('/game-levels', getGameLevels);
router.post('/game-levels', createGameLevel);
router.patch('/game-levels/:id', updateGameLevel);
router.delete('/game-levels/:id', deleteGameLevel);

export default router;
