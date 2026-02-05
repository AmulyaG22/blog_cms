# Sustainable Blog CMS for Knowledge Sharing

A full‑stack Blog CMS focused on sustainable knowledge sharing, highlighting SDG topics like Education, Environment, and Health.

Tech stack:
- Backend: Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, express-validator
- Frontend: React, Vite, TailwindCSS, React Router, Axios

Directory layout:
```
blog_cms/
├─ backend/
│  ├─ models/
│  │  ├─ User.js
│  │  ├─ Post.js
│  │  └─ Comment.js
│  ├─ middleware/
│  │  ├─ auth.js
│  │  └─ validation.js
│  ├─ routes/
│  │  ├─ auth.js
│  │  ├─ posts.js
│  │  └─ comments.js
│  ├─ utils/
│  │  ├─ constants.js
│  │  └─ seedData.js
│  ├─ .env (create locally)
│  ├─ .gitignore
│  ├─ package.json
│  └─ server.js
├─ frontend/
│  ├─ public/ (optional)
│  ├─ src/
│  │  ├─ components/
│  │  │  ├─ CommentForm.jsx
│  │  │  ├─ CommentList.jsx
│  │  │  ├─ Footer.jsx
│  │  │  └─ Navbar.jsx
│  │  ├─ pages/
│  │  │  ├─ CreatePost.jsx
│  │  │  ├─ Home.jsx
│  │  │  ├─ Login.jsx
│  │  │  └─ Register.jsx
│  │  │  └─ SinglePost.jsx
│  │  ├─ state/
│  │  │  └─ AuthContext.jsx
│  │  ├─ utils/
│  │  │  └─ api.js
│  │  ├─ App.jsx
│  │  ├─ index.css
│  │  └─ main.jsx
│  ├─ .env (create locally) / env.example (documented below)
│  ├─ package.json
│  ├─ postcss.config.js
│  ├─ tailwind.config.js
│  ├─ vite.config.js
│  └─ index.html
└─ .gitignore
```

## Backend Setup

1) Prerequisites:
- Node.js LTS
- MongoDB running locally (or a connection string)

2) Configure environment variables in `backend/.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/sustainable_blog_cms
JWT_SECRET=change_me_in_production
JWT_EXPIRE=7d
NODE_ENV=development
```

3) Install dependencies and run:
```
cd backend
npm install
npm run dev
```
- API base URL: http://localhost:5000/api
- Health check: GET http://localhost:5000/api/health

4) Seed sample data:
```
npm run seed
```
Credentials from seed:
- alice@example.com / Password123 (admin)
- bob@example.com / Password123

## Frontend Setup

1) Configure environment variables (optional):
- Create `frontend/env.example` (not dotfile) with:
```
VITE_API_BASE_URL=http://localhost:5000/api
```
- You can copy it to `frontend/.env` locally (kept out of version control).

2) Install and run the dev server:
```
cd ../frontend
npm install
npm run dev
```
- App URL: http://localhost:3000

## Key Features Implemented
- Auth: Register, Login, Profile fetch (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`).
- Posts CRUD: Create, list with pagination/filters, get by slug/id, update, delete, like.
- Comments CRUD: Create, list per post with pagination, update, soft delete, like.
- Validation and errors: Centralized rules in `backend/middleware/validation.js`.
- SDG highlighting: Visual emphasis on Education, Environment, Health via category badges in the UI.
- Tags and categories: Supported in post schema and API; tags shown on post page and cards.
- Responsive UI: Tailwind layout and components designed mobile-first.

## API Overview (selected)
- Auth
  - POST `/api/auth/register`
  - POST `/api/auth/login`
  - GET `/api/auth/me` (Bearer token)
- Posts
  - GET `/api/posts?category=&tag=&sdg=&search=&page=&limit=&sort=`
  - GET `/api/posts/slug/:slug`
  - GET `/api/posts/:id`
  - GET `/api/posts/featured`
  - GET `/api/posts/categories`
  - GET `/api/posts/tags`
  - POST `/api/posts` (auth)
  - PUT `/api/posts/:id` (author/admin)
  - DELETE `/api/posts/:id` (author/admin)
  - POST `/api/posts/:id/like` (auth)
- Comments
  - GET `/api/comments/post/:postId?page=&limit=`
  - POST `/api/comments/:postId` (auth)
  - PUT `/api/comments/:id` (author/admin)
  - DELETE `/api/comments/:id` (author/admin)
  - POST `/api/comments/:id/like` (auth)

Notes:
- Auth uses Authorization: `Bearer <token>` header.
- `backend/server.js` configures CORS for `http://localhost:3000` in development.

## Development Tips
- Adjust allowed frontend origin in `backend/server.js` when deploying.
- 200 wpm reading time estimation is computed in `models/Post.js` on save.
- Slugs auto‑generated from titles; ensure titles are unique enough to avoid collisions.
- To change categories/SDGs lists, edit `backend/utils/constants.js` and re-seed or update posts accordingly.

## Roadmap Ideas
- Rich text editor for post creation
- Image uploads (S3/Cloudinary)
- Role‑based admin dashboard
- Rate limiting and logging improvements
- Testing with Jest and Supertest

## License
MIT
