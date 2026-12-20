# Inventory 360
## Run
1. Install Node.js 20+ and MongoDB.
2. In Google Cloud Console create an OAuth Client ID (Web) with origin http://localhost:3000.
3. `cp .env.example .env` and fill it in.
4. `npm install && npm run seed && npm start`
Without SMTP in development, the OTP prints in the terminal.

## Roles
superadmin: manages admins, supervisors and all data. admin: manages supervisors, products, locations, stock edits. supervisor: goods in, moves, goods out.

## API (all under /api, Bearer token)
- users: GET, POST {name,email,role}, PATCH /:id {name,active}
- products: GET, POST {code,name,category,minStock,parts:[{itemCode,description,qtyPerSet}]}, PATCH/DELETE /:id
- locations: GET, POST {code,section,almirah,shelf,zone,category,capacity}, PATCH/DELETE /:id
- POST /inbound, POST /status {serialNo,status,note}
- GET /units?itemCode=&orderNo=&category=&status=, PATCH/DELETE /units/:id
- GET /picklist/:code?sets=2, GET /dashboard
# Inventory360-server
