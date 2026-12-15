# SkillSphere

SkillSphere is a web-based learning platform where students can browse courses, study lesson materials, take quizzes, track progress, and earn certificates. It also provides teacher and administrator areas for managing learning content and platform activity.

## Features

- Course catalogue with categories, course details, and learner enrollment
- PDF-based lessons with reading progress tracking
- Module quizzes and final assessments
- Student dashboard, profiles, and course certificates with verification
- Separate teacher and administrator areas
- Account registration, login, and password recovery

## Tech stack

- Next.js 15 with the App Router
- React 19 and TypeScript
- SQLite using Node.js's built-in `node:sqlite` module
- Tailwind CSS 4

## Getting started

### Requirements

- Node.js 22.6 or newer
- npm

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Sample data is initialized automatically when the API first needs it. You can also initialize it manually:

```bash
npm run seed
```

The seed script adds example users, courses, and learning materials. It does not overwrite a database that already contains users.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Start the production server |
| `npm run lint` | Run the Next.js lint command |
| `npm run seed` | Initialize the local database with sample content |

## Data and configuration

- The SQLite database is stored as `skillsphere.db` in the project directory. It is local data and is intentionally excluded from Git.
- The application creates a local `.auth-secret` automatically when needed. For deployment, configure a stable `AUTH_SECRET` environment variable with at least 32 characters. Do not commit secrets.
- The database and authentication secret must be stored persistently in production. The SQLite database requires a writable, persistent filesystem.
- Lesson PDFs and other static assets are stored under `public/uploads/`.

## Project structure

```text
src/
  app/         Pages and API routes
  components/  Shared interface components
  db/          SQLite schema, connection, and seed data
  lib/         Authentication and shared utilities
public/
  uploads/     Lesson PDFs and static assets
```
