const coupons = {
  SKETCH10: { discountPercent: 10, description: '10% off on all slow brews and artisanal food' },
  WELCOME10: { discountPercent: 10, description: 'Welcome offer - 10% off on your order' },
  STUDENT15: { discountPercent: 15, description: 'BMU Student Special - 15% discount' },
  APOLLO20: { discountPercent: 20, description: 'Apollo Sindoori Member Pass - 20% discount' },
};

/**
 * Validate and apply coupon code
 * POST /api/coupons/apply
 */
const applyCoupon = (req, res) => {
  const { code } = req.body;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid coupon or membership code.',
    });
  }

  const normalized = code.trim().toUpperCase();
  const coupon = coupons[normalized];

  if (!coupon) {
    return res.status(404).json({
      success: false,
      message: `Coupon code '${normalized}' is invalid or expired. Try SKETCH10, STUDENT15, or APOLLO20.`,
    });
  }

  return res.status(200).json({
    success: true,
    code: normalized,
    discountPercent: coupon.discountPercent,
    description: coupon.description,
    message: `Coupon '${normalized}' applied successfully! (${coupon.discountPercent}% OFF)`,
  });
};

module.exports = {
  applyCoupon,
};
