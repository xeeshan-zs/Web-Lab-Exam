class UserRepository {
  constructor() {
    this.users = [];
  }

  async findByEmail(email) {
    return this.users.find(user => user.email === email) || null;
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
