import { CATEGORIES } from '../config/constants.js';
import { listProducts, getProductById } from '../services/dataStore.js';

export async function getProducts(req, res) {
  const { search = '', category = '', sort = 'featured' } = req.query;
  const products = await listProducts({ search, category, sort });
  res.json({ success: true, count: products.length, data: products });
}

export async function getCategories(_req, res) {
  const products = await listProducts({});
  const counts = {};
  for (const cat of CATEGORIES) counts[cat] = 0;
  for (const p of products) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  res.json({
    success: true,
    data: CATEGORIES.map((name) => ({ name, count: counts[name] || 0 })),
  });
}

export async function getProduct(req, res) {
  const product = await getProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, error: 'Product not found' });
  }
  res.json({ success: true, data: product });
}
