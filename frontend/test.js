const { describe, it, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const http = require("http");

function createBackendStub(version = "cluster") {
  const app = express();
  app.get("/api/hello", (req, res) => {
    res.json({
      message: "Hello from backend!",
      version,
      hostname: "stub-backend",
    });
  });
  return app;
}

function createFrontendApp(backendUrl) {
  const app = express();

  app.get("/", async (req, res) => {
    try {
      const response = await fetch(`${backendUrl}/api/hello`);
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

  return app;
}

describe("Frontend", () => {
  let backendServer;
  let frontendServer;

  after(() => {
    if (backendServer) backendServer.close();
    if (frontendServer) frontendServer.close();
  });

  it("GET /health は status: ok を返す", async () => {
    const app = createFrontendApp("http://localhost:9999");
    frontendServer = app.listen(0);
    const port = frontendServer.address().port;

    const res = await fetch(`http://localhost:${port}/health`);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.status, "ok");

    frontendServer.close();
    frontendServer = null;
  });

  it("backend(cluster) のレスポンスを HTML に埋め込む", async () => {
    const backendApp = createBackendStub("cluster");
    backendServer = backendApp.listen(0);
    const backendPort = backendServer.address().port;

    const frontendApp = createFrontendApp(
      `http://localhost:${backendPort}`
    );
    frontendServer = frontendApp.listen(0);
    const frontendPort = frontendServer.address().port;

    const res = await fetch(`http://localhost:${frontendPort}/`);
    const html = await res.text();

    assert.strictEqual(res.status, 200);
    assert.ok(html.includes("Telepresence Demo"));
    assert.ok(html.includes('"version": "cluster"'));
    assert.ok(html.includes("Hello from backend!"));

    backendServer.close();
    frontendServer.close();
    backendServer = null;
    frontendServer = null;
  });

  it("backend(local) のレスポンスを HTML に埋め込む", async () => {
    const backendApp = createBackendStub("local");
    backendServer = backendApp.listen(0);
    const backendPort = backendServer.address().port;

    const frontendApp = createFrontendApp(
      `http://localhost:${backendPort}`
    );
    frontendServer = frontendApp.listen(0);
    const frontendPort = frontendServer.address().port;

    const res = await fetch(`http://localhost:${frontendPort}/`);
    const html = await res.text();

    assert.strictEqual(res.status, 200);
    assert.ok(html.includes('"version": "local"'));

    backendServer.close();
    frontendServer.close();
    backendServer = null;
    frontendServer = null;
  });

  it("backend に接続できない場合 500 を返す", async () => {
    const frontendApp = createFrontendApp("http://localhost:1");
    frontendServer = frontendApp.listen(0);
    const frontendPort = frontendServer.address().port;

    const res = await fetch(`http://localhost:${frontendPort}/`);

    assert.strictEqual(res.status, 500);

    frontendServer.close();
    frontendServer = null;
  });
});
