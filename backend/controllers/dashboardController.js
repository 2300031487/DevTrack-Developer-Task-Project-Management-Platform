const Project = require('../models/Project');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');
const { getTaskStatsByProjectIds } = require('./projectController');
const { getUtcStartOfDay } = require('../utils/validators');

/**
 * @desc    Get dashboard statistics and recent activity from MongoDB
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const startOfToday = getUtcStartOfDay();

  const [
    totalProjects,
    projectStatusRows,
    taskStatusRows,
    taskPriorityRows,
    overdueTasksCount,
    recentProjectsRaw,
    recentTasks,
  ] = await Promise.all([
    Project.countDocuments({ owner: ownerId }),
    Project.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Task.countDocuments({
      owner: ownerId,
      status: { $ne: 'Completed' },
      dueDate: { $lt: startOfToday },
    }),
    Project.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(5),
    Task.find({ owner: ownerId })
      .populate('project', 'name status')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const taskStatusDistribution = {
    Todo: 0,
    'In Progress': 0,
    Completed: 0,
  };
  for (const row of taskStatusRows) {
    if (Object.prototype.hasOwnProperty.call(taskStatusDistribution, row._id)) {
      taskStatusDistribution[row._id] = row.count;
    }
  }

  const taskPriorityDistribution = {
    Low: 0,
    Medium: 0,
    High: 0,
  };
  for (const row of taskPriorityRows) {
    if (Object.prototype.hasOwnProperty.call(taskPriorityDistribution, row._id)) {
      taskPriorityDistribution[row._id] = row.count;
    }
  }

  const projectStatusDistribution = {
    Planning: 0,
    Active: 0,
    'On Hold': 0,
    Completed: 0,
  };
  for (const row of projectStatusRows) {
    if (Object.prototype.hasOwnProperty.call(projectStatusDistribution, row._id)) {
      projectStatusDistribution[row._id] = row.count;
    }
  }

  const completedTasks = taskStatusDistribution.Completed;
  const inProgressTasks = taskStatusDistribution['In Progress'];
  const pendingTasks = taskStatusDistribution.Todo;
  const totalTasks = completedTasks + inProgressTasks + pendingTasks;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const recentProjectIds = recentProjectsRaw.map((p) => p._id);
  const projectTaskStats = await getTaskStatsByProjectIds(recentProjectIds, ownerId);
  const recentProjects = recentProjectsRaw.map((project) => ({
    ...project.toJSON(),
    taskStats: projectTaskStats[project._id.toString()] || {
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
    },
  }));

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalProjects,
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        completionPercentage,
        overdueTasks: overdueTasksCount,
      },
      taskStatusDistribution,
      taskPriorityDistribution,
      projectStatusDistribution,
      recentProjects,
      recentTasks,
    },
  });
});

module.exports = {
  getDashboardStats,
};
