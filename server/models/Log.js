const mongoose = require("mongoose");

const logSchema = new mongoose.Schema({
  action: String,
  taskTitle: String,
  user: String,
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Log", logSchema);

