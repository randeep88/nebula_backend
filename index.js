const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();
const cors = require("cors");
const sharp = require("sharp");

const startHomeFeedCron = require("./jobs/homeFeed.cron.js");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const allowedOrigins = [
  "https://nebula-frontend-one.vercel.app",
  "https://nebula-music.netlify.app",
  // "http://localhost:5173",
  // "http://localhost:8081",
  // "http://192.168.1.36:8081",
  // "exp://192.168.1.36:8081",
  // "exp://192.168.1.36:19000",
  // "exp://192.168.1.36:19006",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (process.env.NODE_ENV !== "production") {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-internal-token",
    ],
  }),
);

// Routes
app.use("/home", require("./routes/homeFeed.routes.js"));
app.use("/auth", require("./routes/auth.route.js"));
app.use("/library", require("./routes/library.route.js"));
app.use("/playlist", require("./routes/myplaylist.route.js"));

// Dominant color
app.get("/dominant-color", async (req, res) => {
  try {
    const { url } = req.query;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: "Image URL is required",
      });
    }

    const imageUrl = new URL(url);

    if (
      imageUrl.protocol !== "https:" ||
      !["images.unsplash.com", "c.saavncdn.com"].includes(
        imageUrl.hostname
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid image URL",
      });
    }

    const response = await fetch(imageUrl, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error("Unable to fetch image");
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { data, info } = await sharp(buffer)
      .resize(100, 100)
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = [];

    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const brightness = (r + g + b) / 3;
      const saturation = max === 0 ? 0 : (max - min) / max;

      if (brightness > 180 || brightness < 25) continue;
      if (saturation < 0.25) continue;

      pixels.push({ r, g, b, saturation, brightness });
    }

    if (!pixels.length) {
      return res.json({ color: "#444444" });
    }

    pixels.sort((a, b) => {
      const scoreA =
        a.saturation * 0.7 + (1 - a.brightness / 255) * 0.3;

      const scoreB =
        b.saturation * 0.7 + (1 - b.brightness / 255) * 0.3;

      return scoreB - scoreA;
    });

    const topCount = Math.max(1, Math.floor(pixels.length * 0.1));
    const topPixels = pixels.slice(0, topCount);

    const avgR = Math.round(
      topPixels.reduce((s, p) => s + p.r, 0) / topCount
    );

    const avgG = Math.round(
      topPixels.reduce((s, p) => s + p.g, 0) / topCount
    );

    const avgB = Math.round(
      topPixels.reduce((s, p) => s + p.b, 0) / topCount
    );

    const hex = `#${((1 << 24) + (avgR << 16) + (avgG << 8) + avgB)
      .toString(16)
      .slice(1)}`;

    return res.json({ color: hex });
  } catch (err) {
    console.log("Dominant color error:", err.message);

    return res.json({ color: "#000000" });
  }
});

app.get("/health", (req, res) => {
  return res.json({
    status: "OK",
    message: "Server is healthy. Running good...",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const HomeFeedCache = require("./models/HomeFeedCache.js");
    const RefreshRun = require("./models/RefreshRun.js");

    await Promise.all([
      HomeFeedCache.init(),
      RefreshRun.init(),
    ]);

    console.log("MongoDB connected");

    startHomeFeedCron();

    app.listen(PORT, () => {
      console.log(`Server is listening at port ${PORT}`);
    });
  } catch (err) {
    console.error("Server startup error:", err);
    process.exit(1);
  }
};

startServer();