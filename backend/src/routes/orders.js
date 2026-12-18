const router = require('express').Router();
const { body, param } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const ctrl = require('../controllers/ordersController');

const validId = param('id').isString().trim().notEmpty().isLength({ max: 260 });

router.get('/reviews/seller/:uid', [param('uid').isString().trim().notEmpty().isLength({ max: 128 }), handleValidation], ctrl.getSellerReviews);

router.patch('/:id/ship', requireAuth, [
  validId,
  body('courier').isString().trim().isLength({ min: 2, max: 40 }).withMessage('Please enter the courier name.'),
  body('trackingNumber').isString().trim().isLength({ min: 4, max: 60 }).withMessage('Please enter a valid tracking number.'),
  handleValidation,
], ctrl.markShipped);

router.patch('/:id/receive', requireAuth, [validId, handleValidation], ctrl.markReceived);

router.post('/:id/review', requireAuth, [
  validId,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Please choose a rating from 1 to 5 stars.'),
  body('comment').optional().isString().trim().isLength({ max: 500 }).withMessage('Comments can be up to 500 characters.'),
  handleValidation,
], ctrl.reviewOrder);

module.exports = router;
