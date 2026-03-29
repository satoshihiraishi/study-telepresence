const express = require("express");
const app = express();
const PORT = process.env.PORT || 3001;

app.get("/api/hello", (req, res) => {
  res.json({
    message: "Hello from backend!",
    version: process.env.APP_VERSION || "cluster",
    hostname: require("os").hostname(),
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
