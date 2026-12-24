const express = require('express');
const router = express.Router();
const { generateFlashcards } = require('../controllers/flashcardsController');
const { verifyJWT } = require('../middleware/authMiddleware');

router.post('/generate', verifyJWT, generateFlashcards);

module.exports = router;
