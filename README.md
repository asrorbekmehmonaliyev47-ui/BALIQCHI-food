# Baliqchi Food

Orange/white food-delivery web app starter for the existing Supabase SQL schema.

## 1. Configure Supabase
1. Open Supabase Dashboard → Project Settings → API.
2. Copy the Project URL and the `anon` / publishable key.
3. Put them in `config.js`.
4. NEVER put the `service_role` / secret key in this project or GitHub.

## 2. Run locally or publish
This is a static HTML/CSS/JS app. Upload `index.html`, `styles.css`, `app.js`, and `config.js` to the root of your GitHub repository. Enable GitHub Pages in repository Settings → Pages → Deploy from branch → `main` → `/ (root)`.

## 3. Important setup before placing orders
- Your `service_area` table must contain the real service boundary polygon. Without it `place_order` intentionally rejects all addresses.
- Add restaurants and products in Supabase Table Editor.
- Add the restaurant owner's user ID to `restaurant_users`.
- Create courier rows in `couriers`; set `is_approved=true` only after admin review.
- Set a user's `profiles.role` to `restaurant_owner`, `courier`, or `admin` only through a trusted admin process.
- Supabase Auth email/password is used here. Phone OTP requires configuring Supabase Phone Auth and adapting the sign-in form.
- Click and Payme are currently recorded as test/pending payments only. Real payments require official merchant/API integration and server-side verification.
- Courier live GPS updates are not included in this first frontend build; do not claim live tracking until location permissions and `send_location` updates are implemented.

## 4. Current scope
Customer catalog/cart/order placement, customer order list, restaurant order status actions, courier delivery acceptance/progression, and a basic admin overview. This is a starter frontend and must be tested with Supabase RLS and test accounts before public launch.
