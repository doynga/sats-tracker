# ₿ satstracker

Every dollar is sats you didn't stack.

## Deploy in 5 minutes

### 1. Get the code on GitHub

```bash
# From wherever you downloaded this folder:
cd sats-tracker
git init
git add .
git commit -m "ship it"

# Create a repo on github.com (name it sats-tracker, keep it private)
# Then:
git remote add origin https://github.com/YOUR_USERNAME/sats-tracker.git
git branch -M main
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Sign in with GitHub
3. Click **Import** next to `sats-tracker`
4. Click **Deploy**
5. Wait ~60 seconds. Done. You get a URL like `sats-tracker-xyz.vercel.app`

### 3. Custom domain (optional)

**Buy a domain** at [namecheap.com](https://namecheap.com) or [Cloudflare](https://dash.cloudflare.com) — something like `satstracker.io` or `stackorspendsats.com`

**Connect it:**
1. Vercel dashboard → your project → Settings → Domains
2. Add your domain
3. Vercel tells you what DNS records to add
4. At your registrar, add:
   - `A` record: `@` → `76.76.21.21`  
   - `CNAME` record: `www` → `cname.vercel-dns.com`
5. SSL auto-provisions. Live in 5-30 minutes.

## Using it

### Upload your spending data

1. Click **⬆ Upload CSV** in the top right
2. Drag a `.csv` file or click to browse
3. Data persists in your browser between sessions

### CSV format

```csv
date,vendor,description,amount,category
2025-02-10,Whole Foods,Weekly groceries,127.43,Groceries
2025-02-10,Starbucks,Cold brew,6.50,Coffee
2025-02-11,Netflix,Monthly sub,15.99,Subscriptions
2025-02-12,Chipotle,Burrito bowl,14.85,Fast Food
2025-02-13,Shell Gas,Fill up,58.90,Transportation
```

**Rules:**
- `date` → `YYYY-MM-DD`
- `amount` → number, no dollar sign
- `category` → whatever you want, but these get flagged as **wasteful**: Fast Food, Entertainment, Impulse, Convenience, Snacks, Alcohol, Gambling

### Where does spending data come from?

Export from your bank or credit card:
- **Chase** → Activity → Download → CSV
- **Amex** → Statements & Activity → Download → CSV  
- **Apple Card** → Wallet → Card → ... → Export Transactions

Then clean it up in Excel/Sheets to match the 5 columns above. Takes 5 minutes per month.

## Updating

Push to `main` → Vercel auto-deploys in ~30 seconds.

```bash
git add .
git commit -m "update"
git push
```
