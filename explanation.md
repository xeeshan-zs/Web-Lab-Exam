# Lab Exam Presentation & Demonstration Guide

This guide is designed to help you explain the architecture, design choices, and test suites to your examiner, as well as show you how to run and demonstrate the application.

---

## 1. Key Concepts to Explain (The "Why")

If the examiner asks about the design, highlight these three architectural decisions:

### A. Separation of Concerns (Layered Architecture)
The application is separated into distinct layers to make it modular, maintainable, and testable:
1. **Repository Layer (`userRepository.js`):** Interacts directly with data persistence (e.g., database). In our case, it manages an in-memory array.
2. **Service Layer (`userService.js`):** Contains the business rules. It validates inputs, ensures email uniqueness, and strips sensitive fields before returning data.
3. **Controller/Routing Layer (`userRoutes.js`):** Handles HTTP requests and maps business results/errors to appropriate HTTP status codes (200, 201, 400, 409).
4. **App Factory (`app.js`):** Wires the layers together.

### B. Dependency Injection (DI)
* **What is it?** Instead of `UserService` or `app.js` hardcoding `const db = require('./db')`, they receive the repository instance as a constructor argument.
* **Why did we use it?** For **testability**. In our integration tests, we can construct the Express app with a fully mocked repository (`createApp(mockRepository)`). This ensures our API tests never hit a real database, run in milliseconds, and don't pollute data.

### C. Security & Data Protection (Password Stripping)
* **What is it?** We ensure the `password` field is never exposed.
* **How?** Inside `UserService`, as soon as a user is created or fetched, we destructure the object: `const { password, ...userWithoutPassword } = user` and return only `userWithoutPassword`.

---

## 2. File-by-File Explanation (The "How")

### [userRepository.js](./src/repository/userRepository.js)
* **Role:** Simplifies database interactions.
* **Key Methods:** `findByEmail(email)`, `create(user)`, and `findAll()`.
* *Exam Answer:* *"This acts as our Data Access Object (DAO). In a real production app, this would use mongoose or pg-promise to talk to a database, but here it manages an in-memory collection."*

### [userService.js](./src/services/userService.js)
* **Role:** Business logic and validations.
* *Exam Answer:* *"Before saving a user, we check if name, email, or password are missing and throw validation errors. We also query the repository to ensure the email doesn't already exist, and we destructure the result to remove the password field from the return value."*

### [userRoutes.js](./src/routes/userRoutes.js)
* **Role:** Maps endpoints to the service.
* *Exam Answer:* *"We handle incoming POST and GET requests. We map custom business errors to HTTP statuses: validation failures return a `400 Bad Request`, duplicate emails return a `409 Conflict`, and successful creation returns `201 Created`."*

### [app.js](./src/app.js)
* **Role:** Configures Express.
* *Exam Answer:* *"This is a factory function that takes a userRepository as an input, instantiates the UserService, mounts the router under `/users`, and returns the app instance. This allows us to pass mock repositories in tests."*

---

## 3. Explaining the Test Suite

### Unit Tests (`userService.test.js`)
* **Purpose:** Test the business logic of `UserService` in isolation.
* *Exam Answer:* *"We mock the repository methods using `jest.fn()`. We mock `findByEmail` and `create` to return mock data. This isolates the Service layer from database details, allowing us to test all success and failure branches (missing inputs, duplicate emails) instantly."*

### API Integration Tests (`userApi.test.js`)
* **Purpose:** Test HTTP requests/responses using Supertest.
* *Exam Answer:* *"We construct the app using a mocked repository. Supertest sends real HTTP requests to the in-memory Express server. We assert that: POST /users registers a user and returns `201` with no password; invalid payloads return `400`; duplicates return `409`; and GET /users returns `200` with the user list (no passwords exposed)."*

---

## 4. Running the Code (Step-by-Step commands)

If your examiner asks you to run the code, use these commands:

### Command 1: Run the Jest Test Suite
To run all tests and display a detailed description of every test case:
```powershell
npm test
```
*(This triggers `jest --verbose` which prints the exact hierarchy of unit and API tests).*

### Command 2: Start the Server locally
To start the live web server on port 3000:
```powershell
npm start
```
*(It will output `Server is running on port 3000`)*

### Command 3: Send a manual registration request (Demo)
Once the server is running (with `npm start`), you can open a new terminal tab and register a user using `curl` (PowerShell command):
```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/users" -ContentType "application/json" -Body '{"name":"Jane Doe","email":"jane@example.com","password":"mypassword"}'
```
* **Expected Output:** `{ "id": "1", "name": "Jane Doe", "email": "jane@example.com" }` (Notice that **no** password field is returned).

### Command 4: Retrieve all users (Demo)
Retrieve the list of users you just added:
```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/users"
```
* **Expected Output:** `[{ "id": "1", "name": "Jane Doe", "email": "jane@example.com" }]`
