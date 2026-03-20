const Task = require("../models/Taskmodel");

const splitCsvRow = (row = "") =>
    row
        .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
        .map((value) => value.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));

const parseCsvText = (csvText = "") => {
    const normalizedRows = csvText
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .filter((row) => row.trim());

    if (normalizedRows.length <= 1) {
        return [];
    }

    return normalizedRows.slice(1).map(splitCsvRow);
};

const extractSheetDetails = (sheetUrl) => {
    try {
        const parsedUrl = new URL(sheetUrl);

        if (!parsedUrl.hostname.includes("docs.google.com")) {
            return null;
        }

        const isPublishedCsvLink =
            parsedUrl.pathname.includes("/spreadsheets/d/e/") &&
            (parsedUrl.searchParams.get("output") === "csv" ||
                parsedUrl.pathname.endsWith("/pub"));

        if (isPublishedCsvLink) {
            parsedUrl.searchParams.set("output", "csv");

            return {
                type: "published-csv",
                sheetId: null,
                gid: "",
                csvUrl: parsedUrl.toString(),
            };
        }

        const match = parsedUrl.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
        if (!match?.[1]) {
            return null;
        }

        const gidFromSearch = parsedUrl.searchParams.get("gid");
        const gidFromHash = parsedUrl.hash.includes("gid=")
            ? parsedUrl.hash.split("gid=")[1]?.split("&")[0]
            : "";

        return {
            type: "sheet",
            sheetId: match[1],
            gid: gidFromSearch || gidFromHash || "",
            csvUrl: null,
        };
    } catch (error) {
        return null;
    }
};

const buildCsvUrl = ({ type, sheetId, gid, csvUrl }) => {
    if (type === "published-csv") {
        return csvUrl;
    }

    return gid
        ? `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`
        : `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
};

const parseDueDateValue = (value) => {
    if (!value) {
        return null;
    }

    const trimmedValue = value.trim();
    const ddmmyyyyMatch = trimmedValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

    if (ddmmyyyyMatch) {
        const [, day, month, year] = ddmmyyyyMatch;
        const parsedDate = new Date(
            Number(year),
            Number(month) - 1,
            Number(day)
        );

        return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
    }

    const parsedDate = new Date(trimmedValue);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
};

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

        const sheetDetails = extractSheetDetails(sheetUrl);

        if (!sheetDetails || (sheetDetails.type === "sheet" && !sheetDetails.sheetId)) {
            return res.status(400).json({ message: "Invalid Google Sheet link" });
        }

        const csvUrl = buildCsvUrl(sheetDetails);

        const response = await fetch(csvUrl);

        if (!response.ok) {
            return res.status(400).json({
                message:
                    "Unable to fetch Google Sheet. Sheet ko 'Anyone with the link can view' karo ya published CSV link use karo.",
            });
        }

        const csvText = await response.text();
        if (
            !csvText.trim() ||
            csvText.includes("<!DOCTYPE html>") ||
            csvText.includes("<html")
        ) {
            return res.status(400).json({
                message:
                    "Google Sheet ka CSV data nahi mila. Sheet sharing ko public view par set karo.",
            });
        }

        const rows = parseCsvText(csvText);

        let importedCount = 0;

        for (const row of rows) {
            const [title, description, dueDate] = row;

            if (!title || !title.trim()) continue;

            const exists = await Task.findOne({ title: title.trim() });
            if (exists) continue;

            const parsedDueDate = parseDueDateValue(dueDate);

            await Task.create({
                title: title.trim(),
                description: description?.trim() || "",
                dueDate: parsedDueDate,
                source: "google-sheet",
                sheetId: sheetDetails.sheetId,
            });

            importedCount++;
        }

        res.status(200).json({
            message: "Tasks imported successfully",
            importedCount,
            fetchedFrom: csvUrl,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
