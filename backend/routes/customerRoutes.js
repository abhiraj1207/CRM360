import express from 'express';
import Customer from '../models/Customer.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Helper to log customer history
const logHistory = async (customer, action, details, performedBy) => {
  customer.history.push({
    action,
    details,
    performedBy,
    date: new Date()
  });
  await customer.save();
};

// @desc    Get all customers (filtered and searched)
// @route   GET /api/customers
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { search, status } = req.query;
    
    // Filter conditions
    let query = {};
    
    // Role-based visibility: Executives only see their assigned customers.
    // Managers/Admins can see everything.
    if (req.user.role === 'Sales Executive') {
      query.assignedTo = req.user.id;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Search query filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    const customers = await Customer.find(query)
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: customers.length, customers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get single customer details
// @route   GET /api/customers/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .populate('assignedTo', 'name email role');

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Access check: Executives can only see their own assigned customers
    if (req.user.role === 'Sales Executive' && customer.assignedTo._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this customer details' });
    }

    res.json({ success: true, customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, email, phone, company, status, assignedTo } = req.body;

    // Executives cannot assign to someone else. They become the owner.
    // Managers/Admins can assign to other users.
    let ownerId = req.user.id;
    if (req.user.role !== 'Sales Executive' && assignedTo) {
      ownerId = assignedTo;
    }

    const customer = new Customer({
      name,
      email,
      phone,
      company,
      status: status || 'Active',
      assignedTo: ownerId
    });

    // Seed initial history
    customer.history = [{
      action: 'Created',
      details: `Customer record initialized by ${req.user.name}`,
      performedBy: req.user.name,
      date: new Date()
    }];

    const savedCustomer = await customer.save();
    
    // Create notifications if assigned to someone else
    if (ownerId !== req.user.id) {
      await Notification.create({
        userId: ownerId,
        title: 'New Customer Assigned',
        message: `Customer ${name} from ${company || 'N/A'} has been assigned to you by ${req.user.name}.`
      });
    }

    res.status(201).json({ success: true, customer: savedCustomer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update customer details
// @route   PUT /api/customers/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Access check: Executives can only update their own assigned customers
    if (req.user.role === 'Sales Executive' && customer.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this customer' });
    }

    const originalAssignedTo = customer.assignedTo.toString();

    // Fields updates
    customer.name = req.body.name || customer.name;
    customer.email = req.body.email || customer.email;
    customer.phone = req.body.phone !== undefined ? req.body.phone : customer.phone;
    customer.company = req.body.company !== undefined ? req.body.company : customer.company;
    customer.status = req.body.status || customer.status;

    // Assignment updates. Managers/Admins only.
    let reassignNotification = false;
    if (req.user.role !== 'Sales Executive' && req.body.assignedTo && req.body.assignedTo !== originalAssignedTo) {
      customer.assignedTo = req.body.assignedTo;
      reassignNotification = true;
    }

    // Detail changed strings
    let modificationDetails = `Updated properties by ${req.user.name}`;
    if (reassignNotification) {
      modificationDetails = `Customer reassigned to user ID ${req.body.assignedTo}`;
    }

    await logHistory(customer, 'Updated Details', modificationDetails, req.user.name);

    if (reassignNotification) {
      await Notification.create({
        userId: req.body.assignedTo,
        title: 'Customer Reassigned to You',
        message: `Customer ${customer.name} has been transferred to you by ${req.user.name}.`
      });
    }

    res.json({ success: true, customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Delete a customer
// @route   DELETE /api/customers/:id
// @access  Private (Admin & Sales Manager only)
router.delete('/:id', protect, authorize('Admin', 'Sales Manager'), async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    await Customer.deleteOne({ _id: req.params.id });
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
