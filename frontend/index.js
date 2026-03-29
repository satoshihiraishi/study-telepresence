const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;
const BACKEND_URL = process.env.BACKEND_URL || "http://backend:3001";

app.get("/", async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/hello`);
    const data = await response.json();
    res.send(`
      <html>
      <head><title>Telepresence Demo</title></head>
      <body style="font-family:sans-serif;max-width:600px;margin:40px auto;">
        <h1>Telepresence Demo</h1>
        <h2>Backend Response:</h2>
        <pre>${JSON.stringify(data, null, 2)}</pre>
        <p>Frontend hostname: ${require("os").hostname()}</p>
      </body>
      </html>
    `);
  } catch (err) {
    res.status(500).send(`Backend error: ${err.message}`);
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Frontend listening on port ${PORT}`);
});
