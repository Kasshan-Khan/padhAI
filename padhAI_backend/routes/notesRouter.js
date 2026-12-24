const express = require('express');
const router = express.Router();
const { generateNotes } = require('../controllers/notesController');

// verifyJWT and the larger body limit are applied where this router is mounted (app.js)
router.post('/generate', generateNotes);

module.exports = router;
