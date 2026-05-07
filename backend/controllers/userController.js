const User = require('../models/User');

// @desc    Get all users
// @route   GET /api/users
// @access  Private
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('_id name');
    res.status(200).json(users);
  } catch (error) {
    console.error("❌ Get Users Error:", error.message);
    res.status(500).json({ message: error.message });
  }
};
