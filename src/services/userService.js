class UserService {
  constructor(userRepository) {
    if (!userRepository) {
      throw new Error('UserRepository is required');
    }
    this.userRepository = userRepository;
  }

  async createUser(userData) {
    const { name, email, password } = userData || {};

    if (!name) {
      throw new Error('Name is required');
    }
    if (!email) {
      throw new Error('Email is required');
    }
    if (!password) {
      throw new Error('Password is required');
    }

    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const createdUser = await this.userRepository.create({ name, email, password });
    
    // Ensure sensitive data like password is NOT exposed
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
