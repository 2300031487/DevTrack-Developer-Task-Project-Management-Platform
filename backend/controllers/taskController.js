const Task = require('../models/Task');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidObjectId, parseValidDate, escapeRegex } = require('../utils/validators');

/**
 * Helper to verify that a referenced project exists and belongs to the current user.
 */
const verifyOwnedProject = async (projectId, userId) => {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Referenced project not found');
  }
  if (project.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'Access denied: cannot assign tasks to another user\'s project');
  }
  return project;
};

/**
 * Helper to verify task existence and ownership.
 */
const findOwnedTaskOrFail = async (taskId, userId) => {
  assertValidObjectId(taskId, 'task ID');
  const task = await Task.findById(taskId).populate('project', 'name status deadline');
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }
  if (task.owner.toString() !== userId.toString()) {
    throw new ApiError(403, 'Access denied: you do not own this task');
  }
  return task;
};

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private
 */
const createTask = asyncHandler(async (req, res) => {
  const { title, description, project, priority, status, dueDate } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length < 2) {
    throw new ApiError(400, 'Task title is required and must be at least 2 characters');
  }

  if (!project) {
    throw new ApiError(400, 'Project reference is required');
  }
  await verifyOwnedProject(project, req.user._id);

  const parsedDueDate = parseValidDate(dueDate, 'Due date');
  if (!parsedDueDate) {
    throw new ApiError(400, 'Due date is required');
  }

  if (priority !== undefined && !Task.PRIORITIES.includes(priority)) {
    throw new ApiError(400, `Priority must be one of: ${Task.PRIORITIES.join(', ')}`);
  }

  if (status !== undefined && !Task.STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${Task.STATUSES.join(', ')}`);
  }

  const created = await Task.create({
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    project,
    priority: priority || 'Medium',
    status: status || 'Todo',
    dueDate: parsedDueDate,
    owner: req.user._id,
  });

  const task = await Task.findById(created._id).populate('project', 'name status deadline');

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: { task },
  });
});

/**
 * @desc    Get all tasks owned by the authenticated user with search, filters, sorting, pagination
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    priority,
    project,
    sort = 'dueDate_asc',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = { owner: req.user._id };

  if (search && typeof search === 'string' && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  if (status && status !== 'All') {
    if (!Task.STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status filter. Allowed: ${Task.STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (priority && priority !== 'All') {
    if (!Task.PRIORITIES.includes(priority)) {
      throw new ApiError(400, `Invalid priority filter. Allowed: ${Task.PRIORITIES.join(', ')}`);
    }
    filter.priority = priority;
  }

  if (project && project !== 'All') {
    assertValidObjectId(project, 'project ID');
    filter.project = project;
  }

  const sortOptions = {
    dueDate_asc: { dueDate: 1, createdAt: -1 },
    dueDate_desc: { dueDate: -1, createdAt: -1 },
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
  };
  const sortBy = sortOptions[sort] || sortOptions.dueDate_asc;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('project', 'name status deadline')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      tasks,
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
 * @desc    Get single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrFail(req.params.id, req.user._id);

  res.status(200).json({
    success: true,
    data: { task },
  });
});

/**
 * @desc    Update task fields (title, description, project, priority, status, dueDate)
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrFail(req.params.id, req.user._id);
  const { title, description, project, priority, status, dueDate } = req.body;

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length < 2) {
      throw new ApiError(400, 'Task title must be at least 2 characters');
    }
    task.title = title.trim();
  }

  if (description !== undefined) {
    task.description = typeof description === 'string' ? description.trim() : '';
  }

  if (project !== undefined) {
    await verifyOwnedProject(project, req.user._id);
    task.project = project;
  }

  if (priority !== undefined) {
    if (!Task.PRIORITIES.includes(priority)) {
      throw new ApiError(400, `Priority must be one of: ${Task.PRIORITIES.join(', ')}`);
    }
    task.priority = priority;
  }

  if (status !== undefined) {
    if (!Task.STATUSES.includes(status)) {
      throw new ApiError(400, `Status must be one of: ${Task.STATUSES.join(', ')}`);
    }
    task.status = status;
  }

  if (dueDate !== undefined) {
    const parsedDueDate = parseValidDate(dueDate, 'Due date');
    if (!parsedDueDate) throw new ApiError(400, 'Due date cannot be empty');
    task.dueDate = parsedDueDate;
  }

  await task.save();
  const updatedTask = await Task.findById(task._id).populate('project', 'name status deadline');

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: { task: updatedTask },
  });
});

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Private
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrFail(req.params.id, req.user._id);
  await task.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    data: { deletedTaskId: task._id },
  });
});

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
