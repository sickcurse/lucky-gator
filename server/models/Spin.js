const mongoose = require('mongoose');

const spinSchema = new mongoose.Schema({
  userId:    { type: String, required: true },
  reels:     [String],
  bet:       Number,
  outcome:   Number,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Spin', spinSchema);