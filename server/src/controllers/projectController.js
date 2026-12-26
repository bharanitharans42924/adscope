const Project = require('../models/Project');
const { logActivity } = require('../utils/activityLogger');

exports.listProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

exports.createProject = async (req, res, next) => {
  try {
    const { name, description, industry, status, targetBrands } = req.body;
    const project = await Project.create({
      owner: req.user._id,
      name: name.trim(),
      description: (description || '').trim(),
      industry: (industry || 'General').trim(),
      status: status || 'active',
      targetBrands: Array.isArray(targetBrands)
        ? targetBrands.map((b) => String(b).trim()).filter(Boolean)
        : [],
    });

    await logActivity({
      owner: req.user._id,
      actionType: 'project_created',
      title: `Created research project "${project.name}"`,
      description: `Status: ${project.status} · Industry: ${project.industry}`,
      relatedEntityId: project._id,
    });

    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const updates = {};
    ['name', 'description', 'industry', 'status', 'targetBrands'].forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ message: 'Research project not found.' });
    res.json({ project });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const deleted = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Research project not found.' });
    res.json({ message: 'Research project deleted.' });
  } catch (err) {
    next(err);
  }
};
