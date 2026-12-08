const apiSh = require("../config/apiSh");
const HomeFeedCache = require("../models/HomeFeedCache");
const RefreshRun = require("../models/RefreshRun");

const LANGUAGES = (
  process.env.HOME_FEED_LANGUAGES || "hindi,punjabi,english"
)
  .split(",")
  .map((language) => language.trim().toLowerCase())
  .filter(Boolean);

const isValidResponse = (data) => {
  return (
    data &&
    data.success !== false &&
    Array.isArray(data.items)
  );
};

const axios = require("axios");

const SONG_API = process.env.SONG_API_BASE; // API 2 ka base URL

const resolveSongByLink = async (link) => {
  const { data } = await axios.get(`${SONG_API}/songs`, {
    params: { link },
    timeout: 15000,
  });
  const raw = data?.data ?? data;
  return Array.isArray(raw) ? raw[0] : raw;
};

const resolveFeedItems = async (items) => {
  const songItems = items.filter((i) => i.type === "song" && i.url);

  const resolved = [];
  for (let i = 0; i < songItems.length; i += 5) {
    const batch = songItems.slice(i, i + 5);
    const results = await Promise.allSettled(
      batch.map((item) => resolveSongByLink(item.url)),
    );
    results.forEach((r, idx) => {
      if (r.status === "fulfilled" && r.value?.id) {
        resolved.push(r.value);
      } else {
        console.warn("Resolve failed:", batch[idx].url, r.reason?.response?.status);
      }
    });
  }

  const others = items.filter((i) => i.type !== "song");
  return { songs: resolved, others };
};

module.exports = { resolveSongByLink, resolveFeedItems };

const saveFeed = async (key, items, nextRefreshAt, songs = []) => {
  return HomeFeedCache.findOneAndUpdate(
    { key },
    {
      $set: {
        items,
        songs,
        itemCount: items.length,
        lastFetchedAt: new Date(),
        nextRefreshAt,
        status: "success",
        source: "api.sh",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const fetchFromApiSh = async (endpoint, params = {}) => {
  const { data } = await apiSh.get(endpoint, { params });

  if (!isValidResponse(data)) {
    throw new Error(
      data?.error || `Invalid API response from ${endpoint}`
    );
  }

  return data;
};

// Trending: 3 API calls per refresh cycle
const refreshTrending = async (nextRefreshAt) => {
  const results = [];

  for (const language of LANGUAGES) {
    const data = await fetchFromApiSh("/jiosaavn/v1/trending", {
      type: "song",
      language,
    });

    const { songs } = await resolveFeedItems(data.items);

    await saveFeed(`trending-${language}`, data.items, nextRefreshAt, songs);

    results.push({
      key: `trending-${language}`,
      rawCount: data.items.length,
      resolvedCount: songs.length,
      creditsUsed: data.credits_used,
    });
  }

  return results;
};

// Featured Playlists: 1 API call per refresh cycle
const refreshFeaturedPlaylists = async (nextRefreshAt) => {
  const data = await fetchFromApiSh(
    "/jiosaavn/v1/featured-playlists",
    {
      language: LANGUAGES.join(","),
      page: 1,
      limit: 50,
    }
  );

  await saveFeed(
    "featured-playlists",
    data.items,
    nextRefreshAt
  );

  return {
    key: "featured-playlists",
    count: data.items.length,
    creditsUsed: data.credits_used,
  };
};

const resolveFeedItemsInOrder = async (items) => {
  const songItems = items.filter((i) => i.type === "song" && i.url);
  const resolvedByUrl = new Map();

  for (let i = 0; i < songItems.length; i += 5) {
    const batch = songItems.slice(i, i + 5);
    const results = await Promise.allSettled(
      batch.map((item) => resolveSongByLink(item.url)),
    );
    results.forEach((r, idx) => {
      if (r.status === "fulfilled" && r.value?.id) {
        resolvedByUrl.set(batch[idx].url, r.value);
      } else {
        console.warn("Resolve failed:", batch[idx].url, r.reason?.response?.status);
      }
    });
  }

  return items
    .map((item) => {
      if (item.type !== "song") return item;
      return resolvedByUrl.get(item.url) ?? null;
    })
    .filter(Boolean);
};

const refreshNewReleases = async (nextRefreshAt) => {
  const data = await fetchFromApiSh("/jiosaavn/v1/new-releases", {
    language: LANGUAGES.join(","),
    page: 1,
    limit: 100,
  });

  const items = await resolveFeedItemsInOrder(data.items);

  await saveFeed("new-releases", items, nextRefreshAt, []);

  return {
    key: "new-releases",
    rawCount: data.items.length,
    savedCount: items.length,
    creditsUsed: data.credits_used,
  };
};

const refreshHandlers = {
  trending: refreshTrending,
  "featured-playlists": refreshFeaturedPlaylists,
  "new-releases": refreshNewReleases,
};

const runRefresh = async ({
  feed,
  runKey,
  nextRefreshAt,
}) => {
  const handler = refreshHandlers[feed];

  if (!handler) {
    throw new Error(`Unknown feed: ${feed}`);
  }

  // Atomic unique run creation: only one process can own this slot.
  try {
    await RefreshRun.create({
      runKey,
      feed,
      status: "running",
      startedAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      return {
        skipped: true,
        reason: "This refresh slot has already been executed",
      };
    }

    throw error;
  }

  try {
    const result = await handler(nextRefreshAt);

    await RefreshRun.updateOne(
      { runKey },
      {
        $set: {
          status: "success",
          completedAt: new Date(),
        },
      }
    );

    return {
      skipped: false,
      feed,
      result,
    };
  } catch (error) {
    await RefreshRun.updateOne(
      { runKey },
      {
        $set: {
          status: "failed",
          completedAt: new Date(),
          error: error.message,
        },
      }
    );

    throw error;
  }
};

module.exports = {
  refreshHandlers,
  runRefresh,
  LANGUAGES,
};