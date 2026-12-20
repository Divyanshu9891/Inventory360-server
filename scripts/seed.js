require('dotenv').config();
const mongoose = require('mongoose');
const { User, Product, Location } = require('../models');
const add = (M, key, doc) => M.updateOne({ [key]: doc[key] }, { $setOnInsert: doc }, { upsert: true });
require('../config/db')().then(async () => {
  await add(User, 'email', { name: 'Super Admin', email: process.env.SUPERADMIN_EMAIL.toLowerCase(), role: 'superadmin' });
  await add(Product, 'code', { code: 'BED-KING', name: 'King size bed', category: 'furniture', minStock: 2,
    parts: [['KB-HW','Head wall'],['KB-FW','Footer wall'],['KB-LW','Left wall'],['KB-RW','Right wall']]
      .map(([itemCode, description]) => ({ itemCode, description, qtyPerSet: 1 })) });
  for (const zone of ['storage','pdi','replacement','scrap'])
    for (let s = 1; s <= 4; s++)
      await add(Location, 'code', { code: `${zone.toUpperCase()}-A1-S${s}`, section: zone, almirah: 'A1', shelf: `S${s}`, zone, capacity: 20 });
  console.log('Seeded');
  await mongoose.disconnect();
});
