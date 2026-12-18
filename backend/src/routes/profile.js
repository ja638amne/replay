const router = require('express').Router();
const { body }             = require('express-validator');
const { requireAuth }      = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const ctrl                 = require('../controllers/profileController');
const { assertOwnImage }   = require('./uploads');

router.get('/me',    requireAuth, ctrl.getMyProfile);
// Creates the signed-in user's profile once, right after Firebase Auth registration.
router.post('/me', requireAuth, [
  body('username').isString().trim().matches(/^[a-zA-Z0-9_]{3,30}$/)
    .withMessage('Username must be 3 to 30 characters using letters, numbers or underscores.'),
  body('displayName').isString().trim().isLength({ min: 1, max: 60 }).withMessage('Please enter your full name (up to 60 characters).'),
  body('role').isIn(['buyer', 'seller']).withMessage('Please choose Buyer or Seller.'),
  handleValidation,
], ctrl.createMyProfile);
router.patch('/me',  requireAuth, [
  body('displayName').optional().isString().trim().isLength({ min: 1, max: 60 }),
  body('bio').optional().isString().trim().isLength({ max: 300 }),
  body('location').optional().isString().trim().isLength({ max: 100 }),
  body('avatarUrl').optional().isString().isLength({ max: 300 })
    .custom((u, { req }) => assertOwnImage(u, req)).withMessage('Profile photos must be uploaded through Re:Play.'),
  handleValidation,
], ctrl.updateMyProfile);

router.get('/:username', ctrl.getPublicProfile);

module.exports = router;
