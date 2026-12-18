const router = require('express').Router();
const { body, param }      = require('express-validator');
const { requireAuth }      = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { wtbRateLimiter }   = require('../middleware/rateLimiter');
const ctrl                 = require('../controllers/wtbController');

const validId = param('id').isString().trim().notEmpty().isLength({ max: 128 });
const BRANDS  = ['Transformer', 'Gundam', 'LEGO', 'Hot Wheels', 'Beyblade', 'Tamagotchi', 'Digimon', 'Furby', 'Other'];

router.get('/',              requireAuth, ctrl.getMyAlerts);
router.post('/',             requireAuth, wtbRateLimiter, [
  body('listing_type').isIn(['whole_toy', 'spare_part']),
  body('brand').optional({ values: 'falsy' }).isIn(BRANDS),
  body('part_name').optional().isString().trim().isLength({ max: 100 }),
  body('parent_toy').optional().isString().trim().isLength({ max: 100 }),
  body('max_budget').optional().isFloat({ min: 0.01, max: 99999 }),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  handleValidation,
], ctrl.createAlert);
router.patch('/:id/read',    requireAuth, [validId, handleValidation], ctrl.markRead);
router.delete('/:id',        requireAuth, [validId, handleValidation], ctrl.deleteAlert);

module.exports = router;
