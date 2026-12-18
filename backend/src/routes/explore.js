const router = require('express').Router();
const { param, query } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const ctrl = require('../controllers/exploreController');

const BRANDS = ['Transformer', 'Gundam', 'LEGO', 'Hot Wheels', 'Beyblade', 'Tamagotchi', 'Digimon', 'Furby', 'Other'];

router.get('/', ctrl.getExplore);
router.get('/brands/:brand', [param('brand').isIn(BRANDS).withMessage('Unknown brand.'), handleValidation], ctrl.getBrand);
router.get('/toys', [
  query('brand').isIn(BRANDS).withMessage('Unknown brand.'),
  query('toy').isString().trim().isLength({ min: 2, max: 100 }),
  handleValidation,
], ctrl.getToy);
router.get('/sellers', [query('sort').optional().isIn(['rating', 'listings', 'sales']), handleValidation], ctrl.getSellers);

module.exports = router;
