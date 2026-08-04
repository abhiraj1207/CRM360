import express from 'express';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let query = {};

    // Sales Executive only sees tasks assigned to them
    if (req.user.role === 'Sales Executive') {
      query.assignedTo = req.user.id;
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name email role')
      .sort({ dueDate: 1 });

    res.json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, assignedTo, dueDate } = req.body;

    if (!title || !dueDate || !assignedTo) {
      return res.status(400).json({ success: false, message: 'Please provide title, assignee, and due date' });
    }

    const task = new Task({
      title,
      description,
      assignedTo,
      assignedBy: req.user.id,
      dueDate,
      status: 'Pending'
    });

    const savedTask = await task.save();

    // Send notification to assignee
    if (assignedTo !== req.user.id) {
      await Notification.create({
        userId: assignedTo,
        title: 'New Task Assignment',
        message: `You have been assigned a new task: "${title}". Due date: ${new Date(dueDate).toLocaleDateString()}`
      });
    }

    res.status(201).json({ success: true, task: savedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update task status
// @route   PUT /api/tasks/:id/status
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status || !['Pending', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Access check
    if (req.user.role === 'Sales Executive' && task.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this task status' });
    }

    task.status = status;
    await task.save();

    // If completed and creator is different, notify the creator
    if (status === 'Completed' && task.assignedBy.toString() !== req.user.id) {
      await Notification.create({
        userId: task.assignedBy,
        title: 'Task Completed',
        message: `Representative ${req.user.name} marked task "${task.title}" as completed.`
      });
    }

    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Access checks: admins/managers can delete any task. Executives can only delete tasks they created
    if (req.user.role === 'Sales Executive' && task.assignedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task' });
    }

    await Task.deleteOne({ _id: req.params.id });
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
