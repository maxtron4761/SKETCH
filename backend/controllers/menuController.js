const { MENU_ITEMS } = require('../config/menuCatalog');

/**
 * Get all verified menu items grouped by category
 * GET /api/menu
 */
const getMenu = async (req, res) => {
  try {
    const categories = [...new Set(MENU_ITEMS.map((item) => item.category))];
    const groupedMenu = categories.map((category) => ({
      category,
      items: MENU_ITEMS.filter((item) => item.category === category),
    }));

    return res.status(200).json({
      success: true,
      count: MENU_ITEMS.length,
      categories,
      menu: groupedMenu,
      items: MENU_ITEMS,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving menu',
      error: error.message,
    });
  }
};

/**
 * Get single menu item by ID
 * GET /api/menu/:id
 */
const getMenuItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = MENU_ITEMS.find((m) => String(m.id) === String(id));

    if (!item) {
      return res.status(404).json({
        success: false,
        message: `Menu item with ID '${id}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving menu item',
      error: error.message,
    });
  }
};

module.exports = {
  getMenu,
  getMenuItemById,
};
