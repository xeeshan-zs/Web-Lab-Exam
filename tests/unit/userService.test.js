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

  describe('createUser', () => {
    it('should successfully create a user and return user details without password', async () => {
      const userInput = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'securepassword123'
      };

      const createdUserInDb = {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com',
        password: 'securepassword123'
      };

      mockRepository.findByEmail.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(createdUserInDb);

      const result = await userService.createUser(userInput);

      expect(mockRepository.findByEmail).toHaveBeenCalledWith('john@example.com');
      expect(mockRepository.create).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'securepassword123'
      });
      expect(result).toEqual({
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      });
      expect(result.password).toBeUndefined();
    });

    it('should throw validation error when name is missing', async () => {
      const userInput = {
        email: 'john@example.com',
        password: 'securepassword123'
      };

      await expect(userService.createUser(userInput)).rejects.toThrow('Name is required');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should throw validation error when email is missing', async () => {
      const userInput = {
        name: 'John Doe',
        password: 'securepassword123'
      };

      await expect(userService.createUser(userInput)).rejects.toThrow('Email is required');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should throw validation error when password is missing', async () => {
      const userInput = {
        name: 'John Doe',
        email: 'john@example.com'
      };

      await expect(userService.createUser(userInput)).rejects.toThrow('Password is required');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should throw duplicate error when email is already registered', async () => {
      const userInput = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'securepassword123'
      };

      const existingUser = {
        id: '1',
        name: 'Existing User',
        email: 'john@example.com',
        password: 'otherpassword'
      };

      mockRepository.findByEmail.mockResolvedValue(existingUser);

      await expect(userService.createUser(userInput)).rejects.toThrow(
        'User with this email already exists'
      );
      expect(mockRepository.findByEmail).toHaveBeenCalledWith('john@example.com');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('getAllUsers', () => {
    it('should return all users and exclude their passwords', async () => {
      const mockUsers = [
        { id: '1', name: 'Alice', email: 'alice@example.com', password: 'passwordA' },
        { id: '2', name: 'Bob', email: 'bob@example.com', password: 'passwordB' }
      ];

      mockRepository.findAll.mockResolvedValue(mockUsers);

      const result = await userService.getAllUsers();

      expect(mockRepository.findAll).toHaveBeenCalled();
      expect(result).toEqual([
        { id: '1', name: 'Alice', email: 'alice@example.com' },
        { id: '2', name: 'Bob', email: 'bob@example.com' }
      ]);
      expect(result[0].password).toBeUndefined();
      expect(result[1].password).toBeUndefined();
    });
  });
});
