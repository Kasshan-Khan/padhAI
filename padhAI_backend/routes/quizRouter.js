const express = require('express');
const router = express.Router();
const { generateQuiz } = require('../controllers/quizController');
const { verifyJWT } = require('../middleware/authMiddleware');

router.post('/generate', verifyJWT, generateQuiz);

module.exports = router;
