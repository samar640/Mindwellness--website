import mongoose from "mongoose";

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  id: String,
  email: String,
  passwordHash: String,
  createdAt: Number
});

const User = mongoose.model('User', userSchema);

module.exports = User;