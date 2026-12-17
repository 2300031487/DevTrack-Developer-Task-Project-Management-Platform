process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'devtrack_test_secret_key';

const { describe, it, before, after } = require('node:test');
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

describe('DevTrack REST API End-to-End Tests', () => {
  let userAToken = '';
  let userBToken = '';
  let projectAId = '';
  let projectA2Id = '';
  let taskAId = '';
  let taskBId = '';

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
    ]);
  });

  after(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
    ]);
    await mongoose.connection.close();
  });

  it('GET /api/health should return API health status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.match(res.headers['content-security-policy'], /default-src 'self'/);
    assert.doesNotMatch(res.headers['content-security-policy'], /upgrade-insecure-requests/);
  });

  it('1. POST /api/auth/register should register a new user and return JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Developer',
      email: 'alice@devtrack.io',
      password: 'Password123!',
      role: 'Backend Engineer',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'alice@devtrack.io');
    assert.equal(res.body.data.user.password, undefined);
    userAToken = res.body.data.token;
  });

  it('POST /api/auth/register should reject duplicate email and invalid inputs', async () => {
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@devtrack.io',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.success, false);

    const invalidRes = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '1234567',
    });
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);
  });

  it('2. POST /api/auth/login should log in with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@devtrack.io',
      password: 'Password123!',
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.name, 'Alice Developer');
    userAToken = res.body.data.token;
  });

  it('3. POST /api/auth/login should reject invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@devtrack.io',
      password: 'WrongPassword!',
    });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('13. Protected endpoints should reject unauthorized requests', async () => {
    const resNoToken = await request(app).get('/api/projects');
    assert.equal(resNoToken.status, 401);
    assert.equal(resNoToken.body.success, false);

    const resBadToken = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(resBadToken.status, 401);

    const resMe = await request(app).get('/api/auth/me');
    assert.equal(resMe.status, 401);
  });

  it('GET /api/auth/me should return authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, 'alice@devtrack.io');
  });

  it('4. POST /api/projects should create projects and validate dates', async () => {
    const badDateRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Invalid Timeline Project',
        startDate: '2026-12-20',
        deadline: '2026-12-01',
      });
    assert.equal(badDateRes.status, 400);

    const res1 = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Cloud Telemetry API',
        description: 'Build telemetry ingestion microservices',
        startDate: '2026-12-01',
        deadline: '2026-12-30',
        status: 'Active',
      });

    assert.equal(res1.status, 201);
    assert.equal(res1.body.success, true);
    assert.equal(res1.body.data.project.name, 'Cloud Telemetry API');
    projectAId = res1.body.data.project._id;

    const res2 = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'CLI Developer Tool',
        description: 'Internal CLI scaffolding tool',
        startDate: '2026-12-05',
        deadline: '2027-01-15',
        status: 'Planning',
      });
    assert.equal(res2.status, 201);
    projectA2Id = res2.body.data.project._id;
  });

  it('5. GET /api/projects & GET /api/projects/:id should retrieve projects and reject invalid ObjectId', async () => {
    const listRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.projects.length, 2);

    const singleRes = await request(app)
      .get(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.body.data.project._id, projectAId);

    const badIdRes = await request(app)
      .get('/api/projects/not-a-valid-object-id')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(badIdRes.status, 400);
  });

  it('6. PUT /api/projects/:id should update a project', async () => {
    const res = await request(app)
      .put(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Cloud Telemetry API v2',
        status: 'Completed',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.project.name, 'Cloud Telemetry API v2');
    assert.equal(res.body.data.project.status, 'Completed');
  });

  it('7. POST /api/tasks should create tasks assigned to owned projects', async () => {
    const res1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Implement JWT middleware',
        description: 'Verify bearer tokens on protected endpoints',
        project: projectAId,
        priority: 'High',
        status: 'Todo',
        dueDate: '2026-12-22',
      });

    assert.equal(res1.status, 201);
    assert.equal(res1.body.data.task.title, 'Implement JWT middleware');
    assert.equal(res1.body.data.task.project._id, projectAId);
    taskAId = res1.body.data.task._id;

    const res2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Write unit tests',
        description: 'Cover auth and CRUD routes',
        project: projectAId,
        priority: 'Medium',
        status: 'In Progress',
        dueDate: '2026-12-18',
      });
    assert.equal(res2.status, 201);
    taskBId = res2.body.data.task._id;

    const res3 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Setup MongoDB indexes',
        description: 'Add compound indexes for queries',
        project: projectA2Id,
        priority: 'Low',
        status: 'Completed',
        dueDate: '2026-12-19',
      });
    assert.equal(res3.status, 201);
  });

  it('8. PUT /api/tasks/:id should update task status and priority', async () => {
    const res = await request(app)
      .put(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        status: 'Completed',
        priority: 'Medium',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.task.status, 'Completed');
    assert.equal(res.body.data.task.priority, 'Medium');
  });

  it('9. GET /api/tasks should search, filter by status/priority, and sort by dueDate', async () => {
    const searchRes = await request(app)
      .get('/api/tasks?search=JWT')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.tasks.length, 1);
    assert.equal(searchRes.body.data.tasks[0]._id, taskAId);

    const statusRes = await request(app)
      .get('/api/tasks?status=In%20Progress')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.tasks.length, 1);
    assert.equal(statusRes.body.data.tasks[0]._id, taskBId);

    const priorityRes = await request(app)
      .get('/api/tasks?priority=Low')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(priorityRes.status, 200);
    assert.equal(priorityRes.body.data.tasks.length, 1);

    const sortedRes = await request(app)
      .get('/api/tasks?sort=dueDate_asc')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(sortedRes.status, 200);
    const dates = sortedRes.body.data.tasks.map((t) => new Date(t.dueDate).getTime());
    assert.ok(dates[0] <= dates[1] && dates[1] <= dates[2]);
  });

  it('12. GET /api/dashboard/stats should return accurate MongoDB statistics', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const { summary, taskStatusDistribution, recentProjects, recentTasks } = res.body.data;
    assert.equal(summary.totalProjects, 2);
    assert.equal(summary.totalTasks, 3);
    assert.equal(summary.completedTasks, 2);
    assert.equal(summary.inProgressTasks, 1);
    assert.equal(summary.pendingTasks, 0);
    assert.equal(summary.completionPercentage, 67);
    assert.equal(taskStatusDistribution.Completed, 2);
    assert.equal(recentProjects.length, 2);
    assert.equal(recentTasks.length, 3);
  });

  it('14. Data isolation: User B cannot view, modify, or delete User A projects or tasks', async () => {
    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Engineer',
      email: 'bob@devtrack.io',
      password: 'BobPassword123!',
    });
    assert.equal(regB.status, 201);
    userBToken = regB.body.data.token;

    // User B lists own projects -> 0
    const listProjectsB = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(listProjectsB.status, 200);
    assert.equal(listProjectsB.body.data.projects.length, 0);

    // User B cannot GET User A's project
    const getProjA = await request(app)
      .get(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(getProjA.status, 403);

    // User B cannot PUT User A's project
    const putProjA = await request(app)
      .put(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ name: 'Hijacked' });
    assert.equal(putProjA.status, 403);

    // User B cannot DELETE User A's project
    const delProjA = await request(app)
      .delete(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(delProjA.status, 403);

    // User B cannot create a task inside User A's project
    const createTaskInA = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        title: 'Unauthorized task',
        project: projectAId,
        dueDate: '2026-12-25',
      });
    assert.equal(createTaskInA.status, 403);

    // User B cannot GET, PUT, or DELETE User A's task
    const getTaskA = await request(app)
      .get(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(getTaskA.status, 403);

    const putTaskA = await request(app)
      .put(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ status: 'Todo' });
    assert.equal(putTaskA.status, 403);

    const delTaskA = await request(app)
      .delete(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(delTaskA.status, 403);
  });

  it('10. DELETE /api/tasks/:id should delete a task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const verifyGone = await request(app)
      .get(`/api/tasks/${taskAId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(verifyGone.status, 404);
  });

  it('11. DELETE /api/projects/:id should delete the project and cascade delete its tasks', async () => {
    const res = await request(app)
      .delete(`/api/projects/${projectAId}`)
      .set('Authorization', `Bearer ${userAToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.deletedTasksCount, 1);

    // Confirm associated taskBId was cascade deleted
    const verifyTaskGone = await request(app)
      .get(`/api/tasks/${taskBId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(verifyTaskGone.status, 404);
  });
});
