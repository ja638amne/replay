const router = require('express').Router();
const { body, param, query } = require('express-validator');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { handleValidation }          = require('../middleware/validate');
const ctrl                          = require('../controllers/adminController');

// All admin routes require auth + admin claim
router.use(requireAuth, requireAdmin);

const uidParam = param('uid').isString().trim().notEmpty().isLength({ max: 128 });
const idParam  = param('id').isString().trim().notEmpty().isLength({ max: 260 });
const reason   = (required) => (required ? body('reason').isString() : body('reason').optional({ values: 'falsy' }).isString())
  .trim().isLength({ min: required ? 3 : 0, max: 300 }).withMessage('Reason must be 3 to 300 characters.');

router.get('/analytics',          ctrl.getAnalytics);
router.get('/audit',              [query('limit').optional().isInt({ min: 1, max: 500 }), handleValidation], ctrl.getAudit);

router.get('/users',              ctrl.getUsers);
router.get('/users/:uid',         [uidParam, handleValidation], ctrl.getUserDetail);
router.patch('/users/:uid/verify', [uidParam, handleValidation], ctrl.toggleVerify);
router.patch('/users/:uid/ban',    [uidParam, reason(false), handleValidation], ctrl.toggleBan); // required when banning (checked in controller)
router.patch('/users/:uid/role',   [uidParam, body('role').isIn(['buyer', 'seller']), handleValidation], ctrl.setRole);

router.get('/listings',               [query('status').optional().isIn(['active', 'sold', 'removed']), handleValidation], ctrl.getAllListings);
router.patch('/listings/:id/remove',  [idParam, reason(true), handleValidation], ctrl.removeListing);
router.patch('/listings/:id/restore', [idParam, handleValidation], ctrl.restoreListing);

router.get('/orders',             ctrl.getAllOrders);
router.get('/search-analytics',   ctrl.getSearchAnalytics);
router.get('/reports',            ctrl.getReports);
router.patch('/reports/:id', [
  idParam,
  body('action').isIn(['dismiss', 'remove_listing']),
  body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  handleValidation,
], ctrl.resolveReport);

router.get('/vouchers',           ctrl.getVouchers);
router.post('/vouchers', [
  body('code').isString().trim().toUpperCase().isLength({ min: 4, max: 20 }),
  body('discount_type').isIn(['percent', 'fixed']),
  body('discount_value').isFloat({ min: 0.01 }),
  body('min_purchase').optional().isFloat({ min: 0 }),
  body('max_uses').optional().isInt({ min: 1 }),
  body('expires_at').optional().isISO8601(),
  handleValidation,
], ctrl.createVoucher);
router.patch('/vouchers/:id/toggle', [param('id').isString().notEmpty(), handleValidation], ctrl.toggleVoucher);
router.delete('/vouchers/:id',       [param('id').isString().notEmpty(), handleValidation], ctrl.deleteVoucher);

// Admin accounts are created with `node src/scripts/seedTestAccounts.js` (sets the admin custom claim);
// there is deliberately no HTTP route that can grant admin rights.

module.exports = router;
