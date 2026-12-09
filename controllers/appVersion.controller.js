const jwt = require("jsonwebtoken");
require("dotenv").config();
const AppVersion = require("../models/appVersion.model.js");

const getAppVersion = async (req, res) => {
    try {
        const appVersion = await AppVersion.findOne();

        if (!appVersion) {
            return res.status(404).json({
                success: false,
                msg: "App Version not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: appVersion,
            msg: "Fetched App Version Successfully",
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            msg: "Error occurred while fetching app version",
            error: err.message,
        });
    }
};

const updateAppVersion = async (req, res) => {
    try {
        const { latestVersion, minimumVersion, updateUrl, releaseNotes } = req.body;

        if (!latestVersion || !minimumVersion || !updateUrl) {
            return res.status(400).json({
                success: false,
                msg: "Latest version, minimum version and update URL are required",
            });
        }

        const appVersion = await AppVersion.findOneAndUpdate(
            {},
            {
                latestVersion,
                minimumVersion,
                updateUrl,
                releaseNotes,
                updatedAt: new Date(),
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            data: appVersion,
            msg: "App Version Updated Successfully",
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            msg: "Error occurred while updating app version",
            error: err.message,
        });
    }
};

module.exports = {
    getAppVersion,
    updateAppVersion,
};

module.exports = {
    getAppVersion,
    updateAppVersion,
};
