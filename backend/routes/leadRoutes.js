import express from 'express';
import Lead from '../models/Lead.js';
import Customer from '../models/Customer.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Helper to log lead progress history
const logLeadHistory = async (lead, action, details, performedBy) => {
  lead.history.push({
    action,
    details,
    performedBy,
    date: new Date()
  });
  await lead.save();
};

// @desc    Get all leads (filtered and searched)
// @route   GET /api/leads
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { search, status } = req.query;
    let query = {};

    // Role-based visibility
    if (req.user.role === 'Sales Executive') {
      query.assignedTo = req.user.id;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: leads.length, leads });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get single lead details
// @route   GET /api/leads/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'name email role');

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Access check
    if (req.user.role === 'Sales Executive' && lead.assignedTo._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this lead' });
    }

    res.json({ success: true, lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Create a new lead
// @route   POST /api/leads
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, email, phone, company, status, value, assignedTo } = req.body;

    let targetOwner = req.user.id;
    if (req.user.role !== 'Sales Executive' && assignedTo) {
      targetOwner = assignedTo;
    }

    const lead = new Lead({
      name,
      email,
      phone,
      company,
      status: status || 'New',
      value: value || 0,
      assignedTo: targetOwner,
      notes: [],
      history: []
    });

    // Seed history
    lead.history = [{
      action: 'Created',
      details: `Lead created from pipeline source by ${req.user.name}`,
      performedBy: req.user.name
    }];

    const savedLead = await lead.save();

    if (targetOwner !== req.user.id) {
      await Notification.create({
        userId: targetOwner,
        title: 'New Lead Assigned',
        message: `Lead ${name} (${company || 'Individual'}) value $${value || 0} assigned to you by ${req.user.name}.`
      });
    }

    res.status(201).json({ success: true, lead: savedLead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update lead details (status pipeline progression)
// @route   PUT /api/leads/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Access check
    if (req.user.role === 'Sales Executive' && lead.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this lead' });
    }

    const previousStatus = lead.status;
    const originalAssignedTo = lead.assignedTo.toString();

    // Field updates
    lead.name = req.body.name || lead.name;
    lead.email = req.body.email || lead.email;
    lead.phone = req.body.phone !== undefined ? req.body.phone : lead.phone;
    lead.company = req.body.company !== undefined ? req.body.company : lead.company;
    lead.status = req.body.status || lead.status;
    lead.value = req.body.value !== undefined ? req.body.value : lead.value;

    let historyMessage = `Lead updated by ${req.user.name}`;

    // Status transition tracking
    if (req.body.status && req.body.status !== previousStatus) {
      historyMessage = `Stage transition: ${previousStatus} → ${req.body.status} by ${req.user.name}`;
      
      // Notify about status updates for Managers if executive transitions
      if (req.user.role === 'Sales Executive') {
        const managers = await User.find({ role: { $in: ['Admin', 'Sales Manager'] } });
        for (let mgr of managers) {
          await Notification.create({
            userId: mgr._id,
            title: 'Lead Status Changed',
            message: `Executive ${req.user.name} progressed lead "${lead.name}" status to "${req.body.status}".`
          });
        }
      }
    }

    // Reassignment
    let assignmentChanged = false;
    if (req.user.role !== 'Sales Executive' && req.body.assignedTo && req.body.assignedTo !== originalAssignedTo) {
      lead.assignedTo = req.body.assignedTo;
      historyMessage = `Reassigned to user ID ${req.body.assignedTo} by ${req.user.name}`;
      assignmentChanged = true;
    }

    await logLeadHistory(lead, 'Updated Details', historyMessage, req.user.name);

    if (assignmentChanged) {
      await Notification.create({
        userId: req.body.assignedTo,
        title: 'Lead Assigned to You',
        message: `Lead ${lead.name} has been transferred to you by ${req.user.name}.`
      });
    }

    res.json({ success: true, lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Add a comment/note to the lead
// @route   POST /api/leads/:id/notes
// @access  Private
router.post('/:id/notes', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Note text is required' });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Access check
    if (req.user.role === 'Sales Executive' && lead.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to comment on this lead' });
    }

    lead.notes.push({
      text,
      author: req.user.name,
      createdAt: new Date()
    });

    await logLeadHistory(lead, 'Added Note', `Comment added: "${text.substring(0, 30)}..."`, req.user.name);
    
    res.status(201).json({ success: true, lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Convert lead to customer
// @route   POST /api/leads/:id/convert
// @access  Private
router.post('/:id/convert', protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Access check
    if (req.user.role === 'Sales Executive' && lead.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to convert this lead' });
    }

    // Check if user is already a customer
    const alreadyCustomer = await Customer.findOne({ email: lead.email });
    if (alreadyCustomer) {
      return res.status(400).json({ success: false, message: 'A customer record with this email already exists' });
    }

    // Transition lead status to Won if not already
    lead.status = 'Won';
    await logLeadHistory(lead, 'Converted to Customer', `Converted pipeline lead into full-fledged customer record`, req.user.name);

    // Create Customer record
    const customer = new Customer({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      status: 'Active',
      assignedTo: lead.assignedTo
    });

    customer.history = [
      {
        action: 'Created',
        details: `Converted from lead pipeline by ${req.user.name}`,
        performedBy: req.user.name,
        date: new Date()
      }
    ];

    await customer.save();

    // Send notifications to manager/admin
    const notifyRecipients = await User.find({ role: { $in: ['Admin', 'Sales Manager'] } });
    for (let recipient of notifyRecipients) {
      await Notification.create({
        userId: recipient._id,
        title: 'Lead Converted to Customer 🎉',
        message: `Sales Representative ${req.user.name} successfully closed the deal and converted "${lead.name}" ($${lead.value || 0})`
      });
    }

    res.json({ success: true, message: 'Lead successfully converted to customer', customer, lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Delete a lead
// @route   DELETE /api/leads/:id
// @access  Private (Admin & Sales Manager only)
router.delete('/:id', protect, authorize('Admin', 'Sales Manager'), async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    await Lead.deleteOne({ _id: req.params.id });
    res.json({ success: true, message: 'Lead deleted details' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
