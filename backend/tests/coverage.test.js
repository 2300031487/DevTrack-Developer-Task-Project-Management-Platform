process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'devtrack_test_secret_key';

const { describe, it, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const TEST_MONGO_URI =
  process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/devtrack_test';

describe('DevTrack additional API coverage', () => {
  let userAToken = '';
  let userBToken = '';
  let projectAId = '';
  let projectA2Id = '';
  let projectBId = '';

  before(async () => {
    await connectDB(TEST_MONGO_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Task.deleteMany({}),
      Project.deleteMany({}),
      User.deleteMany({}),
    ]);

    const userA = await request(app).post('/api/auth/register').send({
      name: 'Coverage User A',
      email: 'coverage-a@devtrack.io',
      password: 'CoveragePass123!',
    });
    assert.equal(userA.status, 201);
    userAToken = userA.body.data.token;

    const userB = await request(app).post('/api/auth/register').send({
      name: 'Coverage User B',
      email: 'coverage-b@devtrack.io',
      password: 'CoveragePass123!',
    });
    assert.equal(userB.status, 201);
    userBToken = userB.body.data.token;

    const projectA = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Project A',
        startDate: '2026-01-01',
        deadline: '2026-12-31',
      });
    assert.equal(projectA.status, 201);
    projectAId = projectA.body.data.project._id;

    const projectA2 = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Project A Two',
        startDate: '2026-01-02',
        deadline: '2026-12-30',
      });
    assert.equal(projectA2.status, 201);
    projectA2Id = projectA2.body.data.project._id;

    const projectB = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        name: 'Project B',
        startDate: '2026-01-01',
        deadline: '2026-12-31',
      });
    assert.equal(projectB.status, 201);
    projectBId = projectB.body.data.project._id;
  });

  after(async () => {
    await Promise.all([
      Task.deleteMany({}),
      Project.deleteMany({}),
      User.deleteMany({}),
    ]);
    await mongoose.connection.close();
  });

  it('returns a zeroed, consistent dashboard for a user with no tasks', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.summary, {
      totalProjects: 2,
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      completionPercentage: 0,
      overdueTasks: 0,
    });
    assert.deepEqual(res.body.data.taskStatusDistribution, {
      Todo: 0,
      'In Progress': 0,
      Completed: 0,
    });
    assert.deepEqual(res.body.data.taskPriorityDistribution, {
      Low: 0,
      Medium: 0,
      High: 0,
    });
    assert.equal(res.body.data.recentProjects.length, 2);
    assert.deepEqual(res.body.data.recentTasks, []);
  });

  it('rejects malformed resource IDs and invalid task filters', async () => {
    const projectRes = await request(app)
      .get('/api/projects/not-a-valid-object-id')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(projectRes.status, 400);

    const taskRes = await request(app)
      .put('/api/tasks/not-a-valid-object-id')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ status: 'Completed' });
    assert.equal(taskRes.status, 400);

    const projectFilterRes = await request(app)
      .get('/api/tasks?project=not-a-valid-object-id')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(projectFilterRes.status, 400);

    const statusFilterRes = await request(app)
      .get('/api/tasks?status=Blocked')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(statusFilterRes.status, 400);

    const priorityFilterRes = await request(app)
      .get('/api/tasks?priority=Urgent')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(priorityFilterRes.status, 400);
  });

  it('requires a project and prevents moving an owned task to another owner project', async () => {
    const missingProjectRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Missing project task',
        dueDate: '2026-12-17',
      });
    assert.equal(missingProjectRes.status, 400);

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Owned task',
        project: projectAId,
        dueDate: '2026-12-17',
      });
    assert.equal(createRes.status, 201);
    const taskId = createRes.body.data.task._id;

    const foreignMoveRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ project: projectBId });
    assert.equal(foreignMoveRes.status, 403);

    const unchangedRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(unchangedRes.status, 200);
    assert.equal(unchangedRes.body.data.task.project._id, projectAId);

    const ownedMoveRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ project: projectA2Id });
    assert.equal(ownedMoveRes.status, 200);
    assert.equal(ownedMoveRes.body.data.task.project._id, projectA2Id);
  });
});
