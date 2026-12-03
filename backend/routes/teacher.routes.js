import express from 'express';
import { getStudents, getAvailableStudents, createStudent, linkStudentToClass, linkManyStudentsToClass, importStudents, unlinkStudentFromClass, deleteStudent } from '../controllers/teacher.controller.js';
import { protect } from '../utils/auth.middleware.js';

const router = express.Router();

router.use(protect('teacher'));

router.get('/students', getStudents);
router.get('/students/available', getAvailableStudents);
router.post('/students', createStudent);
router.post('/students/link', linkStudentToClass);
router.post('/students/link-many', linkManyStudentsToClass);
router.post('/students/import', importStudents);
router.patch('/students/:id/unlink', unlinkStudentFromClass);
router.delete('/students/:id', deleteStudent);

export default router;
