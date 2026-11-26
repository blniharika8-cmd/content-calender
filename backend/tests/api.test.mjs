import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';

let mongod;
let server;
let baseUrl;

before(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_integration_tests';
  process.env.JWT_EXPIRES_IN = '1d';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
});

async function api(pathname, { method = 'GET', token, body, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

describe('Content Calendar API', () => {
  it('reports healthy database connection', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.db, 'connected');
  });

  it('registers, logs in, prevents duplicate email, and fetches current user', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.com', password: 'password123' },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.email, 'asha@example.com');

    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Two', email: 'asha@example.com', password: 'password123' },
    });
    assert.equal(dup.status, 409);

    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'asha@example.com', password: 'wrongpassword' },
    });
    assert.equal(badLogin.status, 401);

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'asha@example.com', password: 'password123' },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);

    const me = await api('/api/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.name, 'Asha Rao');
  });

  it('enforces auth, CRUD, image upload, filtering, stats, and per-user isolation', async () => {
    const unauth = await api('/api/posts');
    assert.equal(unauth.status, 401);

    const userA = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'User A', email: 'a@example.com', password: 'password123' },
    });
    const userB = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'User B', email: 'b@example.com', password: 'password123' },
    });
    const tokenA = userA.data.token;
    const tokenB = userB.data.token;

    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const form = new FormData();
    form.append('title', 'Product Launch Reel');
    form.append('description', 'Announcing v2.0 features for creators.');
    form.append('platform', 'Instagram');
    form.append('status', 'Scheduled');
    form.append('scheduledAt', futureDate);
    form.append('hashtags', '#launch, #product');
    // Minimal valid 1x1 PNG bytes
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'tiny.png');

    const created = await api('/api/posts', {
      method: 'POST',
      token: tokenA,
      body: form,
      isFormData: true,
    });
    assert.equal(created.status, 201);
    const postId = created.data.post._id;
    assert.ok(created.data.post.imageUrl.startsWith('/uploads/'));
    assert.deepEqual(created.data.post.hashtags, ['#launch', '#product']);

    const uploadedFile = path.join(UPLOADS_DIR, path.basename(created.data.post.imageUrl));
    assert.equal(fs.existsSync(uploadedFile), true);

    // Create second post for User A
    const second = await api('/api/posts', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'LinkedIn Thought Piece',
        description: 'Lessons from shipping weekly.',
        platform: 'LinkedIn',
        status: 'Draft',
        scheduledAt: new Date(Date.now() + 172800000).toISOString(),
        hashtags: 'growth, saas',
      },
    });
    assert.equal(second.status, 201);

    // User B cannot access User A's post
    const forbiddenGet = await api(`/api/posts/${postId}`, { token: tokenB });
    assert.equal(forbiddenGet.status, 404);
    const forbiddenDelete = await api(`/api/posts/${postId}`, {
      method: 'DELETE',
      token: tokenB,
    });
    assert.equal(forbiddenDelete.status, 404);

    // Filtering
    const filtered = await api('/api/posts?platform=Instagram&status=Scheduled&search=Launch', {
      token: tokenA,
    });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.posts.length, 1);

    // Stats
    const stats = await api('/api/posts/stats', { token: tokenA });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.counts.total, 2);
    assert.equal(stats.data.counts.scheduled, 1);
    assert.equal(stats.data.counts.draft, 1);
    assert.equal(stats.data.upcoming.length, 1);

    // Update
    const updated = await api(`/api/posts/${postId}`, {
      method: 'PUT',
      token: tokenA,
      body: { status: 'Published', title: 'Product Launch Reel Updated' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.post.status, 'Published');

    // Delete cleans up uploaded file
    const deleted = await api(`/api/posts/${postId}`, { method: 'DELETE', token: tokenA });
    assert.equal(deleted.status, 200);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(fs.existsSync(uploadedFile), false);
  });
});
