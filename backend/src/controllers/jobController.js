const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { calculateMatchScore } = require('../utils/matchScore');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function normalizeSkills(input) {
  if (Array.isArray(input)) {
    return input
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

function safeUnlink(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

// GET /api/jobs
const getJobs = async (req, res) => {
  try {
    const { q = '', location = '', job_type = '' } = req.query;
    const conditions = [];
    const values = [];

    if (String(q).trim()) {
      values.push(`%${String(q).trim()}%`);
      conditions.push(
        `(j.title ILIKE $${values.length} OR j.company ILIKE $${values.length} OR j.description ILIKE $${values.length})`
      );
    }

    if (String(location).trim()) {
      values.push(`%${String(location).trim()}%`);
      conditions.push(`j.location ILIKE $${values.length}`);
    }

    if (String(job_type).trim()) {
      values.push(String(job_type).trim());
      conditions.push(`j.job_type = $${values.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT
         j.id,
         j.recruiter_id,
         j.title,
         j.company,
         j.location,
         j.job_type,
         j.salary_range,
         j.description,
         j.required_skills,
         j.created_at,
         COALESCE(u.full_name, 'Pratyusha M') AS recruiter_name,
         COUNT(a.id)::int AS applicants_count
       FROM jobs j
       LEFT JOIN users u ON u.id = j.recruiter_id
       LEFT JOIN applications a ON a.job_id = j.id
       ${whereClause}
       GROUP BY j.id, u.full_name
       ORDER BY j.created_at DESC, j.id DESC`,
      values
    );

    return res.json({ jobs: result.rows });
  } catch (err) {
    console.error('getJobs error:', err);
    return res.status(500).json({ error: 'Failed to load jobs' });
  }
};

// POST /api/jobs (recruiter only)
const createJob = async (req, res) => {
  try {
    const { title, company, location, job_type, salary_range, description, required_skills } = req.body;

    if (!title || !company || !location || !job_type || !description) {
      return res.status(400).json({
        error: 'title, company, location, job_type, and description are required',
      });
    }

    const skillsArray = normalizeSkills(required_skills);

    const result = await pool.query(
      `INSERT INTO jobs (
         recruiter_id, title, company, location, job_type, salary_range, description, required_skills
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        req.user.id,
        String(title).trim(),
        String(company).trim(),
        String(location).trim(),
        String(job_type).trim(),
        salary_range ? String(salary_range).trim() : null,
        String(description).trim(),
        skillsArray,
      ]
    );

    return res.status(201).json({ job: result.rows[0] });
  } catch (err) {
    console.error('createJob error:', err);
    return res.status(500).json({ error: 'Failed to create job' });
  }
};

// POST /api/jobs/:id/apply (seeker only, multipart PDF upload)
const applyToJob = async (req, res) => {
  const uploadedPath = req.file?.path;

  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      safeUnlink(uploadedPath);
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a PDF resume' });
    }

    const jobRes = await pool.query('SELECT * FROM jobs WHERE id = $1', [jobId]);
    if (jobRes.rows.length === 0) {
      safeUnlink(uploadedPath);
      return res.status(404).json({ error: 'Job not found' });
    }
    const job = jobRes.rows[0];

    const existing = await pool.query(
      'SELECT id FROM applications WHERE job_id = $1 AND seeker_id = $2',
      [jobId, req.user.id]
    );
    if (existing.rows.length > 0) {
      safeUnlink(uploadedPath);
      return res.status(409).json({ error: 'You have already applied to this role' });
    }

    const requiredSkills = normalizeSkills(job.required_skills);
    let matchScore = 15;
    let matchedSkills = [];
    let missingSkills = requiredSkills;
    let extractionMethod = 'fallback';

    try {
      const scored = await calculateMatchScore(uploadedPath, requiredSkills, job.description);
      if (scored && typeof scored.matchScore === 'number') {
        matchScore = Math.max(0, Math.min(100, Math.round(scored.matchScore)));
      }
      if (Array.isArray(scored?.matchedSkills)) matchedSkills = scored.matchedSkills;
      if (Array.isArray(scored?.missingSkills)) missingSkills = scored.missingSkills;
      if (scored?.extractionMethod) extractionMethod = scored.extractionMethod;
    } catch (parseErr) {
      console.warn('PDF match score fallback:', parseErr.message);
    }

    const resumeUrl = `/uploads/${path.basename(uploadedPath)}`;
    const applicantName = req.body.full_name ? String(req.body.full_name).trim() : null;
    const applicantEmail = req.body.email ? String(req.body.email).trim() : null;
    const applicantPhone = req.body.phone ? String(req.body.phone).trim() : null;
    const portfolioUrl = req.body.portfolio_url ? String(req.body.portfolio_url).trim() : null;
    const coverNote = req.body.cover_note ? String(req.body.cover_note).trim() : null;

    let insertRes;
    try {
      insertRes = await pool.query(
        `INSERT INTO applications (
           job_id, seeker_id, resume_url, match_score, status,
           applicant_name, applicant_email, applicant_phone, portfolio_url, cover_note
         )
         VALUES ($1, $2, $3, $4, 'Applied', $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          jobId,
          req.user.id,
          resumeUrl,
          matchScore,
          applicantName,
          applicantEmail,
          applicantPhone,
          portfolioUrl,
          coverNote,
        ]
      );
    } catch (colErr) {
      if (colErr.code === '42703') {
        insertRes = await pool.query(
          `INSERT INTO applications (job_id, seeker_id, resume_url, match_score, status)
           VALUES ($1, $2, $3, $4, 'Applied')
           RETURNING *`,
          [jobId, req.user.id, resumeUrl, matchScore]
        );
      } else {
        throw colErr;
      }
    }

    return res.status(201).json({
      application: insertRes.rows[0],
      ai_analysis: {
        match_score: matchScore,
        matched_skills: matchedSkills,
        missing_skills: missingSkills,
      },
    });
  } catch (err) {
    safeUnlink(uploadedPath);
    console.error('applyToJob error:', err);
    return res.status(500).json({ error: 'Failed to submit application' });
  }
};

// GET /api/jobs/my-applications (seeker only)
const getMyApplications = async (req, res) => {
  try {
    let result;
    try {
      result = await pool.query(
        `SELECT
           a.id,
           a.job_id,
           a.resume_url,
           a.match_score,
           a.status,
           a.created_at AS applied_at,
           j.title,
           j.company,
           j.location,
           j.job_type
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE a.seeker_id = $1
         ORDER BY a.created_at DESC, a.id DESC`,
        [req.user.id]
      );
    } catch (colErr) {
      if (colErr.code !== '42703') throw colErr;
      result = await pool.query(
        `SELECT
           a.id,
           a.job_id,
           a.resume_url,
           a.match_score,
           a.status,
           a.applied_at,
           j.title,
           j.company,
           j.location,
           j.job_type
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE a.seeker_id = $1
         ORDER BY a.applied_at DESC, a.id DESC`,
        [req.user.id]
      );
    }

    return res.json({ applications: result.rows });
  } catch (err) {
    console.error('getMyApplications error:', err);
    return res.status(500).json({ error: 'Failed to load applications' });
  }
};

// GET /api/jobs/:id/applicants (recruiter only)
const getJobApplicants = async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const jobCheck = await pool.query('SELECT id, recruiter_id FROM jobs WHERE id = $1', [jobId]);
    if (jobCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    let result;
    try {
      result = await pool.query(
        `SELECT
           a.id,
           a.job_id,
           a.resume_url,
           a.match_score,
           a.status,
           a.created_at AS applied_at,
           COALESCE(a.applicant_name, u.full_name) AS full_name,
           COALESCE(a.applicant_email, u.email) AS email,
           a.applicant_phone,
           a.portfolio_url,
           a.cover_note
         FROM applications a
         JOIN users u ON u.id = a.seeker_id
         WHERE a.job_id = $1
         ORDER BY a.match_score DESC, a.created_at DESC`,
        [jobId]
      );
    } catch (colErr) {
      if (colErr.code !== '42703') throw colErr;
      result = await pool.query(
        `SELECT
           a.id,
           a.job_id,
           a.resume_url,
           a.match_score,
           a.status,
           u.full_name,
           u.email
         FROM applications a
         JOIN users u ON u.id = a.seeker_id
         WHERE a.job_id = $1
         ORDER BY a.match_score DESC, a.id DESC`,
        [jobId]
      );
    }

    return res.json({ applicants: result.rows });
  } catch (err) {
    console.error('getJobApplicants error:', err);
    return res.status(500).json({ error: 'Failed to load applicants' });
  }
};

// PATCH /api/jobs/applications/:id/status (recruiter only)
const updateApplicationStatus = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const { status } = req.body;
    const allowed = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ error: 'Invalid application ID' });
    }
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid application status' });
    }

    const result = await pool.query(
      `UPDATE applications
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, appId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Application not found' });
    }

    return res.json({ application: result.rows[0] });
  } catch (err) {
    console.error('updateApplicationStatus error:', err);
    return res.status(500).json({ error: 'Failed to update status' });
  }
};

module.exports = {
  getJobs,
  createJob,
  applyToJob,
  getMyApplications,
  getJobApplicants,
  updateApplicationStatus,
};