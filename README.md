# Flav’Ds Beauty World

## Run on your computer
```bash
npm install
npm run dev          # http://localhost:3000   (admin: /admin)
```
Edit `.env.local` first and set your own `ADMIN_PASSWORD` and `AUTH_SECRET`.
On your computer, products are saved in `data/products.json` and photos in `data/uploads/`.

## Put it online (Vercel)
1. Push this folder to a new GitHub repository.
2. On vercel.com: Add New > Project > choose the repository > Deploy.
3. Project > Settings > Environment Variables: add `ADMIN_PASSWORD` and `AUTH_SECRET`.
4. Project > Storage: create a **Blob** store (choose access: Public) and an **Upstash Redis** store and connect both
   to the project. Vercel adds their keys automatically.
5. Deployments > the latest one > Redeploy (so the new keys are used).
6. Open your-site.vercel.app/admin and sign in.

Online, products are stored in Redis (the 36 starter products load on first visit)
and photos in Vercel Blob. Changes in `data/products.json` after that do not affect the live site.
Shop name, WhatsApp number and address: `lib/shop.js`.
