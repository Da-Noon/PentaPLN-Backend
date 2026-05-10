import jwt from 'jsonwebtoken';

const DEFAULT_EXPIRY = '24h';

export const generateToken = (userId, username) => {
    const payload = { 
        id: userId, 
        username: username 
    };
    
    const secret = process.env.JWT_SECRET;
    const expiresIn = process.env.JWT_EXPIRE || DEFAULT_EXPIRY;
    
    return jwt.sign(payload, secret, { expiresIn });
};

export const verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        console.error('Token verification failed:', error.message);
        return null;
    }
};