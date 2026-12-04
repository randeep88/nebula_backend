const express = require("express");

const internalAuth = require("../middlewares/internalAuth.js");
const { refreshOne, refreshAll } = require("../controllers/homeFeedRefresh.controller.js");
const { getRefreshStatus, getTrending, getFeed } = require("../controllers/homeFeed.controller.js");

const router = express.Router();

// Public: MongoDB only
router.get("/trending", getTrending);

router.get("/featured-playlists", (req, res) => {
    req.params.key = "featured-playlists";
    return getFeed(req, res);
});

router.get("/new-releases", (req, res) => {
    req.params.key = "new-releases";
    return getFeed(req, res);
});

// Internal: protected refresh operations
router.post("/internal/refresh/:feed", internalAuth, refreshOne);
router.post("/internal/refresh-all", internalAuth, refreshAll);

router.get("/internal/refresh-status", internalAuth, getRefreshStatus);

module.exports = router;