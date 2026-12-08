const mongoose = require("mongoose");

const HomeFeedCacheSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    items: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    lastFetchedAt: {
      type: Date,
      default: null,
    },

    nextRefreshAt: {
      type: Date,
      default: null,
    },

    itemCount: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["success", "pending", "failed"],
      default: "pending",
    },

    source: {
      type: String,
      default: "api.sh",
    },

    songs: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "HomeFeedCache",
  HomeFeedCacheSchema
);