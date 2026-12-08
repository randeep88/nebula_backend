const HomeFeedCache = require("../models/HomeFeedCache");
const RefreshRun = require("../models/RefreshRun");
const { LANGUAGES } = require("../services/homeFeed.service");

const getFeed = async (req, res) => {
  try {
    const { key } = req.params;

    const feed = await HomeFeedCache.findOne({ key }).lean();

    if (!feed) {
      return res.status(404).json({
        success: false,
        message: "Feed is not available yet",
      });
    }
    return res.json({
      success: true,
      key: feed.key,
      items: feed.items,
      songs: feed.songs ?? [],
      itemCount: feed.itemCount,
      lastFetchedAt: feed.lastFetchedAt,
      nextRefreshAt: feed.nextRefreshAt,
    });
  } catch (error) {
    console.error("Get home feed error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch home feed",
    });
  }
};

const getTrending = async (req, res) => {
  const language = (
    req.query.language || "punjabi"
  ).toLowerCase();

  if (!LANGUAGES.includes(language)) {
    return res.status(400).json({
      success: false,
      message: "Unsupported language",
      allowedLanguages: LANGUAGES,
    });
  }

  req.params.key = `trending-${language}`;
  return getFeed(req, res);
};

const getRefreshStatus = async (req, res) => {
  try {
    const [feeds, recentRuns] = await Promise.all([
      HomeFeedCache.find({})
        .select("-items")
        .sort({ key: 1 })
        .lean(),

      RefreshRun.find({})
        .sort({ startedAt: -1 })
        .limit(20)
        .lean(),
    ]);

    return res.json({
      success: true,
      feeds,
      recentRuns,
    });
  } catch (error) {
    console.error("Refresh status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch refresh status",
    });
  }
};

module.exports = {
  getFeed,
  getTrending,
  getRefreshStatus,
};