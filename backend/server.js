const dotenv = require('dotenv');
dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');
const validateJwtSecret = require('./utils/validateJwtSecret');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateJwtSecret(process.env.JWT_SECRET);
  } catch (error) {
    console.error(`Fatal error: ${error.message}`);
    process.exit(1);
  }

  try {
    const conn = await connectDB();
    console.log(`MongoDB connected: ${conn.connection.host}`);

    app.listen(PORT, () => {
      console.log(`DevTrack server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

startServer();
