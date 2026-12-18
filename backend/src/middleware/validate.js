const { validationResult } = require('express-validator');

const FIELD_LABELS = {
  title: 'Title', description: 'Description', price: 'Price', location: 'Location', brand: 'Brand',
  condition: 'Condition', listing_type: 'Listing type', toy_subtype: 'Category', parent_toy: 'Toy name',
  part_name: 'Part name', series: 'Series', offerAmount: 'Offer amount', counterAmount: 'Counter price',
  code: 'Voucher code', discount_value: 'Discount value', rating: 'Rating', comment: 'Comment',
  body: 'Message', reason: 'Reason', trackingNumber: 'Tracking number', courier: 'Courier',
  displayName: 'Display name', bio: 'Bio', items: 'Items', max_budget: 'Maximum budget',
};

/**
 * Returns 422 with a human-readable `error` (first problem) plus the full `errors` list,
 * so the frontend can always show `err.message`.
 */
function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map(e => ({ field: e.path, message: e.msg }));
  const first  = errors[0];
  const label  = FIELD_LABELS[first.field] || first.field;
  const error  = first.message && first.message !== 'Invalid value' ? first.message : `${label} is missing or invalid.`;
  return res.status(422).json({ error, errors });
}

module.exports = { handleValidation };
