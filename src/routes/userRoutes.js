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
