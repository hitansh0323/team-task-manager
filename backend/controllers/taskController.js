const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
exports.createTask = async (req, res) => {
  try {
    console.log('Task Body:', req.body);
    console.log('User:', req.user);
    const { title, description, project, assignedTo, dueDate } = req.body;

    // Validation
    if (!title || !project) {
      return res.status(400).json({ message: 'Title and project are required' });
    }
    
    if (!assignedTo || assignedTo.trim() === '') {
      return res.status(400).json({ message: 'Please assign the task to a user' });
    }

    // Verify project exists
    const existingProject = await Project.findById(project);
    if (!existingProject) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Verify user has access to project
    const isMemberOrAdmin = existingProject.admin.toString() === req.user._id.toString() || existingProject.members.some(id => id.toString() === req.user._id.toString());
    if (!isMemberOrAdmin) {
      return res.status(403).json({ message: 'Not authorized to add tasks to this project' });
    }

    // Verify assignedTo user exists if provided
    if (assignedTo) {
      const userExists = await User.findById(assignedTo);
      if (!userExists) {
        return res.status(404).json({ message: 'Assigned user not found' });
      }
    }

    const task = await Task.create({
      title,
      description,
      project,
      assignedTo,
      dueDate,
      createdBy: req.user._id
    });

    // Populate for response
    const populatedTask = await Task.findById(task._id).populate('assignedTo', 'name email').populate('createdBy', 'name email');

    res.status(201).json(populatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get tasks (filter by project)
// @route   GET /api/tasks?projectId=xxx
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    const { projectId } = req.query;
    let query = {};

    console.log(`[getTasks] User: ${req.user._id}, Role: ${req.user.role}`);

    // If a specific project is requested, filter by it
    if (projectId) {
      query.project = projectId;
    }

    // Role-Based Access Control: 
    // Admin sees all tasks (no additional query filter).
    // Members only see tasks assigned to them.
    if (req.user.role !== 'admin') {
      query.assignedTo = req.user._id;
    }

    console.log(`[getTasks] Query:`, query);

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .populate('project', 'name'); // useful to have project name

    res.status(200).json(tasks);
  } catch (error) {
    console.error(`[getTasks] Error:`, error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update task status, assignment, etc.
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const { status, assignedTo, dueDate, title, description } = req.body;

    let task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Role-Based Access Control: Resource-level checking
    if (req.user.role !== 'admin') {
      // 1. Members can only update their own assigned tasks
      if (task.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to update this task' });
      }
      // 2. Members can ONLY update the status, not title/dueDate/assignedTo
      if (title || description || assignedTo || dueDate) {
        return res.status(403).json({ message: 'Members are only permitted to update task status' });
      }
    }

    // Validate status if provided
    const validStatuses = ['todo', 'in-progress', 'done'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // Update fields
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (assignedTo !== undefined) task.assignedTo = assignedTo; // can be null to unassign
    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();
    
    // Repopulate for response
    task = await Task.findById(taskId)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    res.status(200).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
exports.deleteTask = async (req, res) => {
  try {
    const taskId = req.params.id;

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.deleteOne();

    res.status(200).json({ message: 'Task removed successfully', id: taskId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get task statistics for dashboard
// @route   GET /api/tasks/stats
// @access  Private
exports.getTaskStats = async (req, res) => {
  try {
    let baseQuery = {};
    if (req.user.role !== 'admin') {
      baseQuery.assignedTo = req.user._id;
    }

    const totalTasks = await Task.countDocuments(baseQuery);
    const completedTasks = await Task.countDocuments({ ...baseQuery, status: 'done' });
    const pendingTasks = await Task.countDocuments({ ...baseQuery, status: { $ne: 'done' } });
    
    const overdueTasks = await Task.countDocuments({ 
      ...baseQuery, 
      dueDate: { $lt: new Date() },
      status: { $ne: 'done' }
    });

    res.status(200).json({
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
