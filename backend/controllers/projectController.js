const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidObjectId, parseValidDate, escapeRegex } = require('../utils/validators');

/**
 * Helper to fetch task summary counts keyed by project ID.
 */
const getTaskStatsByProjectIds = async (projectIds, ownerId) => {
  if (!projectIds.length) return {};

  const rows = await Task.aggregate([
    {
      $match: {
        owner: ownerId,
        project: { $in: projectIds },
      },
    },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
        },
        todo: {
          $sum: { $cond: [{ $eq: ['$status', 'Todo'] }, 1, 0] },
        },
      },
    },
  ]);

  const map = {};
  for (const row of rows) {
    map[row._id.toString()] = {
      total: row.total,
      completed: row.completed,
      inProgress: row.inProgress,
      todo: row.todo,
    };
  }
  return map;
};

/**
 * Helper to verify project existence and ownership.
 */
const findOwnedProjectOrFail = async (projectId, userId) => {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  if (project.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'Access denied: you do not own this project');
  }
  return project;
};

/**
 * @desc    Create a new project
 * @route   POST /api/projects
 * @access  Private
 */
const createProject = asyncHandler(async (req, res) => {
  const { name, description, startDate, deadline, status } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new ApiError(400, 'Project name is required and must be at least 2 characters');
  }

  const parsedStart = parseValidDate(startDate, 'Start date');
  const parsedDeadline = parseValidDate(deadline, 'Deadline');

  if (!parsedStart) {
    throw new ApiError(400, 'Start date is required');
  }
  if (!parsedDeadline) {
    throw new ApiError(400, 'Deadline is required');
  }
  if (parsedDeadline < parsedStart) {
    throw new ApiError(400, 'Deadline must be on or after the start date');
  }

  if (status !== undefined && !Project.STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${Project.STATUSES.join(', ')}`);
  }

  const project = await Project.create({
    name: name.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    startDate: parsedStart,
    deadline: parsedDeadline,
    status: status || 'Planning',
    owner: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    data: {
      project: {
        ...project.toJSON(),
        taskStats: { total: 0, completed: 0, inProgress: 0, todo: 0 },
      },
    },
  });
});

/**
 * @desc    Get all projects owned by the authenticated user
 * @route   GET /api/projects
 * @access  Private
 */
const getProjects = asyncHandler(async (req, res) => {
  const { status, search, sort = 'newest', page = 1, limit = 20 } = req.query;

  const filter = { owner: req.user._id };

  if (status && status !== 'All') {
    if (!Project.STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status filter. Allowed: ${Project.STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (search && typeof search === 'string' && search.trim()) {
    filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    deadline: { deadline: 1 },
    name: { name: 1 },
  };
  const sortBy = sortOptions[sort] || sortOptions.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [projects, total] = await Promise.all([
    Project.find(filter).sort(sortBy).skip(skip).limit(limitNum),
    Project.countDocuments(filter),
  ]);

  const projectIds = projects.map((p) => p._id);
  const statsMap = await getTaskStatsByProjectIds(projectIds, req.user._id);

  const enrichedProjects = projects.map((project) => ({
    ...project.toJSON(),
    taskStats: statsMap[project._id.toString()] || {
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
    },
  }));

  res.status(200).json({
    success: true,
    data: {
      projects: enrichedProjects,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

/**
 * @desc    Get single project by ID with its tasks
 * @route   GET /api/projects/:id
 * @access  Private
 */
const getProjectById = asyncHandler(async (req, res) => {
  const project = await findOwnedProjectOrFail(req.params.id, req.user._id);

  const tasks = await Task.find({
    project: project._id,
    owner: req.user._id,
  }).sort({ dueDate: 1, createdAt: -1 });

  const taskStats = tasks.reduce(
    (acc, task) => {
      acc.total += 1;
      if (task.status === 'Completed') acc.completed += 1;
      else if (task.status === 'In Progress') acc.inProgress += 1;
      else acc.todo += 1;
      return acc;
    },
    { total: 0, completed: 0, inProgress: 0, todo: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      project: {
        ...project.toJSON(),
        taskStats,
      },
      tasks,
    },
  });
});

/**
 * @desc    Update a project
 * @route   PUT /api/projects/:id
 * @access  Private
 */
const updateProject = asyncHandler(async (req, res) => {
  const project = await findOwnedProjectOrFail(req.params.id, req.user._id);
  const { name, description, startDate, deadline, status } = req.body;

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      throw new ApiError(400, 'Project name must be at least 2 characters');
    }
    project.name = name.trim();
  }

  if (description !== undefined) {
    project.description = typeof description === 'string' ? description.trim() : '';
  }

  if (startDate !== undefined) {
    const parsedStart = parseValidDate(startDate, 'Start date');
    if (!parsedStart) throw new ApiError(400, 'Start date cannot be empty');
    project.startDate = parsedStart;
  }

  if (deadline !== undefined) {
    const parsedDeadline = parseValidDate(deadline, 'Deadline');
    if (!parsedDeadline) throw new ApiError(400, 'Deadline cannot be empty');
    project.deadline = parsedDeadline;
  }

  if (project.deadline < project.startDate) {
    throw new ApiError(400, 'Deadline must be on or after the start date');
  }

  if (status !== undefined) {
    if (!Project.STATUSES.includes(status)) {
      throw new ApiError(400, `Status must be one of: ${Project.STATUSES.join(', ')}`);
    }
    project.status = status;
  }

  await project.save();

  const statsMap = await getTaskStatsByProjectIds([project._id], req.user._id);

  res.status(200).json({
    success: true,
    message: 'Project updated successfully',
    data: {
      project: {
        ...project.toJSON(),
        taskStats: statsMap[project._id.toString()] || {
          total: 0,
          completed: 0,
          inProgress: 0,
          todo: 0,
        },
      },
    },
  });
});

/**
 * @desc    Delete a project and all tasks inside it
 * @route   DELETE /api/projects/:id
 * @access  Private
 */
const deleteProject = asyncHandler(async (req, res) => {
  const project = await findOwnedProjectOrFail(req.params.id, req.user._id);

  const taskDeleteResult = await Task.deleteMany({
    project: project._id,
    owner: req.user._id,
  });

  await project.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Project deleted successfully',
    data: {
      deletedProjectId: project._id,
      deletedTasksCount: taskDeleteResult.deletedCount,
    },
  });
});

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getTaskStatsByProjectIds,
};
