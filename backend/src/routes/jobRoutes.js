const express = require('express');
const router = express.Router();
const uploadResume = require('../middleware/upload');
const { verifyToken, requireRole } = require('../middleware/auth');
const {
  getJobs,
  createJob,
  applyToJob,
  getMyApplications,
  getJobApplicants,
  updateApplicationStatus,
} = require('../controllers/jobController');

router.get('/', getJobs);
router.post('/', verifyToken, requireRole('recruiter'), createJob);
router.get('/my-applications', verifyToken, requireRole('seeker'), getMyApplications);
router.post('/:id/apply', verifyToken, requireRole('seeker'), uploadResume.single('resume'), applyToJob);
router.get('/:id/applicants', verifyToken, requireRole('recruiter'), getJobApplicants);
router.patch('/applications/:id/status', verifyToken, requireRole('recruiter'), updateApplicationStatus);

module.exports = router;