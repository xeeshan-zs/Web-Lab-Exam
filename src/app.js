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
