# 📧 ColdMailer — Node.js Bulk Mailer

Send personalized cold emails to HR contacts using Gmail + Nodemailer.
Each email is customized with the **recipient's first name** and **company name**.

---

## ⚙️ Setup (5 minutes)

### 1. Install dependencies
```bash
npm install
```

### 2. Create your `.env` file
```bash
cp .env.example .env
```
Then edit `.env` with your details.

### 3. Get a Gmail App Password ⚠️ IMPORTANT
You **cannot** use your regular Gmail password. You need an **App Password**:

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. **Security** → **2-Step Verification** (must be ON)
3. Scroll down → **App Passwords**
4. Select app: **Mail** → Select device: **Other** → type "ColdMailer"
5. Copy the 16-character password → paste into `.env` as `GMAIL_APP_PASSWORD`

### 4. Prepare your contacts list
Save your contact data as `contacts.tsv` (tab-separated):
```
1	Akanksha Puri	akanksha.puri@sourcefuse.com	Associate Director HR	SourceFuse Technologies
2	Akanksha Sogani	akanksha.sogani@perennialsys.com	Head HR	Perennial Systems
```
Columns: `SNo  Name  Email  Title  Company`

### 5. Customize the email template
Open `mailer.js` and edit the `buildEmailHTML()` function to match your background.

### 6. Run it
```bash
node mailer.js
```

---

## 📁 Files
| File | Purpose |
|------|---------|
| `mailer.js` | Main script |
| `.env` | Your credentials & config |
| `.env.example` | Config template |
| `contacts.tsv` | Your contact list |
| `send_log.csv` | Auto-generated log of sent/failed emails |

---

## ⚠️ Will Google Block 1800 Emails?

**YES — if you send them all at once.** Here's the reality:

| Method | Daily Limit | Risk |
|--------|------------|------|
| Gmail (free) | ~500/day | Blocked/suspended if exceeded |
| Gmail Workspace (paid) | ~2000/day | Safer, still rate-limited |

### How this script protects you:
- **3-second delay** between every email (`DELAY_MS=3000`)
- **Batch pauses** — after every 50 emails, pauses 60 seconds (`BATCH_SIZE=50`)
- **Logs everything** to `send_log.csv` so you can resume with `START_FROM=`

### Recommended daily sending plan:
```
Day 1: rows 1–400    (START_FROM=1)
Day 2: rows 401–800  (START_FROM=401)
Day 3: rows 801–1200 (START_FROM=801)
Day 4: rows 1201–1600 (START_FROM=1201)
Day 5: rows 1601–1842 (START_FROM=1601)
```

### Risk factors that trigger Google spam filters:
- ❌ Sending 1800 emails in one session
- ❌ All recipients in same domain
- ❌ High bounce rate (invalid emails)
- ❌ Emails marked as spam by recipients
- ✅ Spacing out sends over multiple days
- ✅ Personalized subject lines (already done)
- ✅ Plain + HTML version (already done)
- ✅ Your real name as sender (set `SENDER_NAME`)

---

## 🔄 Resuming after a break
If you stopped at row 600, update `.env`:
```
START_FROM=601
```
Then run again.

---

## 📊 Check results
```bash
cat send_log.csv
```
Or open in Excel/Sheets.
