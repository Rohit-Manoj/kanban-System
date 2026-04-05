const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");

const Task = require("./models/Task");
const Log = require("./models/Log"); // ✅ NEW

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = socketIo(server, {
  cors: { origin: "*" },
});

// ✅ CONNECT TO MONGODB
mongoose
  .connect("mongodb://127.0.0.1:27017/kanbanDB")
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// 🔌 SOCKET CONNECTION
io.on("connection", async (socket) => {
  console.log("User connected:", socket.id);

  try {
    const tasks = await Task.find();
    socket.emit("loadTasks", tasks);
  } catch (err) {
    console.log("Error loading tasks:", err);
  }

  // ➕ ADD TASK
  socket.on("addTask", async (task) => {
    try {
      const newTask = new Task(task);
      await newTask.save();

      // ✅ LOG
      await new Log({
        action: "Task Created",
        taskTitle: task.title,
        user: task.assignedTo,
      }).save();

      const updatedTasks = await Task.find();
      io.emit("updateTasks", updatedTasks);
    } catch (err) {
      console.log("Error adding task:", err);
    }
  });

  // 🔄 UPDATE TASK (DRAG)
  socket.on("updateTask", async (updatedTask) => {
    try {
      await Task.findByIdAndUpdate(updatedTask._id, updatedTask);

      // ✅ LOG
      await new Log({
        action: "Task Moved",
        taskTitle: updatedTask.title,
        user: updatedTask.assignedTo,
      }).save();

      const updatedTasks = await Task.find();
      io.emit("updateTasks", updatedTasks);
    } catch (err) {
      console.log("Error updating task:", err);
    }
  });

  // ✏️ EDIT TASK
  socket.on("editTask", async (task) => {
    try {
      await Task.findByIdAndUpdate(task._id, task);

      // ✅ LOG
      await new Log({
        action: "Task Edited",
        taskTitle: task.title,
        user: task.assignedTo,
      }).save();

      const updatedTasks = await Task.find();
      io.emit("updateTasks", updatedTasks);
    } catch (err) {
      console.log("Error editing task:", err);
    }
  });

  // 🗑 DELETE TASK
  socket.on("deleteTask", async (id) => {
    try {
      await Task.findByIdAndDelete(id);

      // ✅ LOG
      await new Log({
        action: "Task Deleted",
        taskTitle: "Deleted Task",
        user: "HR",
      }).save();

      const updatedTasks = await Task.find();
      io.emit("updateTasks", updatedTasks);
    } catch (err) {
      console.log("Error deleting task:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

// ✅ API TO GET LOGS
app.get("/logs", async (req, res) => {
  const logs = await Log.find().sort({ timestamp: -1 });
  res.json(logs);
});

// 🚀 START SERVER
server.listen(5000, () => {
  console.log("Server running on port 5000");
});