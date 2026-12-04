const axios = require("axios");

const apiSh = axios.create({
  baseURL: process.env.APISH_BASE_URL || "https://api.api.sh",
  timeout: 30000,
  headers: {
    "x-api-key": process.env.APISH_KEY,
  },
});

module.exports = apiSh;