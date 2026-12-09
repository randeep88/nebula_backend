const mongoose = require("mongoose");

const appVersionSchema = new mongoose.Schema({
  platform: {
    type: String,
    default: "android",
  },
  latestVersion: {
    type: String,
    required: true,
  },
  minimumVersion: {
    type: String,
    required: true,
    default: "1.0.0"
  },
  updateUrl: {
    type: String,
    required: true,
  },
  releaseNotes: [String],
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("AppVersion", appVersionSchema);