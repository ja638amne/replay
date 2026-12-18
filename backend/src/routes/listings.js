const router = require('express').Router();
const { body, query, param } = require('express-validator');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { handleValidation }  = require('../middleware/validate');
const { uploadRateLimiter } = require('../middleware/rateLimiter');
const ctrl                  = require('../controllers/listingsController');

// NOTE: text is stored as typed (no .escape()). React escapes on render; emails escape via lib/util.escapeHtml.
const LISTING_TYPES = ['whole_toy', 'spare_part'];
const TOY_SUBTYPES  = ['limited_edition', 'discontinued', 'in_production'];
const CONDITIONS    = ['brand_new', 'like_new', 'good', 'fair', 'parts_only'];
const BRANDS        = ['Transformer', 'Gundam', 'LEGO', 'Hot Wheels', 'Beyblade', 'Tamagotchi', 'Digimon', 'Furby', 'Other'];

const validId = param('id').isString().trim().notEmpty().isLength({ max: 128 });
const { assertOwnImage } = require('./uploads'); // photos must be uploaded through Re:Play by the same user

router.get('/', optionalAuth, [
  query('type').optional({ values: 'falsy' }).isIn(LISTING_TYPES),
  query('subtype').optional({ values: 'falsy' }).isIn(TOY_SUBTYPES),
  query('brand').optional({ values: 'falsy' }).isIn(BRANDS),
  query('series').optional().isString().trim().isLength({ max: 80 }),
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc', 'relevance', 'popular']),
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0, max: 99999 }),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0, max: 99999 }),
  query('condition').optional({ values: 'falsy' }).custom(v => String(v).split(',').every(c => CONDITIONS.includes(c))),
  query('negotiable').optional({ values: 'falsy' }).isIn(['1']),
  query('seller').optional({ values: 'falsy' }).isString().isLength({ max: 128 }),
  handleValidation,
], ctrl.getListings);

// Must come before /:id to avoid conflict
router.get('/mine', requireAuth, ctrl.getMyListings);

router.get('/:id/insights', [validId, handleValidation], ctrl.getListingInsights);
router.get('/:id', optionalAuth, [validId, handleValidation], ctrl.getListingById);

router.post('/', requireAuth, uploadRateLimiter, [
  body('title').isString().trim().isLength({ min: 5, max: 150 }).withMessage('Title must be 5 to 150 characters.'),
  body('description').isString().trim().isLength({ min: 20, max: 2000 }).withMessage('Description must be 20 to 2000 characters.'),
  body('listing_type').isIn(LISTING_TYPES),
  body('toy_subtype').if(body('listing_type').equals('whole_toy')).isIn(TOY_SUBTYPES).withMessage('Please choose a category.'),
  body('brand').isString().trim().isIn(BRANDS),
  body('series').optional({ values: 'falsy' }).isString().trim().isLength({ max: 80 }),
  body('parent_toy').if(body('listing_type').equals('spare_part')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Please enter the toy this part belongs to.'),
  body('part_name').if(body('listing_type').equals('spare_part')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Please enter the part name.'),
  body('price').isFloat({ min: 0.01, max: 99999 }).withMessage('Price must be between RM 0.01 and RM 99,999.'),
  body('is_negotiable').isBoolean(),
  body('condition').isIn(CONDITIONS),
  body('location').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Please enter your location.'),
  body('image_urls').optional().isArray({ max: 3 }).withMessage('Up to 3 photos are allowed.'),
  body('image_urls.*').custom((u, { req }) => assertOwnImage(u, req)).withMessage('Photos must be uploaded through Re:Play.'),
  handleValidation,
], ctrl.createListing);

router.patch('/:id', requireAuth, [
  validId,
  body('title').optional().isString().trim().isLength({ min: 5, max: 150 }).withMessage('Title must be 5 to 150 characters.'),
  body('description').optional().isString().trim().isLength({ min: 20, max: 2000 }).withMessage('Description must be 20 to 2000 characters.'),
  body('price').optional().isFloat({ min: 0.01, max: 99999 }),
  body('is_negotiable').optional().isBoolean(),
  body('status').optional().isIn(['active', 'removed']),
  body('location').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('series').optional({ values: 'null' }).isString().trim().isLength({ max: 80 }),
  handleValidation,
], ctrl.updateListing);

router.delete('/:id', requireAuth, [validId, handleValidation], ctrl.deleteListing);

module.exports = router;
