const mongoose = require("mongoose");

// One document for each kind of study data a student chose to keep in their account.
// The id is "<user id>:<name>", so no extra index is needed. `json` is kept as text
// because chapter names can contain characters MongoDB does not allow in field names.
const studyDataSchema = new mongoose.Schema(
  {
    _id: String,
    json: { type: String, required: true },
    version: { type: Number, required: true },
  },
  { timestamps: true, autoCreate: false, autoIndex: false }
);

module.exports = mongoose.model("StudyData", studyDataSchema);
