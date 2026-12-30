# JobPulse-AI (JP)

Full-stack job portal built with **Next.js**, **Express.js (CommonJS)**, and **PostgreSQL**, featuring PDF resume uploads, skill-alias match scoring, a job seeker dashboard, and a **Recruiter Studio** for ranking applicants and managing hiring pipelines.

## Key Features

- **Job Discovery & Search:** Filter listings by keyword, location, and job type (`Internship`, `Full-time`).
- **Resume-Based Match Scoring:** Uploads PDF resumes via `multer`, extracts text with `pdf-parse` (with skill-alias normalization and safe fallbacks), and computes match scores, matched skills, and missing skills.
- **Job Seeker Dashboard:** Track submitted applications, resume links, AI match scores, and live pipeline statuses.
- **Recruiter Studio:** Publish new roles, inspect live applicant counts, review ranked candidates with PDF downloads, and update statuses (`Applied`, `Shortlisted`, `Interview`, `Offered`, `Rejected`).

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express.js (CommonJS), `multer`, `pdf-parse`
- **Database:** PostgreSQL
- **Tooling & Hosting:** Git / GitHub (`pratyusha8283/JobPulse-AI`), VS Code

## Project Structure

```text
job-portal/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   │   └── jobController.js
│   │   ├── routes/
│   │   ├── utils/
│   │   │   └── matchScore.js
│   │   └── server.js
│   ├── uploads/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   │   ├── recruiter/
│   │   │   │   └── seeker/
│   │   │   └── page.tsx
│   │   ├── components/
│   │   └── lib/
│   └── package.json
└── .gitignore
