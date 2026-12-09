const express = require("express");

const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware.js");
const adminOnly = require("../middlewares/adminOnly.middleware.js");
const { getAppVersion, updateAppVersion } = require("../controllers/appVersion.controller.js");

router.get("/version", authMiddleware, getAppVersion);

router.put(
    "/version",
    authMiddleware,
    adminOnly,
    updateAppVersion
);

module.exports = router;
