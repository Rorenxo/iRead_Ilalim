const BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:3000/api').replace(/\/$/, '');

function getToken() {
    return localStorage.getItem('la_token') || '';
}

async function request(path, options = {}) {
    const res = await fetch(`${BASE}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
            ...(options.headers || {}),
        },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed.');
    return data;
}

export const api = {
    teacherRegister: (body) => request('/auth/teacher/register', { method: 'POST', body: JSON.stringify(body) }),
    teacherLogin: (body) => request('/auth/teacher/login', { method: 'POST', body: JSON.stringify(body) }),
    adminLogin: (body) => request('/admin/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    studentRegister: (body) => request('/auth/student/register', { method: 'POST', body: JSON.stringify(body) }),
    studentLogin: (body) => request('/auth/student/login', { method: 'POST', body: JSON.stringify(body) }),
    getPublicClassrooms: () => request('/admin/classrooms/public'),
    syncStudentProgress: (progress) => request('/student/progress', { method: 'PATCH', body: JSON.stringify({ progress }) }),
    getStudentClassmates: () => request('/student/classmates'),

    getStudents: () => request('/teacher/students'),
    getAvailableStudents: () => request('/teacher/students/available'),
    createStudent: (body) => request('/teacher/students', { method: 'POST', body: JSON.stringify(body) }),
    linkStudentToClass: (payload) => request('/teacher/students/link', { method: 'POST', body: JSON.stringify(payload) }),
    linkManyStudentsToClass: (payload) => {
        const body = Array.isArray(payload)
            ? { studentIds: payload }
            : {
                studentIds: Array.isArray(payload?.studentIds) ? payload.studentIds : [],
                usernames: Array.isArray(payload?.usernames) ? payload.usernames : [],
            };

        return request('/teacher/students/link-many', { method: 'POST', body: JSON.stringify(body) });
    },
    importStudents: (students) => request('/teacher/students/import', { method: 'POST', body: JSON.stringify({ students }) }),
    unlinkStudentFromClass: (id) => request(`/teacher/students/${id}/unlink`, { method: 'PATCH' }),
    deleteStudent: (id) => request(`/teacher/students/${id}`, { method: 'DELETE' }),

    getAdminOverview: () => request('/admin/overview'),
    getAdminClassrooms: () => request('/admin/classrooms'),
    getAdminTeachers: () => request('/admin/teachers'),
    getAdminStudents: () => request('/admin/students'),
    createAdminStudent: (body) => request('/admin/students', { method: 'POST', body: JSON.stringify(body) }),
    createAdminClassroom: (body) => request('/admin/classrooms', { method: 'POST', body: JSON.stringify(body) }),
    updateAdminClassroom: (id, body) => request(`/admin/classrooms/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    importAdminStudents: (students, classId = '', teacherId = '') => request('/admin/students/import', { method: 'POST', body: JSON.stringify({ students, classId, teacherId }) }),
    linkAdminStudentsToClass: (classId, studentIds) => request('/admin/students/link', { method: 'POST', body: JSON.stringify({ classId, studentIds }) }),
    linkAdminStudentsToTeacher: (teacherId, studentIds) => request('/admin/students/link', { method: 'POST', body: JSON.stringify({ teacherId, studentIds }) }),
    unlinkAdminStudent: (id) => request(`/admin/students/${id}/unlink`, { method: 'PATCH' }),
    getAdminGameLevels: (gameId = '') => request(`/admin/game-levels${gameId ? `?gameId=${encodeURIComponent(gameId)}` : ''}`),
    createAdminGameLevel: (body) => request('/admin/game-levels', { method: 'POST', body: JSON.stringify(body) }),
    updateAdminGameLevel: (id, body) => request(`/admin/game-levels/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    deleteAdminGameLevel: (id) => request(`/admin/game-levels/${id}`, { method: 'DELETE' }),
    getPublicGameLevels: (gameId) => request(`/admin/game-levels/public/${encodeURIComponent(gameId)}`),
};
