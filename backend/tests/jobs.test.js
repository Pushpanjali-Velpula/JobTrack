const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { after, before, test } = require("node:test");
const dotenv = require("dotenv");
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

const JobApplication = require("../models/JobApplication");
const User = require("../models/User");
let app;
let server;
let baseUrl;
const testUsers = [];

before(async () => {
  await mongoose.connect(testUri);
  await Promise.all([JobApplication.init(), User.init()]);

  app = require("../server");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (let index = 0; index < 2; index += 1) {
    const credentials = {
      name: `Job API Test User ${index + 1}`,
      email: `job-api-${randomUUID()}@example.test`,
      password: "TestPassword123!"
    };
    const response = await request("/api/auth/register", {
      method: "POST",
      body: credentials
    });

    assert.equal(response.status, 201);
    testUsers.push({
      id: response.body.user.id,
      token: response.body.token,
      email: credentials.email
    });
  }
});

after(async () => {
  if (mongoose.connection.readyState === 1 && testUsers.length > 0) {
    const userIds = testUsers.map((user) => user.id);
    await JobApplication.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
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

const request = async (path, { method = "GET", token, body } = {}) => {
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  return {
    status: response.status,
    body: await response.json()
  };
};

const createApplication = async (user, fields) =>
  request("/api/jobs", {
    method: "POST",
    token: user.token,
    body: fields
  });

test("job application CRUD, filters, validation, and user isolation", async (t) => {
  const [owner, otherUser] = testUsers;
  let ownedApplicationId;
  let otherApplicationId;

  await t.test("requires authentication for every job route", async () => {
    const responses = await Promise.all([
      request("/api/jobs"),
      request("/api/jobs/507f1f77bcf86cd799439011"),
      request("/api/jobs/507f1f77bcf86cd799439011", {
        method: "PUT",
        body: { notes: "unauthenticated" }
      }),
      request("/api/jobs/507f1f77bcf86cd799439011", { method: "DELETE" })
    ]);

    assert.deepEqual(
      responses.map((response) => response.status),
      [401, 401, 401, 401]
    );
  });

  await t.test("validates create fields and status", async () => {
    const missingCompany = await createApplication(owner, { role: "Engineer" });
    assert.equal(missingCompany.status, 400);
    assert.match(missingCompany.body.message, /company and role/i);

    const invalidStatus = await createApplication(owner, {
      company: "Example Corp",
      role: "Engineer",
      status: "Pending"
    });
    assert.equal(invalidStatus.status, 400);
    assert.match(invalidStatus.body.message, /status/i);
  });

  await t.test("creates an application owned by the authenticated user", async () => {
    const response = await createApplication(owner, {
      company: "Northwind",
      role: "Software Engineer",
      notes: "Initial application",
      user: otherUser.id
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.company, "Northwind");
    assert.equal(String(response.body.data.user), owner.id);
    ownedApplicationId = response.body.data._id;
  });

  await t.test("creates another user's application for isolation checks", async () => {
    const response = await createApplication(otherUser, {
      company: "Contoso",
      role: "Product Designer",
      status: "Interview"
    });

    assert.equal(response.status, 201);
    otherApplicationId = response.body.data._id;
  });

  await t.test("lists only the authenticated user's applications", async () => {
    const ownerList = await request("/api/jobs", { token: owner.token });
    const otherList = await request("/api/jobs", { token: otherUser.token });

    assert.equal(ownerList.status, 200);
    assert.equal(ownerList.body.count, 1);
    assert.equal(ownerList.body.data[0]._id, ownedApplicationId);
    assert.equal(otherList.status, 200);
    assert.equal(otherList.body.count, 1);
    assert.equal(otherList.body.data[0]._id, otherApplicationId);
  });

  await t.test("searches company and role and filters by status", async () => {
    const companySearch = await request("/api/jobs?search=north", {
      token: owner.token
    });
    const roleSearch = await request("/api/jobs?search=engineer", {
      token: owner.token
    });
    const statusFilter = await request("/api/jobs?status=Applied", {
      token: owner.token
    });
    const invalidStatus = await request("/api/jobs?status=Pending", {
      token: owner.token
    });

    assert.equal(companySearch.status, 200);
    assert.equal(companySearch.body.count, 1);
    assert.equal(roleSearch.status, 200);
    assert.equal(roleSearch.body.count, 1);
    assert.equal(statusFilter.status, 200);
    assert.equal(statusFilter.body.count, 1);
    assert.equal(invalidStatus.status, 400);
  });

  await t.test("reads and updates an owned application", async () => {
    const getResponse = await request(`/api/jobs/${ownedApplicationId}`, {
      token: owner.token
    });
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body.data.company, "Northwind");

    const updateResponse = await request(`/api/jobs/${ownedApplicationId}`, {
      method: "PUT",
      token: owner.token,
      body: {
        status: "Interview",
        notes: "Interview scheduled",
        user: otherUser.id
      }
    });
    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.data.status, "Interview");
    assert.equal(updateResponse.body.data.notes, "Interview scheduled");
    assert.equal(String(updateResponse.body.data.user), owner.id);
  });

  await t.test("rejects malformed IDs and empty updates", async () => {
    const invalidGet = await request("/api/jobs/not-an-id", {
      token: owner.token
    });
    const invalidUpdate = await request("/api/jobs/not-an-id", {
      method: "PUT",
      token: owner.token,
      body: { notes: "x" }
    });
    const invalidDelete = await request("/api/jobs/not-an-id", {
      method: "DELETE",
      token: owner.token
    });
    const emptyUpdate = await request(`/api/jobs/${ownedApplicationId}`, {
      method: "PUT",
      token: owner.token,
      body: { user: otherUser.id }
    });

    assert.equal(invalidGet.status, 400);
    assert.equal(invalidUpdate.status, 400);
    assert.equal(invalidDelete.status, 400);
    assert.equal(emptyUpdate.status, 400);
  });

  await t.test("does not allow reading, updating, or deleting another user's application", async () => {
    const otherRead = await request(`/api/jobs/${otherApplicationId}`, {
      token: owner.token
    });
    const otherUpdate = await request(`/api/jobs/${otherApplicationId}`, {
      method: "PUT",
      token: owner.token,
      body: { notes: "tampered" }
    });
    const otherDelete = await request(`/api/jobs/${otherApplicationId}`, {
      method: "DELETE",
      token: owner.token
    });
    const stillOwned = await request(`/api/jobs/${otherApplicationId}`, {
      token: otherUser.token
    });

    assert.deepEqual(
      [otherRead.status, otherUpdate.status, otherDelete.status],
      [404, 404, 404]
    );
    assert.equal(stillOwned.status, 200);
    assert.notEqual(stillOwned.body.data.notes, "tampered");
  });

  await t.test("deletes an owned application", async () => {
    const deleteResponse = await request(`/api/jobs/${ownedApplicationId}`, {
      method: "DELETE",
      token: owner.token
    });
    const getResponse = await request(`/api/jobs/${ownedApplicationId}`, {
      token: owner.token
    });

    assert.equal(deleteResponse.status, 200);
    assert.equal(getResponse.status, 404);
  });
});
