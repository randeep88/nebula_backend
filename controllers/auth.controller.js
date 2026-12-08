
const jwt = require("jsonwebtoken");
require("dotenv").config();

const User = require("../models/user.model.js");
const {
  hashPassword,
  verifyPassword,
} = require("../utils/password.js");

const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "365d",
  });
};

const safeUser = (user) => {
  const userObject = user.toObject();
  delete userObject.password;
  return userObject;
};

const register = async (req, res) => {
  try {
    const { username, email, password, profilePic } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        msg: "Username, email and password are required",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        msg: "User already exists, try login",
      });
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await User.create({
      username,
      email,
      profilePic: req.file ? req.file.path : profilePic,
      password: hashedPassword,
    });

    const token = generateToken({
      userId: newUser._id,
    });

    res.status(201).json({
      token,
      user: safeUser(newUser),
      msg: "User registered successfully",
    });

  } catch (err) {
    res.status(500).json({
      msg: "Getting error in user registration",
      error: err.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        msg: "Username and password are required",
      });
    }

    const trimmedUsername = username.trim();

    const user = await User.findOne({
      username: trimmedUsername,
    });

    if (!user) {
      return res.status(404).json({
        msg: "User not found",
      });
    }

    const isMatch = await verifyPassword(
      user.password,
      password
    );

    if (!isMatch) {
      return res.status(400).json({
        msg: "Invalid password",
      });
    }

    const payload = {
      userId: user._id,
      username: user.username,
      email: user.email,
      profilePic: user.profilePic,
    };

    const token = generateToken(payload);

    res.json({
      token,
      user: safeUser(user),
    });

  } catch (err) {
    res.status(500).json({
      msg: "Error logging in",
      error: err.message,
    });
  }
};

const me = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        msg: "User not found",
      });
    }

    res.status(200).json(safeUser(user));

  } catch (err) {
    res.status(500).json({
      msg: "Server error",
      error: err.message,
    });
  }
};

const userUpdate = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { username, profilePic } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        msg: "User not found",
      });
    }

    user.username = username || user.username;

    if (req.file) {
      user.profilePic = req.file.path;
    } else if (profilePic) {
      user.profilePic = profilePic;
    }

    await user.save();

    res.status(200).json({
      msg: "User updated successfully",
      user: safeUser(user),
    });

  } catch (err) {
    res.status(500).json({
      msg: "Server error",
      error: err.message,
    });
  }
};

module.exports = {
  login,
  register,
  me,
  userUpdate,
};
