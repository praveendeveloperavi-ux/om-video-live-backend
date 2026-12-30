// Remembers which batch of starter data each collection has received, so a later update can add
// new starter items once without bringing back items the admin deleted.
const mongoose = require('mongoose');
const schema = new mongoose.Schema({ name: { type: String, required: true, unique: true }, batch: { type: Number, default: 0 }, slugs: { type: [String], default: undefined } }, { timestamps: true });
module.exports = mongoose.model('SeedState', schema);
