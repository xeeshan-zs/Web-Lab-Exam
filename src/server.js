const createApp = require('./app');
const UserRepository = require('./repository/userRepository');

const PORT = process.env.PORT || 3000;
const userRepository = new UserRepository();
const app = createApp(userRepository);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
