const express = require("express");
const cors = require("cors");
require("dotenv").config();
/**
 * Imports the database connection function
 * responsible for connecting to MongoDB Atlas.
 */
const { connectDB } = require("./config/db");

/**
 * Imports the AI router responsible for handling
 * professional interactions between therapists
 * and the AI BOT.
 */
const aiRouter = require("./routers/ai.route");

const participantRouter = require("./routers/participant.route");

const scenarioRouter = require("./routers/scenario.route");
const conversationRouter = require("./routers/conversation.route");
const adminRouter = require("./routers/admin.route");

// Create the Express application.
const app = express();

// Enable Cross-Origin Resource Sharing.
app.use(cors());

/**
 * Registers the Express JSON parsing middleware.
 * Parses incoming JSON request bodies and makes
 * the data accessible through req.body.
 */
app.use(express.json());

app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(503).json({
      message: "Database connection failed",
    });
  }
});
/**
 * Registers the application routers under
 * their corresponding API base paths.
 */
app.use("/api/ai", aiRouter);
app.use("/api/participants", participantRouter);
app.use("/api/scenarios", scenarioRouter);
app.use("/api/conversations", conversationRouter);
app.use("/api/admin", adminRouter);

// Test endpoint to verify that the server is running
app.get("/", (req, res) => {
  res.json({
    message: "AI Therapy Support API is running",
  });
});

// Define the server port.
const PORT = process.env.PORT || 5000;

/**
 * Initializes the application by establishing
 * a database connection before starting the
 * Express server.
 *
 * @returns {Promise<void>}
 */ async function startServer() {
  try {
    // Connect to MongoDB Atlas.
    await connectDB();

    // Start the Express server.
    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    server.on("error", (error) => {
      console.error("Server error:", error.code);
      process.exit(1);
    });
  } catch (error) {
    console.error("Application startup failed:", error.message);

    // Display detailed database connection errors.
    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.error("Server:", address);
        console.error("Error:", server.error?.message);
        console.error("Cause:", server.error?.cause?.message);
      }
    }

    process.exit(1);
  }
}

// Initialize the application.
if (require.main === module) {
  startServer();
}

module.exports = app;
