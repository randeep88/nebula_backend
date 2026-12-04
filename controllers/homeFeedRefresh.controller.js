const {
  runRefresh,
  refreshHandlers,
} = require("../services/homeFeed.service");

const getNextRefreshDate = (feed) => {
  const days = {
    trending: [1, 11, 21],
    "featured-playlists": [3, 13, 23],
    "new-releases": [5, 15, 25],
  }[feed];

  for (let offset = 1; offset <= 35; offset++) {
    const candidate = new Date(
      Date.now() + offset * 86400000
    );

    const istDate = new Date(
      candidate.toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
      })
    );

    if (days.includes(istDate.getDate())) {
      const dateString = candidate.toLocaleDateString(
        "en-CA",
        { timeZone: "Asia/Kolkata" }
      );

      // 00:30 UTC = 06:00 IST
      return new Date(`${dateString}T00:30:00.000Z`);
    }
  }

  return null;
};

const refreshOne = async (req, res) => {
  try {
    const { feed } = req.params;

    if (!refreshHandlers[feed]) {
      return res.status(400).json({
        success: false,
        message: "Invalid feed",
      });
    }

    const result = await runRefresh({
      feed,
      runKey: `manual:${feed}:${Date.now()}`,
      nextRefreshAt: getNextRefreshDate(feed),
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Manual refresh error:", error);

    return res.status(502).json({
      success: false,
      message: "Refresh failed. Existing cached data is preserved.",
      error: error.message,
    });
  }
};

const refreshAll = async (req, res) => {
  const feeds = [
    "trending",
    "featured-playlists",
    "new-releases",
  ];

  const results = [];

  for (const feed of feeds) {
    try {
      const result = await runRefresh({
        feed,
        runKey: `manual:${feed}:${Date.now()}`,
        nextRefreshAt: getNextRefreshDate(feed),
      });

      results.push({ feed, ...result });
    } catch (error) {
      results.push({
        feed,
        success: false,
        error: error.message,
      });
    }
  }

  return res.json({
    success: results.every((item) => item.success !== false),
    results,
  });
};

module.exports = {
  refreshOne,
  refreshAll,
};