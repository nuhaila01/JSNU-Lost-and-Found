# JSNU Lost & Found Forum

A full-stack campus lost-and-found website built with React + Vite, Spring Boot, Spring Security/JWT, and Microsoft SQL Server.

## Features

- Student registration and login using Student ID and password
- Passwords stored as BCrypt hashes (never as plain text)
- Browse active lost and found posts
- Search posts and filter by LOST / FOUND
- Create, view, edit, resolve, and archive your own posts
- Post categories and event dates
- Contact method and contact details on each post
- Location is optional for LOST posts and required for FOUND posts
- Public browsing; login required for creating and managing posts
- Role field supports an administrator account

## Requirements on Windows

- Windows 10/11
- Java JDK 21 (set `JAVA_HOME` and ensure `java` works in PowerShell)
- Node.js 20 or later (includes npm)
- Microsoft SQL Server (Express or Developer is fine)
- SQL Server Management Studio (SSMS)
- SQL Server TCP/IP enabled and listening on port 1433

## 1. Create the database

1. Start SQL Server and open SSMS.
2. Connect to your local SQL Server instance.
3. Open `jsnu-lost-found-backend/database/01_create_database_and_schema.sql`.
4. Execute the entire script.
5. Confirm that the `JSNU_LostFound` database exists and that it contains `users`, `categories`, and `posts`.

The script is safe to run against an existing project database: it creates missing tables/columns, makes `posts.location` nullable, adds the contact fields if missing, and inserts any missing default categories. It does not delete existing posts or users.

If your SQL Server instance is not listening on `localhost:1433`, update `DB_URL` in the backend `.env` file in the next step.

## 2. Configure the backend database connection

1. Open `jsnu-lost-found-backend`.
2. Copy `.env.example` and name the copy `.env`.
3. Edit `.env` and enter the SQL Server login that has permission to access `JSNU_LostFound`:

```properties
DB_URL=jdbc:sqlserver://localhost:1433;databaseName=JSNU_LostFound;encrypt=true;trustServerCertificate=true
DB_USERNAME=your_sql_server_username
DB_PASSWORD=your_sql_server_password
JWT_SECRET=use_a_private_random_secret_at_least_32_characters_long
JWT_EXPIRATION=86400000
```
## 3. Run the backend

Open PowerShell in `jsnu-lost-found-backend` and run:

```powershell
.\\run-backend.ps1
```

Wait until Spring Boot reports that Tomcat has started on port 8080. Keep this terminal open.

Backend base URL: `http://localhost:8080/api`

## 4. Run the frontend

Open a second PowerShell window in `jsnu-lost-found-frontend` and run:

```powershell
.\\run-frontend.ps1
```


`http://localhost:5173`

## 5. Create an account and use the website

1. Select **Register**.
2. Enter your full name, Student ID, optional email, and a password of at least 8 characters.
3. Log in using that Student ID and password.
4. Select **Report Item** to create a post.
5. Choose **Lost Item** or **Found Item**:
   - LOST: location is optional.
   - FOUND: location is required.
6. Add the item category, title, description, date, and optional contact information.
7. Open a post to see its details. The owner can edit it, mark it resolved, or delete/archive it.
8. Use the search field and type filter on the home page to find posts.

## 6. Optional: make your account an administrator

Register and log in once so your user record exists. Then:

1. Open `jsnu-lost-found-backend/database/02_promote_registered_user_to_admin.sql` in SSMS.
2. Replace `REPLACE_WITH_YOUR_STUDENT_ID` with your registered Student ID.
3. Execute the script.
4. Log out and log in again so the new role is included in your JWT.

## 7. Stop the application

- In the frontend terminal, press `Ctrl + C`.
- In the backend terminal, press `Ctrl + C`.

## Troubleshooting

### Backend says it cannot connect to SQL Server
- Confirm the SQL Server service is running.
- Confirm TCP/IP is enabled in SQL Server Configuration Manager.
- Confirm the server listens on port 1433, or update `DB_URL`.
- Confirm `DB_USERNAME` and `DB_PASSWORD` in `.env` are correct and that SQL Server allows SQL logins.
- In SSMS, verify the login can open `JSNU_LostFound`.

### Login returns 403 or the browser shows a generic error
- Stop every running copy of the backend with `Ctrl + C`.
- In PowerShell, run `netstat -ano | findstr :8080` to check whether another process is still using port 8080.
- Restart the backend using `run-backend.ps1` and confirm the startup log belongs to this project.
- Test with a registered Student ID. An incorrect Student ID or password should return HTTP 401 with the message `Incorrect student ID or password. Please try again.`
- The backend's login and registration routes are explicitly public and excluded from JWT filtering. The security layer returns JSON error messages instead of an empty response.

### Post creation says location is required
- Location is required only for FOUND posts. It is optional for LOST posts.
- Ensure you executed the database script, which changes `posts.location` to allow NULL.

### Port already in use
- Frontend uses port 5173 and backend uses port 8080. Stop the old process or close its terminal before starting another copy.

## Project structure

```text
JSNU-Lost-and-Found/
├── jsnu-lost-found-backend/
│   ├── database/
│   ├── src/
│   ├── .env.example
│   ├── run-backend.ps1
│   └── mvnw.cmd
├── jsnu-lost-found-frontend/
│   ├── src/
│   ├── package.json
│   └── run-frontend.ps1
└── README.md
```


