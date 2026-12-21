
const mongoose = require("mongoose");

const inquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    mobile: {
      type: String,
      required: true,
      match: /^[6-9]\d{9}$/
    },

    electionLevel: {
      type: String,
      required: true
    },

    state: {
      type: String,
      required: true
    },

    district: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },

    message: {
      type: String,
      maxlength: 1000,
      default: ""
    },

    status: {
      type: String,
      enum: ["Pending", "Contacted", "Completed"],
      default: "Pending"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "Inquiry",
  inquirySchema
);
