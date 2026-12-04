const mongoose = require("mongoose");

const RefreshRunSchema = new mongoose.Schema(
  {
    runKey: {
      type: String,
      required: true,
      unique: true,
    },

    feed: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["running", "success", "failed"],
      default: "running",
    },

    startedAt: Date,
    completedAt: Date,
    error: String,
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("RefreshRun", RefreshRunSchema);