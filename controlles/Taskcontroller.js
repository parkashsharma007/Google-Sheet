// const mongoose = require("mongoose");
// const Task = require("../models/Taskmodel");

// const ensureDatabaseConnection = (res) => {
//   if (mongoose.connection.readyState !== 1) {
//     res.status(503).json({
//       message:
//         "Database connect nahi ho raha. MongoDB Atlas me current IP whitelist karo, phir backend restart karo.",
//     });
//     return false;
//   }

//   return true;
// };

// exports.getTask = async (req, res) => {
//   try {
//     if (!ensureDatabaseConnection(res)) return;

//     const tasks = await Task.find().sort({ createdAt: -1 });
//     return res.json(tasks);
//   } catch (err) {
//     return res.status(500).json({ message: err.message });
//   }
// };

// exports.createTask = async (req, res) => {
//   try {
//     if (!ensureDatabaseConnection(res)) return;

//     const { title, description, dueDate } = req.body;

//     if (!title?.trim()) {
//       return res.status(400).json({ message: "Title is required" });
//     }

//     const newTask = new Task({
//       title: title.trim(),
//       description: description?.trim() || "",
//       dueDate: dueDate || null,
//     });

//     const savedTask = await newTask.save();
//     return res.status(201).json(savedTask);
//   } catch (err) {
//     return res.status(500).json({ message: err.message });
//   }
// };

// exports.updateTask = async (req, res) => {
//   try {
//     if (!ensureDatabaseConnection(res)) return;

//     const { id } = req.params;

//     const updatedTask = await Task.findByIdAndUpdate(id, req.body, {
//       new: true,
//     });

//     if (!updatedTask) {
//       return res.status(404).json({ message: "Task not found" });
//     }

//     return res.status(200).json(updatedTask);
//   } catch (err) {
//     return res.status(500).json({ message: err.message });
//   }
// };

// exports.deleteTask = async (req, res) => {
//   try {
//     if (!ensureDatabaseConnection(res)) return;

//     const { id } = req.params;

//     const deletedTask = await Task.findByIdAndDelete(id);

//     if (!deletedTask) {
//       return res.status(404).json({ message: "Task not found" });
//     }

//     return res.status(200).json({ message: "Task deleted successfully" });
//   } catch (err) {
//     return res.status(500).json({ message: err.message });
//   }
// };

// exports.importTask = async (req, res) => {
//   try {
//     if (!ensureDatabaseConnection(res)) return;

//     const { sheetUrl } = req.body;

//     if (!sheetUrl || !sheetUrl.includes("docs.google.com")) {
//       return res.status(400).json({ message: "Invalid Google Sheets link" });
//     }

//     const sheetId = sheetUrl.split("/d/")[1]?.split("/")[0];

//     if (!sheetId) {
//       return res.status(400).json({ message: "Invalid Sheet ID" });
//     }

//     const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
//     const response = await fetch(csvUrl);

//     if (!response.ok) {
//       return res.status(400).json({ message: "Unable to fetch Google Sheet" });
//     }

//     const csvText = await response.text();
//     const rows = csvText.split("\n").slice(1);
//     let importedCount = 0;

//     for (const row of rows) {
//       const [title, description, dueDate] = row.split(",");

//       if (!title?.trim()) {
//         continue;
//       }

//       const exists = await Task.findOne({ title: title.trim(), sheetId });

//       if (!exists) {
//         await Task.create({
//           title: title.trim(),
//           description: description?.trim() || "",
//           dueDate: dueDate ? new Date(dueDate) : null,
//           source: "google-sheet",
//           sheetId,
//         });

//         importedCount += 1;
//       }
//     }

//     return res.status(200).json({
//       message: "Tasks imported successfully",
//       importedCount,
//     });
//   } catch (err) {
//     return res.status(500).json({ message: err.message });
//   }
// };
const Task = require("../models/Taskmodel");

// ✅ GET ALL TASKS
exports.getTask = async (req, res) => {
    try {
        const tasks = await Task.find().sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ✅ CREATE TASK
exports.createTask = async (req, res) => {
    try {
        const { title, description, dueDate } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: "Title is required" });
        }

        const newTask = new Task({
            title: title.trim(),
            description: description?.trim() || "",
            dueDate: dueDate || null,
        });

        const savedTask = await newTask.save();
        res.status(201).json(savedTask);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ✅ UPDATE TASK
exports.updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        const updatedTask = await Task.findByIdAndUpdate(id, req.body, {
            new: true,
        });

        if (!updatedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json(updatedTask);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ✅ DELETE TASK
exports.deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedTask = await Task.findByIdAndDelete(id);

        if (!deletedTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.status(200).json({ message: "Task deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ✅ IMPORT TASK FROM GOOGLE SHEET
exports.importTask = async (req, res) => {
    try {
        const { sheetUrl } = req.body;

        if (!sheetUrl || !sheetUrl.includes("docs.google.com")) {
            return res.status(400).json({ message: "Invalid Google Sheets link" });
        }

        const sheetId = sheetUrl.split("/d/")[1]?.split("/")[0];

        if (!sheetId) {
            return res.status(400).json({ message: "Invalid Sheet ID" });
        }

        const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

        const response = await fetch(csvUrl);

        if (!response.ok) {
            return res.status(400).json({ message: "Unable to fetch Google Sheet" });
        }

        const csvText = await response.text();
        const rows = csvText.split("\n").slice(1);

        let importedCount = 0;

        for (const row of rows) {
            const [title, description, dueDate] = row.split(",");

            if (!title || !title.trim()) continue;

            await Task.create({
                title: title.trim(),
                description: description?.trim() || "",
                dueDate: dueDate ? new Date(dueDate) : null,
                source: "google-sheet",
            });

            importedCount++;
        }

        res.status(200).json({
            message: "Tasks imported successfully",
            importedCount,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};