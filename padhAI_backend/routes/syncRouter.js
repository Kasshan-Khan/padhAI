const express = require("express");
const router = express.Router();
const { list, read, save, remove } = require("../controllers/syncController");

// verifyJWT and the larger body limit are applied where this router is mounted (app.js)
router.get("/", list);
router.get("/:name", read);
router.put("/:name", save);
router.delete("/", remove);

module.exports = router;
