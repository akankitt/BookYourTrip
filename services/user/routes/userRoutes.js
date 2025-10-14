const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, changeEmail, changePassword } = require('../controllers/userController');
const { updateProfileValidator, changeEmailValidator, changePasswordValidator } = require('../validators/userValidator');
const validationMiddleware = require('../middlewares/validationMiddleware');

router.route('/profile')
    .get(getProfile)
    .put(updateProfileValidator, validationMiddleware, updateProfile);

router.put('/profile/change-email', changeEmailValidator, validationMiddleware, changeEmail);
router.put('/profile/change-password', changePasswordValidator, validationMiddleware, changePassword);

module.exports = router;