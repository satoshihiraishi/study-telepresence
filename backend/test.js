const { describe, it, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");

function createApp(env = {}) {
  const app = express();

  app.get("/api/hello", (req, res) => {
    res.json({
      message: "Hello from backend!",
      version: env.APP_VERSION || "cluster",
      hostname: require("os").hostname(),
    });
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}

describe("Backend API", () => {
  let server;

  after(() => {
    if (server) server.close();
  });

  it("GET /api/health は status: ok を返す", async () => {
    const app = createApp();
    server = app.listen(0);
    const port = server.address().port;

    const res = await fetch(`http://localhost:${port}/api/health`);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.status, "ok");
  });

  it("GET /api/hello はデフォルトで version: cluster を返す", async () => {
    const app = createApp();
    server = app.listen(0);
    const port = server.address().port;

    const res = await fetch(`http://localhost:${port}/api/hello`);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.message, "Hello from backend!");
    assert.strictEqual(data.version, "cluster");
    assert.ok(data.hostname);

    server.close();
  });

  it("APP_VERSION=local のとき version: local を返す", async () => {
    const app = createApp({ APP_VERSION: "local" });
    server = app.listen(0);
    const port = server.address().port;

    const res = await fetch(`http://localhost:${port}/api/hello`);
    const data = await res.json();

    assert.strictEqual(data.version, "local");

    server.close();
  });

  it("APP_VERSION=staging のとき version: staging を返す", async () => {
    const app = createApp({ APP_VERSION: "staging" });
    server = app.listen(0);
    const port = server.address().port;

    const res = await fetch(`http://localhost:${port}/api/hello`);
    const data = await res.json();

    assert.strictEqual(data.version, "staging");

    server.close();
  });
});
