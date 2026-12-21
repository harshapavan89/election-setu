
const Inquiry = require("../models/Inquiry");

// POST: Create inquiry
const createInquiry = async (req, res) => {
  try {
    const {
      name,
      mobile,
      electionLevel,
      state,
      district,
      message
    } = req.body;

    // Validate required fields
    if (!name || !mobile || !state) {
      return res.status(400).json({
        success: false,
        message: "Name, mobile and state are required"
      });
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number"
      });
    }

    // Create MongoDB document
    const newInquiry = new Inquiry({
      name,
      mobile,
      electionLevel,
      state,
      district,
      message
    });

    // Save to database
    const savedInquiry = await newInquiry.save();

    return res.status(201).json({
      success: true,
      message: "Inquiry submitted successfully",
      data: savedInquiry
    });

  } catch (error) {
    console.error("MONGODB SAVE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to save inquiry"
    });
  }
};

// GET: Retrieve inquiries
const getInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: inquiries.length,
      data: inquiries
    });

  } catch (error) {
    console.error("GET INQUIRIES ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve inquiries"
    });
  }
};

module.exports = {
  createInquiry,
  getInquiries
};
