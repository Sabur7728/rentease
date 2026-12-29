# Technical notes
Stack: React (Vite), Node, Express, MongoDB (Mongoose).
Roles in code: user = Customer, vendor = User, admin.
Models: User, Product, Area, Rental, Ticket (server/models.js).
API (/api): register, login, products, inventory, checkout, rentals, tickets, business, users, areas, reports. Routes are in server/server.js.
Order flow: booked, confirmed, on the way, active (delivered), return requested, returned. Cancel before "on the way".
Demo only: payments record no money; device status is derived from open tickets; auto-renew runs when rentals are loaded.
## Deploy
Docker: set JWT_SECRET, then `docker compose up --build`, open port 5050. Seed: `docker compose exec app node seed.js` (creates demo accounts with password 123456; change or remove them before going public).
Without Docker: `npm run build` then `npm start`; set MONGO_URI and a strong JWT_SECRET.
The app is installable only over HTTPS or on localhost.
