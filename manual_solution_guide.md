# Step-by-Step Manual Solution Guide

This guide describes how to build this solution by hand from scratch. If you are asked to recreate this project on a blank computer, follow these exact steps.

---

## Step 1: Initialize the Project

1. Open your terminal (Command Prompt, PowerShell, or Bash).
2. Create a new directory and navigate into it:
   ```bash
   mkdir user-module-exam
   cd user-module-exam
   ```
3. Initialize a new Node.js project (this creates `package.json`):
   ```bash
   npm init -y
   ```

---

## Step 2: Install Dependencies

Install the web framework and test tools:
1. Install **Express** (production dependency):
   ```bash
   npm install express
   ```
2. Install **Jest** and **Supertest** (development dependencies):
   ```bash
   npm install --save-dev jest supertest
   ```

---

## Step 3: Configure Jest

Open `package.json` and change the `"test"` script to run `jest`:
```json
"scripts": {
  "test": "jest --verbose",
  "start": "node src/server.js"
}
```

---

## Step 4: Create Directory Structure

Create folders for both source code and test files:
```bash
mkdir -p src/repository src/services src/routes tests/unit tests/api
```
*(On Windows cmd, run `mkdir src src\repository src\services src\routes tests tests\unit tests\api`)*

---

## Step 5: Write Implementation Code

### 5a. The Repository Layer (`src/repository/userRepository.js`)
Create a file to act as the database layer. In production, this uses an in-memory array.
```javascript
class UserRepository {
  constructor() {
    this.users = [];
  }

  async findByEmail(email) {
    return this.users.find(u => u.email === email) || null;
  }

  async create(user) {
    const newUser = { ...user, id: String(this.users.length + 1) };
    this.users.push(newUser);
    return newUser;
  }

  async findAll() {
    return [...this.users];
  }
}
module.exports = UserRepository;
```

### 5b. The Service Layer (`src/services/userService.js`)
Create the service class that contains core business logic. It accepts the repository in the constructor (Dependency Injection).
```javascript
class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async createUser(userData) {
    const { name, email, password } = userData || {};

    // 1. Validations
    if (!name) throw new Error('Name is required');
    if (!email) throw new Error('Email is required');
    if (!password) throw new Error('Password is required');

    // 2. Duplicate Prevention
    const existing = await this.userRepository.findByEmail(email);
    if (existing) throw new Error('User with this email already exists');

    // 3. Persistence
    const createdUser = await this.userRepository.create({ name, email, password });

    // 4. Security (exclude password)
    const { password: _, ...userWithoutPassword } = createdUser;
    return userWithoutPassword;
  }

  async getAllUsers() {
    const users = await this.userRepository.findAll();
    return users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }
}
module.exports = UserService;
```

### 5c. The Route Layer (`src/routes/userRoutes.js`)
Create the router setup. It accepts `userService` and defines the paths and maps business exceptions to HTTP status codes.
```javascript
const express = require('express');

function createUserRouter(userService) {
  const router = express.Router();

  router.post('/', async (req, res) => {
    try {
      const user = await userService.createUser(req.body);
      return res.status(201).json(user);
    } catch (error) {
      if (
        error.message === 'Name is required' ||
        error.message === 'Email is required' ||
        error.message === 'Password is required'
      ) {
        return res.status(400).json({ error: error.message });
      }
      if (error.message === 'User with this email already exists') {
        return res.status(409).json({ error: error.message });
      }
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/', async (req, res) => {
    try {
      const users = await userService.getAllUsers();
      return res.status(200).json(users);
    } catch (error) {
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
}
module.exports = createUserRouter;
```

### 5d. The Express App Factory (`src/app.js`)
Build a factory function that glues the application components together:
```javascript
const express = require('express');
const UserService = require('./services/userService');
const createUserRouter = require('./routes/userRoutes');

function createApp(userRepository) {
  const app = express();
  app.use(express.json());

  const userService = new UserService(userRepository);
  app.use('/users', createUserRouter(userService));

  return app;
}
module.exports = createApp;
```

### 5e. Server Bootstrapping (`src/server.js`)
Build the startup file using a real instance of the repository:
```javascript
const createApp = require('./app');
const UserRepository = require('./repository/userRepository');

const PORT = process.env.PORT || 3000;
const repo = new UserRepository();
const app = createApp(repo);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
```

---

## Step 6: Write Tests

### 6a. Unit Tests (`tests/unit/userService.test.js`)
Use `jest.fn()` to create mock versions of repository functions.
```javascript
const UserService = require('../../src/services/userService');

describe('UserService Unit Tests', () => {
  let userService;
  let mockRepository;

  beforeEach(() => {
    mockRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      findAll: jest.fn()
    };
    userService = new UserService(mockRepository);
  });

  it('should successfully create a user and return data without password', async () => {
    mockRepository.findByEmail.mockResolvedValue(null);
    mockRepository.create.mockResolvedValue({ id: '1', name: 'John', email: 'j@example.com', password: 'pwd' });

    const result = await userService.createUser({ name: 'John', email: 'j@example.com', password: 'pwd' });

    expect(result).toEqual({ id: '1', name: 'John', email: 'j@example.com' });
    expect(result.password).toBeUndefined();
  });

  it('should throw validation error if name is missing', async () => {
    await expect(userService.createUser({ email: 'j@example.com', password: 'pwd' })).rejects.toThrow('Name is required');
  });

  it('should throw conflict error on duplicate email registration', async () => {
    mockRepository.findByEmail.mockResolvedValue({ id: '1', email: 'j@example.com' });
    await expect(userService.createUser({ name: 'John', email: 'j@example.com', password: 'pwd' })).rejects.toThrow('User with this email already exists');
  });
});
```

### 6b. API Integration Tests (`tests/api/userApi.test.js`)
Use Supertest and inject the mocked repository to test routes.
```javascript
const request = require('supertest');
const createApp = require('../../src/app');

describe('User API Integration Tests', () => {
  let app;
  let mockRepository;

  beforeEach(() => {
    mockRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      findAll: jest.fn()
    };
    app = createApp(mockRepository);
  });

  it('POST /users -> should register user and return 201 without password', async () => {
    mockRepository.findByEmail.mockResolvedValue(null);
    mockRepository.create.mockResolvedValue({ id: '1', name: 'John', email: 'j@example.com', password: 'pwd' });

    const res = await request(app)
      .post('/users')
      .send({ name: 'John', email: 'j@example.com', password: 'pwd' })
      .expect(201);

    expect(res.body).toEqual({ id: '1', name: 'John', email: 'j@example.com' });
    expect(res.body.password).toBeUndefined();
  });

  it('POST /users -> should return 400 Bad Request on missing inputs', async () => {
    await request(app)
      .post('/users')
      .send({ name: 'John' })
      .expect(400);
  });

  it('GET /users -> should return 200 list of users without password', async () => {
    mockRepository.findAll.mockResolvedValue([
      { id: '1', name: 'John', email: 'j@example.com', password: 'pwd' }
    ]);

    const res = await request(app)
      .get('/users')
      .expect(200);

    expect(res.body).toEqual([{ id: '1', name: 'John', email: 'j@example.com' }]);
    expect(res.body[0].password).toBeUndefined();
  });
});
```

---

## Step 7: Run Tests

Run your tests using:
```bash
npm test
```
All tests should pass.
