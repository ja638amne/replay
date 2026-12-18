const router = require('express').Router();
const { body, param }      = require('express-validator');
const { requireAuth }      = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { offerRateLimiter } = require('../middleware/rateLimiter');
const ctrl                 = require('../controllers/offersController');

const validId = param('id').isString().trim().notEmpty().isLength({ max: 128 });

router.post('/', requireAuth, offerRateLimiter, [
  body('listingId').isString().trim().notEmpty(),
  body('offerAmount').isFloat({ min: 0.01, max: 99999 }),
  body('message').optional().isString().trim().isLength({ max: 500 }),
  handleValidation,
], ctrl.createOffer);

router.get('/mine', requireAuth, ctrl.getMyOffers);

router.get('/listing/:id', requireAuth, [validId, handleValidation], ctrl.getOffersForListing);

// Seller responds: accept / reject / counter
router.patch('/:id', requireAuth, [
  validId,
  body('status').isIn(['accepted', 'rejected', 'countered']),
  body('counterAmount').if(body('status').equals('countered')).isFloat({ min: 0.01, max: 99999 }),
  handleValidation,
], ctrl.respondToOffer);

// Buyer responds to a seller counter: accept it or send a new price back
router.patch('/:id/buyer', requireAuth, [
  validId,
  body('action').isIn(['accept', 'counter']),
  body('offerAmount').if(body('action').equals('counter')).isFloat({ min: 0.01, max: 99999 }),
  handleValidation,
], ctrl.buyerRespondToOffer);

module.exports = router;
