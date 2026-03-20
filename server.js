// const path = require("path");
// const express = require("express");
// require("dotenv").config({ path: path.join(__dirname, ".env") });
// const mongoose = require("mongoose");
// const cors = require("cors");
// const {
//   getTask,
//   createTask,
//   updateTask,
//   deleteTask,
//   importTask,
// } = require("./controlles/Taskcontroller");

// const app = express();

// app.use(express.json());
// app.use(cors());

// mongoose
//   .connect(process.env.MONGO_URI, {
//     serverSelectionTimeoutMS: 5000,
//   })
//   .then(() => console.log("MongoDB Connected successfully"))
//   .catch((err) => console.log("MongoDB connection error:", err.message));

// app.get("/", (req, res) => {
//   res.send("API is connected");
// });

// app.get("/tasks", getTask);
// app.post("/tasks", createTask);
// app.put("/tasks/:id", updateTask);
// app.delete("/tasks/:id", deleteTask);
// app.post("/import", importTask);

// const port = process.env.PORT || 5000;

// app.listen(port, () => {
//   console.log(`Server is running on port ${port}`);
// });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const {
    getTask,
    createTask,
    updateTask,
    deleteTask,
    importTask,
} = require("./controlles/Taskcontroller"); // ✅ FIXED

const app = express();

// ✅ Middleware
app.use(express.json());
app.use(cors());

// ✅ Test Route
app.get("/", (req, res) => {
    res.send("API is running 🚀");
});

// ✅ Routes
app.get("/tasks", getTask);
app.post("/tasks", createTask);
app.put("/tasks/:id", updateTask);
app.delete("/tasks/:id", deleteTask);
app.post("/import", importTask);

// ✅ Error Handler
app.use((err, req, res, next) => {
    console.error("❌ Error:", err.message);
    res.status(500).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
});

// ✅ Start Server After DB Connect
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        console.log("🔄 Connecting to MongoDB...");

        await mongoose.connect(process.env.MONGO_URI);

        console.log("✅ MongoDB Connected");

        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });

    } catch (error) {
        console.log("❌ MongoDB Connection Error:");
        console.log(error.message); // clean output
    }
};

startServer();