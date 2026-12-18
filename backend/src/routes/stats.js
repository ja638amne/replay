const router = require('express').Router();
const { body } = require('express-validator');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { reportRateLimiter } = require('../middleware/rateLimiter');
const ctrl = require('../controllers/statsController');

const REPORT_REASONS = ['Counterfeit or fake item', 'Misleading description or photos', 'Prohibited or unsafe item', 'Suspected scam', 'Duplicate listing', 'Other'];

router.get('/impact', optionalAuth, ctrl.getImpact);
router.get('/wanted', ctrl.getWantedBoard);
router.post('/search-click', [
  body('searchLogId').isString().trim().notEmpty().isLength({ max: 128 }),
  body('listingId').isString().trim().notEmpty().isLength({ max: 128 }),
  body('position').optional().isInt({ min: 0, max: 1000 }),
  handleValidation,
], ctrl.logSearchClick);

router.post('/reports', requireAuth, reportRateLimiter, [
  body('listingId').isString().trim().notEmpty().isLength({ max: 128 }),
  body('reason').isIn(REPORT_REASONS).withMessage('Please choose a reason.'),
  body('details').optional().isString().trim().isLength({ max: 1000 }),
  handleValidation,
], ctrl.reportListing);

module.exports = router;
module.exports.REPORT_REASONS = REPORT_REASONS;
