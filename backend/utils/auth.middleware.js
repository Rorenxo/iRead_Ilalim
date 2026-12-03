import jwt from 'jsonwebtoken';

export const protect = (role) => (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Not authorized. No token.' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (role && decoded.role !== role) {
            return res.status(403).json({ message: 'Forbidden. Wrong role.' });
        }
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ message: 'Invalid or expired token.' });
    }
};
