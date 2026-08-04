import express from 'express';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import Task from '../models/Task.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get dashboard metrics and pipeline statistics
// @route   GET /api/dashboard/stats
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    let leadQuery = {};
    let customerQuery = {};
    let taskQuery = {};

    // Role-based filtering
    if (req.user.role === 'Sales Executive') {
      leadQuery.assignedTo = req.user.id;
      customerQuery.assignedTo = req.user.id;
      taskQuery.assignedTo = req.user.id;
    }

    // 1. Total Customers count
    const totalCustomers = await Customer.countDocuments(customerQuery);

    // 2. Active Leads count (Leads not Won or Lost)
    const activeLeadsQuery = {
      ...leadQuery,
      status: { $notin: ['Won', 'Lost'] }
    };
    // Note: mongoose handles $notin using $nin
    const activeLeads = await Lead.countDocuments({
      ...leadQuery,
      status: { $nin: ['Won', 'Lost'] }
    });

    // 3. Pending Tasks count
    const pendingTasks = await Task.countDocuments({
      ...taskQuery,
      status: 'Pending'
    });

    // 4. Closed Deals (Won status) & Revenue value
    const wonLeads = await Lead.find({ ...leadQuery, status: 'Won' });
    const closedDealsCount = wonLeads.length;
    const totalRevenue = wonLeads.reduce((acc, lead) => acc + (lead.value || 0), 0);

    // 5. Sales Pipeline stage counts
    const stages = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won', 'Lost'];
    const pipelineData = {};
    
    for (const stage of stages) {
      pipelineData[stage] = await Lead.countDocuments({
        ...leadQuery,
        status: stage
      });
    }

    // 6. Recent Activity Log (combining recent customer & lead updates)
    const recentLeads = await Lead.find(leadQuery)
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('assignedTo', 'name');
      
    const recentCustomers = await Customer.find(customerQuery)
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('assignedTo', 'name');

    const activityTimeline = [];

    recentLeads.forEach(lead => {
      // Add lead history logs
      lead.history.forEach(hist => {
        activityTimeline.push({
          id: hist._id || lead._id + hist.date.getTime(),
          type: 'lead',
          subjectName: lead.name,
          company: lead.company,
          action: hist.action,
          details: hist.details,
          performedBy: hist.performedBy,
          date: hist.date
        });
      });
    });

    recentCustomers.forEach(cust => {
      // Add customer history logs
      cust.history.forEach(hist => {
        activityTimeline.push({
          id: hist._id || cust._id + hist.date.getTime(),
          type: 'customer',
          subjectName: cust.name,
          company: cust.company,
          action: hist.action,
          details: hist.details,
          performedBy: hist.performedBy,
          date: hist.date
        });
      });
    });

    // Sort combined timeline by date desc, slice to top 8
    const sortedActivities = activityTimeline
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);

    res.json({
      success: true,
      stats: {
        totalCustomers,
        activeLeads,
        pendingTasks,
        closedDeals: closedDealsCount,
        totalRevenue
      },
      pipeline: pipelineData,
      activities: sortedActivities
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
