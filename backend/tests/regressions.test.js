process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'devtrack_test_secret_key';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const {
  parseValidDate,
  getUtcStartOfDay,
  getUtcDateKey,
  isTaskOverdue,
} = require('../utils/validators');

const TEST_MONGO_URI =
  process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/devtrack_test';

describe('DevTrack Bug Fix Regression Tests', () => {
  let userToken = '';
  let projectId = '';

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
    ]);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Regression Tester',
      email: 'regression@devtrack.io',
      password: 'InitialPass123!',
    });
    assert.equal(regRes.status, 201);
    userToken = regRes.body.data.token;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Regression Project',
        description: 'Project for regression verification',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        status: 'Active',
      });
    assert.equal(projRes.status, 201);
    projectId = projRes.body.data.project._id;
  });

  after(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
    ]);
    await mongoose.connection.close();
  });

  describe('Bug 1: Password change keeps valid JWT session intact', () => {
    it('rejects incorrect current password with 400 (not 401) and keeps session valid', async () => {
      const badPwdRes = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'WrongCurrentPassword!',
          newPassword: 'UpdatedPass456!',
        });

      assert.equal(badPwdRes.status, 400);
      assert.equal(badPwdRes.body.success, false);
      assert.match(badPwdRes.body.message, /current password is incorrect/i);

      // Existing JWT token must still authenticate cleanly
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.user.email, 'regression@devtrack.io');
    });

    it('updates password when current password is correct and new password works for login', async () => {
      const updateRes = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'InitialPass123!',
          newPassword: 'UpdatedPass456!',
        });

      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.success, true);

      const oldLoginRes = await request(app).post('/api/auth/login').send({
        email: 'regression@devtrack.io',
        password: 'InitialPass123!',
      });
      assert.equal(oldLoginRes.status, 401);

      const newLoginRes = await request(app).post('/api/auth/login').send({
        email: 'regression@devtrack.io',
        password: 'UpdatedPass456!',
      });
      assert.equal(newLoginRes.status, 200);
      assert.ok(newLoginRes.body.data.token);
      userToken = newLoginRes.body.data.token;
    });

    it('still rejects invalid or expired JWTs with 401', async () => {
      const invalidRes = await request(app)
        .put('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.value')
        .send({ name: 'Should Fail' });

      assert.equal(invalidRes.status, 401);
      assert.equal(invalidRes.body.success, false);
    });
  });

  describe('Bug 2: Timezone-independent overdue calculations', () => {
    it('classifies today, yesterday, tomorrow, and completed past tasks identically in UTC and America/New_York', () => {
      const validatorsPath = path.resolve(__dirname, '../utils/validators.js');
      const evalScript = `
        const assert = require('node:assert/strict');
        const { getUtcStartOfDay, getUtcDateKey, isTaskOverdue } = require(${JSON.stringify(
          validatorsPath
        )});

        // Deterministic instant: 2026-12-17 15:00 UTC (10:00 AM EST in America/New_York)
        const refMorningNy = new Date('2026-12-17T15:00:00.000Z');
        // Deterministic instant: 2026-12-17 03:00 UTC (10:00 PM Dec 16 EST in America/New_York)
        const refEveningNy = new Date('2026-12-17T03:00:00.000Z');

        for (const ref of [refMorningNy, refEveningNy]) {
          assert.equal(getUtcDateKey(ref), '2026-12-17');
          assert.equal(getUtcStartOfDay(ref).toISOString(), '2026-12-17T00:00:00.000Z');

          // Task due today -> NOT overdue
          assert.equal(isTaskOverdue('2026-12-17T00:00:00.000Z', 'Todo', ref), false);
          assert.equal(isTaskOverdue('2026-12-17T00:00:00.000Z', 'In Progress', ref), false);

          // Task due yesterday -> overdue when incomplete
          assert.equal(isTaskOverdue('2026-12-16T00:00:00.000Z', 'Todo', ref), true);
          assert.equal(isTaskOverdue('2026-12-16T00:00:00.000Z', 'In Progress', ref), true);

          // Task due tomorrow -> NOT overdue
          assert.equal(isTaskOverdue('2026-12-18T00:00:00.000Z', 'Todo', ref), false);

          // Completed task with past due date -> NOT overdue
          assert.equal(isTaskOverdue('2026-12-15T00:00:00.000Z', 'Completed', ref), false);
        }
      `;

      for (const tz of ['UTC', 'America/New_York']) {
        execFileSync(process.execPath, ['-e', evalScript], {
          env: { ...process.env, TZ: tz },
          stdio: 'pipe',
        });
      }
    });

    it('keeps dashboard overdueTasks count consistent with task-list overdue classification across timezones', async (t) => {
      // Deterministic fixed clock: 2026-12-17T15:00:00.000Z (10:00 AM America/New_York)
      // At this instant, local midnight in America/New_York is 2026-12-17T05:00:00.000Z,
      // which previously caused tasks due on 2026-12-17T00:00:00.000Z to be marked overdue.
      const fixedNow = new Date('2026-12-17T15:00:00.000Z');

      await Task.deleteMany({ project: projectId });

      const tasksPayload = [
        { title: 'Due Today', dueDate: '2026-12-17', status: 'Todo', priority: 'High' },
        { title: 'Due Yesterday', dueDate: '2026-12-16', status: 'In Progress', priority: 'Medium' },
        { title: 'Due Tomorrow', dueDate: '2026-12-18', status: 'Todo', priority: 'Low' },
        { title: 'Completed Past Due', dueDate: '2026-12-15', status: 'Completed', priority: 'High' },
      ];

      for (const item of tasksPayload) {
        const res = await request(app)
          .post('/api/tasks')
          .set('Authorization', `Bearer ${userToken}`)
          .send({ ...item, project: projectId });
        assert.equal(res.status, 201);
      }

      // Freeze Date only during dashboard stats evaluation so MongoDB driver timers aren't disturbed beforehand
      t.mock.timers.enable({ apis: ['Date'], now: fixedNow.getTime() });
      const statsRes = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${userToken}`);
      t.mock.timers.reset();

      assert.equal(statsRes.status, 200);
      assert.equal(statsRes.body.data.summary.totalTasks, 4);
      // Only "Due Yesterday" (2026-12-16, In Progress) should be counted as overdue
      assert.equal(statsRes.body.data.summary.overdueTasks, 1);

      const tasksRes = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${userToken}`);
      assert.equal(tasksRes.status, 200);

      const overdueFromList = tasksRes.body.data.tasks.filter((task) =>
        isTaskOverdue(task.dueDate, task.status, fixedNow)
      );
      assert.equal(overdueFromList.length, statsRes.body.data.summary.overdueTasks);
      assert.equal(overdueFromList[0].title, 'Due Yesterday');
    });
  });

  describe('Bug 3: Strict calendar date validation rejects impossible dates', () => {
    it('validates leap years, invalid months, and invalid days in parseValidDate', () => {
      assert.throws(() => parseValidDate('2026-02-30', 'Due date'), /not a valid calendar date/i);
      assert.throws(() => parseValidDate('2026-13-01', 'Due date'), /not a valid calendar date/i);
      assert.throws(() => parseValidDate('2026-04-31', 'Due date'), /not a valid calendar date/i);
      assert.throws(() => parseValidDate('2025-02-29', 'Due date'), /not a valid calendar date/i);
      assert.throws(() => parseValidDate('not-a-date', 'Due date'), /valid date/i);

      const leapDay = parseValidDate('2024-02-29', 'Due date');
      assert.equal(leapDay.toISOString(), '2024-02-29T00:00:00.000Z');

      const normalDay = parseValidDate('2026-12-17', 'Due date');
      assert.equal(normalDay.toISOString(), '2026-12-17T00:00:00.000Z');
    });

    it('rejects impossible calendar dates on project and task API endpoints and accepts valid ones', async () => {
      const invalidDates = ['2026-02-30', '2026-13-01', '2026-04-31', '2025-02-29', '17-12-2026'];

      for (const badDate of invalidDates) {
        const taskRes = await request(app)
          .post('/api/tasks')
          .set('Authorization', `Bearer ${userToken}`)
          .send({
            title: `Bad Date Task ${badDate}`,
            project: projectId,
            dueDate: badDate,
          });
        assert.equal(taskRes.status, 400, `Expected 400 for task dueDate=${badDate}`);
        assert.equal(taskRes.body.success, false);

        const projRes = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${userToken}`)
          .send({
            name: `Bad Date Project ${badDate}`,
            startDate: '2024-01-01',
            deadline: badDate,
          });
        assert.equal(projRes.status, 400, `Expected 400 for project deadline=${badDate}`);
        assert.equal(projRes.body.success, false);
      }

      // Missing and empty dates rejected consistently
      const missingRes = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ title: 'Missing Date Task', project: projectId });
      assert.equal(missingRes.status, 400);

      // Valid leap-year date accepted
      const leapProjectRes = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Leap Year Project',
          startDate: '2024-02-01',
          deadline: '2024-02-29',
          status: 'Completed',
        });
      assert.equal(leapProjectRes.status, 201);
      assert.equal(
        leapProjectRes.body.data.project.deadline.slice(0, 10),
        '2024-02-29'
      );

      // Valid normal date accepted
      const normalTaskRes = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Valid Date Task',
          project: projectId,
          dueDate: '2026-12-17',
        });
      assert.equal(normalTaskRes.status, 201);
      assert.equal(normalTaskRes.body.data.task.dueDate.slice(0, 10), '2026-12-17');
    });
  });
});
