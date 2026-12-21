import { listCustomers, getCustomerById } from '../services/dataStore.js';

export async function getCustomers(_req, res) {
  const customers = await listCustomers();
  res.json({ success: true, data: customers });
}

export async function getCustomer(req, res) {
  const customer = await getCustomerById(req.params.id);
  if (!customer) {
    return res.status(404).json({ success: false, error: 'Customer not found' });
  }
  res.json({ success: true, data: customer });
}
