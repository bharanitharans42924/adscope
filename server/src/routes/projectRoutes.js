const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const projectController = require('../controllers/projectController');

const router = express.Router();
router.use(protect);

router.get('/', projectController.listProjects);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Project name is required.'), handleValidation],
  projectController.createProject
);
router.put('/:id', projectController.updateProject);
router.delete('/:id', projectController.deleteProject);

module.exports = router;
