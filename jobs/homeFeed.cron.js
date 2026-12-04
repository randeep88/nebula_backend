const cron = require("node-cron");

const {
  runRefresh,
} = require("../services/homeFeed.service");

const TIMEZONE = "Asia/Kolkata";

const getISTDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

const startHomeFeedCron = () => {
  // Trending: 1st, 11th, 21st
  cron.schedule(
    "0 6 1,11,21 * *",
    async () => {
      const date = getISTDate();

      try {
        const result = await runRefresh({
          feed: "trending",
          runKey: `cron:trending:${date}`,
        });

        console.log("[HomeFeed Cron] Trending:", result);
      } catch (error) {
        console.error("[HomeFeed Cron] Trending failed:", error);
      }
    },
    { timezone: TIMEZONE }
  );

  // Featured playlists: 3rd, 13th, 23rd
  cron.schedule(
    "0 6 3,13,23 * *",
    async () => {
      const date = getISTDate();

      try {
        const result = await runRefresh({
          feed: "featured-playlists",
          runKey: `cron:featured-playlists:${date}`,
        });

        console.log("[HomeFeed Cron] Featured:", result);
      } catch (error) {
        console.error("[HomeFeed Cron] Featured failed:", error);
      }
    },
    { timezone: TIMEZONE }
  );

  // New releases: 5th, 15th, 25th
  cron.schedule(
    "0 6 5,15,25 * *",
    async () => {
      const date = getISTDate();

      try {
        const result = await runRefresh({
          feed: "new-releases",
          runKey: `cron:new-releases:${date}`,
        });

        console.log("[HomeFeed Cron] New releases:", result);
      } catch (error) {
        console.error("[HomeFeed Cron] New releases failed:", error);
      }
    },
    { timezone: TIMEZONE }
  );

  console.log("[HomeFeed Cron] Scheduled successfully");
};

const getNextRefreshAt = (feed) => {
  const days = {
    trending: [1, 11, 21],
    "featured-playlists": [3, 13, 23],
    "new-releases": [5, 15, 25],
  }[feed];

  for (let offset = 1; offset <= 35; offset++) {
    const date = new Date(Date.now() + offset * 86400000);

    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const values = Object.fromEntries(
      parts.map(({ type, value }) => [type, value])
    );

    if (days.includes(Number(values.day))) {
      return new Date(
        `${values.year}-${values.month}-${values.day}T00:30:00.000Z`
      );
    }
  }

  return null;
};

module.exports = startHomeFeedCron;