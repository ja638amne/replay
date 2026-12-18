const router = require('express').Router();
const { body, param } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const ctrl = require('../controllers/meController');

const listingId = [param('listingId').isString().trim().notEmpty().isLength({ max: 128 }), handleValidation];

router.use(requireAuth);

router.get('/summary', ctrl.getSummary);

router.get('/cart', ctrl.getCart);
router.post('/cart/:listingId', listingId, ctrl.addToCart);
router.delete('/cart/:listingId', listingId, ctrl.removeFromCart);

router.get('/wishlist', ctrl.getWishlist);
router.post('/wishlist/:listingId', listingId, ctrl.addToWishlist);
router.delete('/wishlist/:listingId', listingId, ctrl.removeFromWishlist);

router.get('/notifications', ctrl.getNotifications);
router.post('/notifications/read', [body('id').optional().isString().isLength({ max: 128 }), handleValidation], ctrl.markNotificationsRead);

module.exports = router;
