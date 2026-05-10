import dataUser from "../models/dataUser.js";
import { generateToken } from "../utils/generateToken.js";

export const loginUser = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "Username dan password harus diisi" });
        }

        const user = await dataUser.findOne({ username, password });

        if (!user) {
            return res.status(401).json({ message: "Wrong username or password" });
        }

        const token = generateToken(user._id, user.username);

        res.json({ 
            message: "Welcome",
            token: token,
            user: {
                id: user._id,
                username: user.username
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Internal Error" });
    }
};

export const getUser = async (req, res) => {
    try {
        const DataUser = await dataUser.findOne({ 
            username: req.params.user, 
            password: req.params.pass 
        });
        
        if (!DataUser) {
            return res.json({ message: "Wrong username or password" });
        }

        const token = generateToken(DataUser._id, DataUser.username);
        
        res.json({ 
            message: "Welcome",
            token: token,
            user: {
                id: DataUser._id,
                username: DataUser.username
            }
        });
    } catch (error) {
        console.error("Error getting the Data");
        res.json({ message: "Internal Error" });
    }
};

export const verifyUserToken = async (req, res) => {
    try {
        const user = await dataUser.findById(req.user.id).select('-password');
        
        if (!user) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        res.json({ 
            valid: true,
            user: {
                id: user._id,
                username: user.username
            }
        });
    } catch (error) {
        console.error("Verify token error:", error);
        res.status(500).json({ message: "Internal Error" });
    }
};