const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  createJobApplication,
  listJobApplications,
  getJobApplication,
  updateJobApplication,
  deleteJobApplication
} = require("../controllers/jobController");

const router = express.Router();

router.use(authMiddleware);
router.route("/").post(createJobApplication).get(listJobApplications);
router
  .route("/:id")
  .get(getJobApplication)
  .put(updateJobApplication)
  .delete(deleteJobApplication);

module.exports = router;
