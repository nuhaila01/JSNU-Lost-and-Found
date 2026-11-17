# JSNU Lost & Found Frontend

React + Vite frontend for the JSNU Lost & Found Forum.

## Requirements
- Node.js 20+ recommended
- Spring Boot backend running at `http://localhost:8080`
- SQL Server database configured in the backend

## Run
```powershell
npm install
npm run dev
```
Open the URL shown by Vite (normally http://localhost:5173).

## API configuration
Default API base URL is `http://localhost:8080/api`.
To change it, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`.

## Backend endpoints expected
- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/users/me`
- GET `/api/posts`
- GET `/api/posts/{id}`
- POST `/api/posts`
- PATCH `/api/posts/{id}/resolve`
- DELETE `/api/posts/{id}`

## Important integration notes
1. Login expects the backend response to contain a token field named `token`, `accessToken`, or `jwt`.
2. The current create-post form sends `categoryId` as a number and expects the backend `PostRequest` fields `postType`, `title`, `description`, `location`, and `eventDate`.
3. The frontend sends `type` as the post-list filter. If your controller uses `postType` instead, change `params.type` in `src/pages/Home.jsx` to `params.postType`.
4. Configure CORS in Spring Boot to allow `http://localhost:5173`.
5. Image upload, comments, contact requests, and notification screens are not included in this starter frontend; implement them only after the core submission flow works.
