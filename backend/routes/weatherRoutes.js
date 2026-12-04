const express = require('express');
const router = express.Router();
const { getCampusWeather } = require('../controllers/weatherController');

router.get('/', getCampusWeather);

module.exports = router;
