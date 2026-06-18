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

  describe('POST /users', () => {
    it('should successfully register a new user and return details without password', async () => {
      const newUserPayload = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecretpassword'
      };

      const dbSavedUser = {
        id: '123',
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecretpassword'
      };

      mockRepository.findByEmail.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(dbSavedUser);

      const response = await request(app)
        .post('/users')
        .send(newUserPayload)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(response.body).toEqual({
        id: '123',
        name: 'Jane Doe',
        email: 'jane@example.com'
      });
      expect(response.body.password).toBeUndefined();

      expect(mockRepository.findByEmail).toHaveBeenCalledWith('jane@example.com');
      expect(mockRepository.create).toHaveBeenCalledWith({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecretpassword'
      });
    });

    it('should return 400 Bad Request if name is missing', async () => {
      const payload = {
        email: 'jane@example.com',
        password: 'supersecretpassword'
      };

      const response = await request(app)
        .post('/users')
        .send(payload)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toEqual({ error: 'Name is required' });
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should return 400 Bad Request if email is missing', async () => {
      const payload = {
        name: 'Jane Doe',
        password: 'supersecretpassword'
      };

      const response = await request(app)
        .post('/users')
        .send(payload)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toEqual({ error: 'Email is required' });
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should return 400 Bad Request if password is missing', async () => {
      const payload = {
        name: 'Jane Doe',
        email: 'jane@example.com'
      };

      const response = await request(app)
        .post('/users')
        .send(payload)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toEqual({ error: 'Password is required' });
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should return 409 Conflict if registering with a duplicate email', async () => {
      const payload = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'supersecretpassword'
      };

      const existingUser = {
        id: '99',
        name: 'Older Jane',
        email: 'jane@example.com',
        password: 'olderpassword'
      };

      mockRepository.findByEmail.mockResolvedValue(existingUser);

      const response = await request(app)
        .post('/users')
        .send(payload)
        .expect('Content-Type', /json/)
        .expect(409);

      expect(response.body).toEqual({ error: 'User with this email already exists' });
      expect(mockRepository.findByEmail).toHaveBeenCalledWith('jane@example.com');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('GET /users', () => {
    it('should retrieve all users and not expose their passwords', async () => {
      const mockDbUsers = [
        { id: '1', name: 'Alice', email: 'alice@example.com', password: 'password1' },
        { id: '2', name: 'Bob', email: 'bob@example.com', password: 'password2' }
      ];

      mockRepository.findAll.mockResolvedValue(mockDbUsers);

      const response = await request(app)
        .get('/users')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).toEqual([
        { id: '1', name: 'Alice', email: 'alice@example.com' },
        { id: '2', name: 'Bob', email: 'bob@example.com' }
      ]);
      expect(response.body[0].password).toBeUndefined();
      expect(response.body[1].password).toBeUndefined();

      expect(mockRepository.findAll).toHaveBeenCalled();
    });
  });
});
