/**
 * ─────────────────────────────────────────────────────────
 *  COLD MAILER  —  reads contacts.csv, sends in batches
 * ─────────────────────────────────────────────────────────
 */

require("dotenv").config();
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

// ─── CONFIG ──────────────────────────────────────────────
const CONFIG = {
  gmailUser:    process.env.GMAIL_USER,
  gmailPass:    process.env.GMAIL_APP_PASSWORD,
  senderName:   process.env.SENDER_NAME      || "Aditya Isadkar",
  position:     process.env.POSITION         || "Full Stack Developer",
  resumeFile:   process.env.RESUME_FILENAME  || "Aditya_Isadkar_Resume.pdf", // Your PDF filename
  startRow:     parseInt(process.env.START_ROW) || 1,
  endRow:       parseInt(process.env.END_ROW)   || 450,
  delayMs:      parseInt(process.env.DELAY_MS)  || 4000,   // 4s between emails
  batchSize:    parseInt(process.env.BATCH_SIZE)|| 50,      // pause every N emails
  batchPauseMs: parseInt(process.env.BATCH_PAUSE_MS) || 60000, // 60s pause
};

// ─── CSV PARSER ───────────────────────────────────────────
function parseCSV(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const lines = text.split("\n");
  const contacts = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || line.toLowerCase().startsWith("sno")) { i++; continue; }

    // Logic for broken rows (where email is split)
    if (line.startsWith(",,") && line.includes("@")) {
      const partialEmail = line.replace(/^,,/, "").replace(/,,.*$/, "").trim();
      i++;
      const nameLine = (lines[i] || "").trim();
      i++;
      const tldLine  = (lines[i] || "").trim();
      i++;

      const tld = tldLine.replace(/^,,/, "").replace(/,,.*$/, "").trim();
      const fullEmail = partialEmail + tld;
      const cols = splitCSVLine(nameLine);
      
      if (cols.length >= 4 && fullEmail.includes("@")) {
        contacts.push({
          sno:     cols[0].trim(),
          name:    cols[1].trim(),
          email:   fullEmail.toLowerCase().trim(),
          title:   (cols[3] || cols[2] || "").trim(),
          company: (cols[4] || cols[3] || "").trim().replace(/,$/, ""),
        });
      }
      continue;
    }

    // Normal Row
    if (/^\d+,/.test(line)) {
      const cols = splitCSVLine(line);
      const email = (cols[2] || "").trim();
      if (email.includes("@")) {
        contacts.push({
          sno:     cols[0].trim(),
          name:    cols[1].trim(),
          email:   email.toLowerCase(),
          title:   (cols[3] || "").trim(),
          company: (cols[4] || "").trim().replace(/,$/, ""),
        });
      }
    }
    i++;
  }
  return contacts;
}

function splitCSVLine(line) {
  const cols = [];
  let inQuote = false;
  let cur = "";
  for (const ch of line) {
    if (ch === '"') inQuote = !inQuote;
    else if (ch === "," && !inQuote) {
      cols.push(cur);
      cur = "";
    } else cur += ch;
  }
  cols.push(cur);
  return cols;
}

// ─── EMAIL TEMPLATE ───────────────────────────────────────
function buildEmailHTML(firstName, company, position, senderName, senderEmail) {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; font-size: 15px; color: #222; line-height: 1.6; }
    .wrap { max-width: 600px; margin: 0 auto; padding: 20px; }
    .highlight { color: #1a73e8; font-weight: bold; }
    .footer { margin-top: 30px; border-top: 1px solid #ddd; padding-top: 15px; font-size: 13px; }
  </style>
</head>
<body>
<div class="wrap">
  <p>Dear ${firstName},</p>
  <p>I hope you are doing well.</p>
  <p>I am ${senderName}, a <strong>${position}</strong> currently working at Webisdom. I have hands-on experience in developing and maintaining web applications using MERN Stack, WordPress, PHP, AWS, and modern web technologies.</p>
  <p>I am reaching out to express my interest in any <strong>Full Stack Developer, Software Developer, Web Developer</strong>, or related opportunities within <span class="highlight">${company}</span>. My experience includes frontend and backend development, API integrations, cloud deployments, responsive web applications, and collaborating with teams to deliver scalable solutions.</p>
  <p>I have attached my resume for your review. I would appreciate the opportunity to discuss how my skills and experience can contribute to your team at <span class="highlight">${company}</span>.</p>
  <p>Thank you for your time and consideration. I look forward to hearing from you.</p>
  <div class="footer">
    <strong>Best Regards,</strong><br/>
    ${senderName}<br/>
    Pune, Maharashtra | +91 9403412529<br/>
    Email: ${senderEmail}<br/>
    <a href="https://www.linkedin.com/in/aditya-isadkar-b73a02258/">LinkedIn</a> | <a href="http://github.com/adityaisadkar">GitHub</a> | <a href="https://aditya-isadkar-portfolio.vercel.app/">Portfolio</a>
  </div>
</div>
</body>
</html>`.trim();
}

function buildEmailText(firstName, company, position, senderName, senderEmail) {
  return `Dear ${firstName},\n\nI hope you are doing well. I am ${senderName}, a ${position} at Webisdom. I am interested in developer opportunities at ${company}.\n\n(See attached resume for details)\n\nBest Regards,\n${senderName}`.trim();
}

// ─── HELPERS ──────────────────────────────────────────────
function sleep(ms) { return new Promise((res) => setTimeout(res, ms)); }
function getFirstName(fullName) {
  const name = fullName.trim();
  return (!name || name.toLowerCase() === "friend") ? "HR Team" : name.split(/\s+/)[0];
}

// ─── MAIN ─────────────────────────────────────────────────
async function main() {
  const resumePath = path.join(__dirname, CONFIG.resumeFile);
  if (!fs.existsSync(resumePath)) {
    console.error(`❌  Resume not found at: ${resumePath}`);
    process.exit(1);
  }

  const allContacts = parseCSV(path.join(__dirname, "contacts.csv"));
  const start = Math.max(1, CONFIG.startRow) - 1;
  const end = Math.min(CONFIG.endRow, allContacts.length);
  const batch = allContacts.slice(start, end);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: CONFIG.gmailUser, pass: CONFIG.gmailPass },
  });

  for (let i = 0; i < batch.length; i++) {
    const contact = batch[i];
    if (i > 0 && i % CONFIG.batchSize === 0) {
      console.log(`\n⏸️  Batch pause (${CONFIG.batchPauseMs/1000}s)...`);
      await sleep(CONFIG.batchPauseMs);
    }

    const firstName = getFirstName(contact.name);
    const subject = `Application for ${CONFIG.position} — ${contact.company}`;

    const mailOpts = {
      from: `"${CONFIG.senderName}" <${CONFIG.gmailUser}>`,
      to: contact.email,
      subject,
      html: buildEmailHTML(firstName, contact.company, CONFIG.position, CONFIG.senderName, CONFIG.gmailUser),
      text: buildEmailText(firstName, contact.company, CONFIG.position, CONFIG.senderName, CONFIG.gmailUser),
      attachments: [{ filename: CONFIG.resumeFile, path: resumePath }]
    };

    try {
      await transporter.sendMail(mailOpts);
      console.log(`✅ [${start + i + 1}] Sent to: ${contact.email}`);
    } catch (err) {
      console.error(`❌ [${start + i + 1}] Failed: ${contact.email} - ${err.message}`);
    }
    if (i < batch.length - 1) await sleep(CONFIG.delayMs);
  }
}

main().catch(console.error);