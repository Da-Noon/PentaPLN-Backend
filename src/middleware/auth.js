import jwt from 'jsonwebtoken';

const TOKEN_PREFIX = 'Bearer ';

const extractToken = (authHeader) => {
    if (!authHeader) {
        return null;
    }
    
    return authHeader.startsWith(TOKEN_PREFIX) 
        ? authHeader.slice(TOKEN_PREFIX.length) 
        : authHeader;
};

export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = extractToken(authHeader);

    if (!token) {
        return res.status(401).json({ 
            message: 'Token tidak ditemukan, akses ditolak' 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        console.error('JWT Error:', error.message);
        
        return res.status(403).json({ 
            message: 'Token tidak valid atau sudah kadaluarsa' 
        });
    }
};