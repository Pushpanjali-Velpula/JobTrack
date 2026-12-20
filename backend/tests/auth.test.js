const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { after, before, test } = require("node:test");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

dotenv.config({ quiet: true });

const testUri = process.env.MONGO_TEST_URI;
const appUri = process.env.MONGO_URI;
const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = randomBytes(32).toString("hex");

const getDatabaseTarget = (uri) => {
  const parsedUri = new URL(uri);
  return {
    host: parsedUri.host.toLowerCase(),
    database: parsedUri.pathname.replace(/^\/+/, "").split("/")[0] || "test"
  };
};

if (!testUri) {
  throw new Error("Set MONGO_TEST_URI to a separate disposable MongoDB test database");
}

if (
  appUri &&
  JSON.stringify(getDatabaseTarget(testUri)) ===
    JSON.stringify(getDatabaseTarget(appUri))
) {
  throw new Error("MONGO_TEST_URI must point to a database separate from MONGO_URI");
}

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const getJwtSecret = require("../config/jwtSecret");
let app;
let server;
let baseUrl;
let testEmail;

before(async () => {
  await mongoose.connect(testUri);
  await User.init();

  app = require("../server");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (testEmail && mongoose.connection.readyState === 1) {
    await User.deleteOne({ email: testEmail });
  }

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const postJson = async (path, body) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  return {
    status: response.status,
    body: await response.json()
  };
};

const withJwtSecret = (secret, callback) => {
  const originalSecret = process.env.JWT_SECRET;

  if (secret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = secret;
  }

  try {
    callback();
  } finally {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
};

test("JWT_SECRET validation enforces a 32-byte minimum", async (t) => {
  await t.test("rejects a missing secret", () => {
    withJwtSecret(undefined, () => {
      assert.throws(getJwtSecret, {
        code: "JWT_CONFIGURATION_ERROR",
        message: "JWT_SECRET is required"
      });
    });
  });

  await t.test("rejects a 31-byte secret", () => {
    withJwtSecret("a".repeat(31), () => {
      assert.throws(getJwtSecret, {
        code: "JWT_CONFIGURATION_ERROR",
        message: "JWT_SECRET must be at least 32 bytes"
      });
    });
  });

  await t.test("accepts a 32-byte secret", () => {
    withJwtSecret("a".repeat(32), () => {
      assert.equal(getJwtSecret(), "a".repeat(32));
    });
  });
});

test("registration and login endpoints", async (t) => {
  testEmail = `jobtrack-auth-${randomUUID()}@example.test`;
  const password = "TestPassword123!";
  const registration = {
    name: "JobTrack Test User",
    email: testEmail,
    password
  };

  await t.test("registers and never returns a password hash", async () => {
    const response = await postJson("/api/auth/register", registration);

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.user.email, testEmail);
    assert.equal(typeof response.body.token, "string");
    assert.equal("password" in response.body.user, false);
    assert.doesNotMatch(JSON.stringify(response.body), /\$2[aby]\$/);

    const storedUser = await User.findOne({ email: testEmail }).select("+password");
    assert.ok(storedUser.password.startsWith("$2"));
    assert.notEqual(storedUser.password, password);
  });

  await t.test("rejects duplicate registration", async () => {
    const response = await postJson("/api/auth/register", registration);

    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
    assert.match(response.body.message, /already exists/i);
    assert.equal("password" in response.body, false);
  });

  await t.test("logs in with correct credentials", async () => {
    const response = await postJson("/api/auth/login", {
      email: testEmail,
      password
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.user.email, testEmail);
    assert.equal(typeof response.body.token, "string");
    assert.equal("password" in response.body.user, false);
    assert.doesNotMatch(JSON.stringify(response.body), /\$2[aby]\$/);
  });

  await t.test("rejects incorrect credentials", async () => {
    const response = await postJson("/api/auth/login", {
      email: testEmail,
      password: "IncorrectPassword123!"
    });

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Invalid email or password");
  });
});

test("JWT middleware verifies bearer tokens and identifies the user", async (t) => {
  await t.test("attaches the authenticated user ID", () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      algorithm: "HS256"
    });
    const req = {
      get: () => `Bearer ${token}`
    };
    let nextCalled = false;

    authMiddleware(req, {}, () => {
      nextCalled = true;
    });

    assert.deepEqual(req.user, { id: userId });
    assert.equal(nextCalled, true);
  });

  await t.test("rejects invalid tokens", () => {
    let statusCode;
    let responseBody;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      }
    };

    authMiddleware({ get: () => "Bearer invalid-token" }, res, () => {
      assert.fail("next should not be called for an invalid token");
    });

    assert.equal(statusCode, 401);
    assert.equal(responseBody.success, false);
  });
});
