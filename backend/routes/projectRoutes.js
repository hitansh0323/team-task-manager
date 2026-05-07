const express = require('express');
const router = express.Router();
const {
  createProject,
  addMemberToProject,
  getProjects
} = require('../controllers/projectController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, admin, createProject)
  .get(protect, getProjects);

router.route('/:id/members')
  .put(protect, admin, addMemberToProject);

module.exports = router;
