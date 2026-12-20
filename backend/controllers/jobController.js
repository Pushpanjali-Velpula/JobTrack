const mongoose = require("mongoose");
const JobApplication = require("../models/JobApplication");

const editableFields = [
  "company",
  "role",
  "location",
  "applicationDate",
  "status",
  "interviewDate",
  "notes"
];
const allowedStatuses = JobApplication.schema.path("status").enumValues;
const MAX_SEARCH_LENGTH = 100;

const getEditableFields = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }

  return editableFields.reduce((fields, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      fields[field] = body[field];
    }

    return fields;
  }, {});
};

const isValidApplicationId = (id) => mongoose.isObjectIdOrHexString(id);

const sendInvalidId = (res) =>
  res.status(400).json({
    success: false,
    message: "Invalid job application ID"
  });

const handleJobError = (res, error) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  console.error("Job application request failed:", error.name || "UnknownError");
  return res.status(500).json({
    success: false,
    message: "An internal server error occurred"
  });
};

const createJobApplication = async (req, res) => {
  const fields = getEditableFields(req.body);

  if (
    !fields ||
    typeof fields.company !== "string" ||
    !fields.company.trim() ||
    typeof fields.role !== "string" ||
    !fields.role.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Company and role are required"
    });
  }

  try {
    const application = new JobApplication({
      ...fields,
      user: req.user.id
    });
    await application.save();

    return res.status(201).json({
      success: true,
      message: "Job application created",
      data: application
    });
  } catch (error) {
    return handleJobError(res, error);
  }
};

const listJobApplications = async (req, res) => {
  const { search, status } = req.query;

  if (
    (search !== undefined && typeof search !== "string") ||
    (status !== undefined && typeof status !== "string")
  ) {
    return res.status(400).json({
      success: false,
      message: "Search and status filters must be single values"
    });
  }

  const filters = { user: req.user.id };

  if (status) {
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${allowedStatuses.join(", ")}`
      });
    }

    filters.status = status;
  }

  const normalizedSearch = search ? search.trim() : "";

  if (normalizedSearch.length > MAX_SEARCH_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Search cannot exceed ${MAX_SEARCH_LENGTH} characters`
    });
  }

  if (normalizedSearch) {
    const escapedSearch = normalizedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = new RegExp(escapedSearch, "i");
    filters.$or = [{ company: searchRegex }, { role: searchRegex }];
  }

  try {
    const applications = await JobApplication.find(filters).sort({
      applicationDate: -1
    });

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: applications
    });
  } catch (error) {
    return handleJobError(res, error);
  }
};

const getJobApplication = async (req, res) => {
  if (!isValidApplicationId(req.params.id)) {
    return sendInvalidId(res);
  }

  try {
    const application = await JobApplication.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Job application not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: application
    });
  } catch (error) {
    return handleJobError(res, error);
  }
};

const updateJobApplication = async (req, res) => {
  if (!isValidApplicationId(req.params.id)) {
    return sendInvalidId(res);
  }

  const fields = getEditableFields(req.body);

  if (!fields || Object.keys(fields).length === 0) {
    return res.status(400).json({
      success: false,
      message: "At least one editable field is required"
    });
  }

  try {
    const application = await JobApplication.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Job application not found"
      });
    }

    Object.assign(application, fields);
    await application.save();

    return res.status(200).json({
      success: true,
      message: "Job application updated",
      data: application
    });
  } catch (error) {
    return handleJobError(res, error);
  }
};

const deleteJobApplication = async (req, res) => {
  if (!isValidApplicationId(req.params.id)) {
    return sendInvalidId(res);
  }

  try {
    const application = await JobApplication.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Job application not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job application deleted"
    });
  } catch (error) {
    return handleJobError(res, error);
  }
};

module.exports = {
  createJobApplication,
  listJobApplications,
  getJobApplication,
  updateJobApplication,
  deleteJobApplication
};
