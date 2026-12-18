const router = require('express').Router();
const { body, param } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { messageRateLimiter } = require('../middleware/rateLimiter');
const ctrl = require('../controllers/conversationsController');

const text = body('body').isString().trim().isLength({ min: 1, max: 1000 }).withMessage('Messages must be 1 to 1000 characters.');
const validId = param('id').isString().trim().notEmpty().isLength({ max: 260 });

router.use(requireAuth);
router.get('/', ctrl.listMine);
router.post('/', messageRateLimiter, [body('listingId').isString().trim().notEmpty().isLength({ max: 128 }), text, handleValidation], ctrl.start);
router.get('/:id/messages', [validId, handleValidation], ctrl.getMessages);
router.post('/:id/messages', messageRateLimiter, [validId, text, handleValidation], ctrl.sendMessage);

module.exports = router;
