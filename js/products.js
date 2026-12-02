/**
 * FOODORA Kandy - Complete Products Database
 * Regular Menu
 */

const FOODORA_CATEGORIES = [
  "Breads & Roti",
  "Curries & Gravies",
  "Beverages & Drinks"
];

const FOODORA_PRODUCTS = [
  // ==========================================
  // NORMAL MENU ITEMS (7 Items requested by user)
  // ==========================================
  {
    id: "norm-faluda",
    name: "Faluda",
    category: "Beverages & Drinks",
    price: 350,
    rating: 4.9,
    reviewsCount: 380,
    isVeg: true,
    isPopular: true,
    isAvailable: true,
    calories: "320 kcal",
    prepTime: "5 min",
    image: "assets/images/faluda.jpg",
    description: "Authentic layered chilled faluda drink crafted with fragrant rose syrup, vermicelli noodles, sweet basil seeds (kas-kas), chilled creamy milk, and topped with rich vanilla ice cream.",
    ingredients: ["Rose Syrup", "Sweet Basil Seeds", "Vermicelli", "Full Cream Milk", "Vanilla Ice Cream", "Pistachio Bits"],
    customizations: {
      type: "beverage",
      sizes: [
        { id: "reg", name: "Regular Glass", priceDelta: 0 },
        { id: "large", name: "Jumbo Deluxe (Double Ice Cream)", priceDelta: 120 }
      ],
      options: [
        { id: "extra_ice_cream", name: "Extra Scoop Vanilla Ice Cream", price: 80 },
        { id: "extra_cashews", name: "Roasted Cashew & Almond Crunch", price: 70 }
      ],
      removals: [
        { id: "less_sweet", name: "Less Sweet / Low Sugar" }
      ]
    }
  },
  {
    id: "norm-naan",
    name: "Naan",
    category: "Breads & Roti",
    price: 200,
    rating: 4.8,
    reviewsCount: 295,
    isVeg: true,
    isPopular: true,
    isAvailable: true,
    calories: "260 kcal",
    prepTime: "8-10 min",
    image: "assets/images/naan.jpg",
    description: "Soft, pillowy oven-baked tandoori flatbread brushed with pure melted butter, nigella seeds, and fresh coriander herbs. Perfectly charred in a clay tandoor oven.",
    ingredients: ["Refined Wheat Flour", "Tandoori Yeast Dough", "Pure Butter", "Fresh Coriander", "Nigella Seeds"],
    customizations: {
      type: "bread",
      sizes: [
        { id: "single", name: "1 Piece", priceDelta: 0 },
        { id: "pair", name: "2 Pieces Combo", priceDelta: 180 }
      ],
      options: [
        { id: "garlic_butter", name: "Garlic Butter Glaze", price: 50 },
        { id: "cheese_stuffed", name: "Cheese Topping", price: 100 }
      ],
      removals: [
        { id: "no_butter", name: "Plain / No Butter" }
      ]
    }
  },
  {
    id: "norm-chicken-kurma",
    name: "Chicken Kuruma",
    category: "Curries & Gravies",
    price: 250,
    rating: 4.9,
    reviewsCount: 420,
    isVeg: false,
    isPopular: true,
    isAvailable: true,
    calories: "480 kcal",
    prepTime: "12-15 min",
    image: "assets/images/chicken-kurma.jpg",
    description: "Tender chicken morsels gently simmered in a luscious white-gravy kuruma infused with cashew paste, coconut cream, green cardamom, and fresh curry leaves.",
    ingredients: ["Fresh Chicken", "Cashew Cream", "Coconut Milk", "Cardamom & Cloves", "Ginger Garlic Paste", "Roasted Cashews"],
    customizations: {
      type: "curry",
      sizes: [
        { id: "reg", name: "Standard Portion", priceDelta: 0 },
        { id: "large", name: "Double Chicken Portion", priceDelta: 180 }
      ],
      options: [
        { id: "extra_gravy", name: "Extra Kuruma Gravy Cup", price: 80 }
      ],
      removals: [
        { id: "mild", name: "Mild / Non-Spicy" }
      ]
    }
  },
  {
    id: "norm-poori",
    name: "Poori",
    category: "Breads & Roti",
    price: 200,
    rating: 4.8,
    reviewsCount: 310,
    isVeg: true,
    isPopular: true,
    isAvailable: true,
    calories: "280 kcal",
    prepTime: "8-10 min",
    image: "",
    description: "Golden, crisp, and delightfully puffed deep-fried wheat pooris served piping hot. Fluffy on the inside with a delicate crispy outer layer.",
    ingredients: ["Whole Wheat Atta", "Fine Semolina", "Crisp Vegetable Oil", "Himalayan Pink Salt"],
    customizations: {
      type: "bread",
      sizes: [
        { id: "set2", name: "Set of 2 Pooris", priceDelta: 0 },
        { id: "set3", name: "Set of 3 Pooris", priceDelta: 90 }
      ],
      options: [
        { id: "potato_bhaji", name: "Add Spiced Potato Masala Cup", price: 80 }
      ],
      removals: []
    }
  },
  {
    id: "norm-channa-masala",
    name: "Channa Masala",
    category: "Curries & Gravies",
    price: 350,
    rating: 4.8,
    reviewsCount: 260,
    isVeg: true,
    isPopular: true,
    isAvailable: true,
    calories: "340 kcal",
    prepTime: "10-12 min",
    image: "assets/images/channa-masala.jpg",
    description: "Plump chickpeas simmered in a rich, tangy onion-tomato gravy with roasted cumin, amchur (dry mango), ginger juliennes, and fresh green coriander.",
    ingredients: ["Kabuli Channa Chickpeas", "Ripe Tomato Puree", "Onion Masala", "Garam Masala", "Ginger & Green Chili"],
    customizations: {
      type: "curry",
      sizes: [
        { id: "reg", name: "Standard Bowl", priceDelta: 0 },
        { id: "large", name: "Family Bowl", priceDelta: 200 }
      ],
      options: [
        { id: "bhatura_addon", name: "Add Hot Fried Bhatura", price: 90 },
        { id: "sliced_onions", name: "Extra Lemon & Onion Salad", price: 40 }
      ],
      removals: [
        { id: "less_spice", name: "Mild Spicy" }
      ]
    }
  },
  {
    id: "norm-chapathi",
    name: "Chapathi",
    category: "Breads & Roti",
    price: 200,
    rating: 4.7,
    reviewsCount: 215,
    isVeg: true,
    isPopular: false,
    isAvailable: true,
    calories: "180 kcal",
    prepTime: "6-8 min",
    image: "assets/images/chapathi.jpg",
    description: "Healthy, wholesome 100% whole wheat unleavened flatbread freshly toasted on a traditional tawa griddle until soft and tender. Zero trans-fats.",
    ingredients: ["100% Chakki Fresh Atta", "Pure Water", "A Pinch of Sea Salt"],
    customizations: {
      type: "bread",
      sizes: [
        { id: "pair", name: "Pair (2 Chapathis)", priceDelta: 0 },
        { id: "trio", name: "Trio (3 Chapathis)", priceDelta: 90 }
      ],
      options: [
        { id: "ghee_topping", name: "Brushed with Pure Cow Desi Ghee", price: 40 }
      ],
      removals: []
    }
  },
  {
    id: "norm-paratha",
    name: "Paratha",
    category: "Breads & Roti",
    price: 50,
    rating: 4.8,
    reviewsCount: 450,
    isVeg: true,
    isPopular: false,
    isAvailable: true,
    calories: "210 kcal",
    prepTime: "5-8 min",
    image: "assets/images/paratha.jpg",
    description: "Crispy, multi-layered spiral griddled paratha with flaky buttery concentric circles, toasted golden brown on a hot skillet.",
    ingredients: ["Layered Wheat Dough", "Vegetable Ghee", "Butter Glaze", "Pinch of Salt"],
    customizations: {
      type: "bread",
      sizes: [
        { id: "single", name: "1 Paratha", priceDelta: 0 },
        { id: "double", name: "2 Parathas", priceDelta: 50 },
        { id: "quad", name: "4 Parathas Value Pack", priceDelta: 140 }
      ],
      options: [
        { id: "extra_butter", name: "Extra Melting Butter Knob", price: 30 }
      ],
      removals: []
    }
  },
];

async function loadManagedProductImages() {
  let foods;

  try {
    const response = await fetch('/api/foods/public', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Menu API returned HTTP ${response.status}`);
    }

    const result = await response.json();
    if (!result.success || !Array.isArray(result.data)) {
      throw new Error('Menu API returned an invalid response.');
    }
    foods = result.data;
  } catch (error) {
    console.warn('Could not load menu images from the backend; using saved local menu data when available.', error);
    try {
      const savedFoods = JSON.parse(localStorage.getItem('foodora_admin_foods') || '[]');
      foods = Array.isArray(savedFoods) ? savedFoods : [];
    } catch (storageError) {
      console.warn('Could not read saved local menu data.', storageError);
      return;
    }
  }

  const productsByName = new Map(
    FOODORA_PRODUCTS.map(product => [product.name.trim().toLowerCase(), product])
  );

  foods.forEach(food => {
    if (!food || typeof food.name !== 'string' || typeof food.image_url !== 'string' || !food.image_url.trim()) {
      return;
    }

    const product = productsByName.get(food.name.trim().toLowerCase());
    if (product) product.image = food.image_url.trim();
  });
}

// Helper functions for food catalog
function getProductById(id) {
  return FOODORA_PRODUCTS.find(p => p.id === id) || null;
}

function getProductsByCategory(category) {
  if (!category || category === "All") return FOODORA_PRODUCTS;
  return FOODORA_PRODUCTS.filter(p => p.category.toLowerCase() === category.toLowerCase());
}

function getPopularProducts() {
  return FOODORA_PRODUCTS.filter(p => p.isPopular);
}

function getNormalMenuProducts() {
  return FOODORA_PRODUCTS;
}
