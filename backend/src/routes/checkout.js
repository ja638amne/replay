const router = require('express').Router();
const { body, param } = require('express-validator');
const { requireAuth }         = require('../middleware/auth');
const { handleValidation }    = require('../middleware/validate');
const { checkoutRateLimiter } = require('../middleware/rateLimiter');
const ctrl                    = require('../controllers/checkoutController');

const listingIds = body('listingIds').isArray({ min: 1, max: 10 }).withMessage('Select between 1 and 10 items.');
const listingIdItems = body('listingIds.*').isString().trim().notEmpty().isLength({ max: 128 });
const voucher = body('voucherCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 50 });

router.post('/quote', requireAuth, [listingIds, listingIdItems, voucher, handleValidation], ctrl.getQuote);
router.post('/session', requireAuth, checkoutRateLimiter, [listingIds, listingIdItems, voucher, handleValidation], ctrl.createSession);

router.get('/validate-voucher/:code', requireAuth, [
  param('code').isString().trim().isLength({ min: 1, max: 50 }),
  handleValidation,
], ctrl.validateVoucher);

router.get('/orders', requireAuth, ctrl.getMyOrders);
router.get('/sales',  requireAuth, ctrl.getMySales);
// keep last: matches any id, so the fixed paths above must be registered first
router.get('/:id', requireAuth, [param('id').isString().trim().notEmpty().isLength({ max: 128 }), handleValidation], ctrl.getSummary);

module.exports = router;
