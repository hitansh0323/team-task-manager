const Project = require('../models/Project');
const User = require('../models/User');

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private/Admin
exports.createProject = async (req, res) => {
  try {
    console.log('Project Body:', req.body);
    console.log('User:', req.user);
    const { name, description, members } = req.body;

    // Optional: map to valid members if IDs provided
    let validMembers = [];
    if (members && members.length > 0) {
      const users = await User.find({ '_id': { $in: members } });
      validMembers = users.map(user => user._id);
    }

    const project = await Project.create({
      name,
      description,
      admin: req.user._id, // Logged-in admin
      members: validMembers
    });

    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add member to a project
// @route   PUT /api/projects/:id/members
// @access  Private/Admin
exports.addMemberToProject = async (req, res) => {
  try {
    const { userId } = req.body;
    const projectId = req.params.id;

    if (!userId) {
      return res.status(400).json({ message: 'Please provide a userId to add' });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Ensure the logged-in admin is the owner of this specific project (optional strict check)
    // If you want any admin to add members, you can remove this check
    if (project.admin.toString() !== req.user._id.toString()) {
       return res.status(403).json({ message: 'Not authorized to modify this project' });
    }

    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (project.members.includes(userId)) {
      return res.status(400).json({ message: 'User is already a member of this project' });
    }

    project.members.push(userId);
    await project.save();

    const updatedProject = await Project.findById(projectId).populate('members', 'name email role');

    res.status(200).json(updatedProject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all projects for logged-in user
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res) => {
  try {
    // Return projects where user is either the admin OR part of the members array
    const projects = await Project.find({
      $or: [
        { admin: req.user._id },
        { members: req.user._id }
      ]
    })
      .populate('admin', 'name email role')
      .populate('members', 'name email role');

    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
