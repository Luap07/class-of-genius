
import express from "express";
import nodemailer from "nodemailer";
import crypto from "node:crypto";
import pool from "../lib/db.js";
import { requireAdmin } from "./adminRoutes.js";

const router = express.Router();

// ============================================================
// HELPERS
// ============================================================

const hashAccessCode = (code) =>
  crypto.createHash("sha256").update(code).digest("hex");

const createAccessCode = () =>
  `SQA-CONTACT-${crypto.randomBytes(10).toString("hex").toUpperCase()}`;

const isValidId = (id) => /^\d+$/.test(String(id || ""));

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const createMailTransporter = () => {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_APP_PASSWORD,
  } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_APP_PASSWORD) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE).toLowerCase() === "true",
    auth: {
      user: SMTP_USER,
      pass: SMTP_APP_PASSWORD.replace(/\s+/g, ""),
    },
  });
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const sendContactReplyEmail = async ({ name, email, reply }) => {
  const transporter = createMailTransporter();

  if (!transporter) {
    return { sent: false, reason: "SMTP settings are incomplete." };
  }

  const from =
    process.env.MAIL_FROM ||
    `Scholiqen Support <${process.env.SMTP_USER}>`;

  try {
    await transporter.sendMail({
      from,
      to: email,
      replyTo: process.env.SMTP_USER,
      subject: "Response to your message - Scholiqen Academy",
      text: `Hello ${name},

Thank you for contacting Scholiqen Academy.

Our support team has replied:

${reply}

You can return to the Contact page on our website and use your conversation access code to continue the conversation.

Best regards,
Scholiqen Support
Scholiqen Academy`,
      html: `
        <!DOCTYPE html>
        <html>
          <body style="margin:0;padding:30px;background:#edf3f9;font-family:Arial,sans-serif;color:#172b4d;">
            <div style="max-width:600px;margin:auto;background:#fff;border-radius:18px;overflow:hidden;">
              <div style="padding:28px;background:#102b50;text-align:center;">
                <h1 style="margin:0;color:#fff;font-size:24px;">Scholiqen Academy</h1>
                <p style="margin:8px 0 0;color:#c7ddf5;">Support Team</p>
              </div>
              <div style="padding:32px;">
                <h2 style="font-size:20px;color:#102b50;">Hello ${escapeHtml(name)},</h2>
                <p style="font-size:15px;line-height:1.8;color:#52647d;">
                  Thank you for contacting Scholiqen Academy. Our support team has responded to your message.
                </p>
                <div style="margin:24px 0;padding:22px;background:#f0f6ff;border-left:4px solid #2684ff;border-radius:8px;">
                  <p style="margin:0 0 12px;font-weight:bold;color:#102b50;">Our Reply</p>
                  <p style="margin:0;font-size:15px;line-height:1.8;color:#334b68;white-space:pre-wrap;">${escapeHtml(reply)}</p>
                </div>
                <p style="font-size:14px;line-height:1.8;color:#52647d;">
                  To continue the conversation, return to the Contact page on our website and enter your private conversation access code.
                </p>
                <p style="margin-top:28px;color:#102b50;font-weight:bold;">
                  Best regards,<br />Scholiqen Support
                </p>
              </div>
              <div style="padding:18px;text-align:center;background:#f7f9fc;color:#8493a8;font-size:12px;">
                © ${new Date().getFullYear()} Scholiqen Academy. All rights reserved.
              </div>
            </div>
          </body>
        </html>
      `,
    });

    return { sent: true };
  } catch (error) {
    console.error("CONTACT REPLY EMAIL ERROR:", {
      message: error.message,
      code: error.code,
      responseCode: error.responseCode,
    });

    return { sent: false, reason: "Email delivery failed." };
  }
};

const validateAccessCredentials = (email, token) => {
  const normalizedEmail = normalizeEmail(email);
  const accessCode = String(token || "").trim().toUpperCase();

  if (!normalizedEmail || !accessCode) {
    return null;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return null;
  }

  if (!/^SQA-CONTACT-[A-F0-9]{20}$/.test(accessCode)) {
    return null;
  }

  return {
    email: normalizedEmail,
    accessCode,
    accessCodeHash: hashAccessCode(accessCode),
  };
};

// ============================================================
// PUBLIC: SUBMIT CONTACT MESSAGE
// POST /api/admin/contact-messages/submit
// ============================================================

router.post("/submit", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = normalizeEmail(req.body?.email);
    const message = String(req.body?.message || "").trim();

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Name, email and message are required.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (name.length > 150 || email.length > 255) {
      return res.status(400).json({
        success: false,
        message: "Your name or email address is too long.",
      });
    }

    if (message.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Your message is too long.",
      });
    }

    const accessCode = createAccessCode();
    const accessCodeHash = hashAccessCode(accessCode);

    const result = await pool.query(
      `
        INSERT INTO contact_messages
          (name, email, message, is_read, access_code_hash, created_at)
        VALUES ($1, $2, $3, FALSE, $4, NOW())
        RETURNING id, name, email, message, is_read, created_at
      `,
      [name, email, message, accessCodeHash]
    );

    return res.status(201).json({
      success: true,
      message: "Your message has been sent successfully.",
      conversationToken: accessCode,
      data: {
        ...result.rows[0],
        conversationToken: accessCode,
      },
    });
  } catch (error) {
    console.error("CONTACT SUBMISSION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send your message right now.",
    });
  }
});

// ============================================================
// PUBLIC: LOOK UP A VISITOR CONVERSATION
// POST /api/admin/contact-messages/thread/lookup
// ============================================================

router.post("/thread/lookup", async (req, res) => {
  try {
    const credentials = validateAccessCredentials(
      req.body?.email,
      req.body?.token
    );

    if (!credentials) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address and conversation access code.",
      });
    }

    const messageResult = await pool.query(
      `
        SELECT
          id,
          name,
          email,
          message,
          is_read,
          created_at
        FROM contact_messages
        WHERE email = $1
          AND access_code_hash = $2
        LIMIT 1
      `,
      [credentials.email, credentials.accessCodeHash]
    );

    if (!messageResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "No conversation was found. Check your email and access code.",
      });
    }

    const contactMessage = messageResult.rows[0];

    const repliesResult = await pool.query(
      `
        SELECT
          id,
          contact_message_id,
          reply,
          COALESCE(sender_type, 'admin') AS sender_type,
          created_at
        FROM contact_message_replies
        WHERE contact_message_id = $1
        ORDER BY created_at ASC, id ASC
      `,
      [contactMessage.id]
    );

    return res.json({
      success: true,
      conversation: {
        id: contactMessage.id,
        name: contactMessage.name,
        email: contactMessage.email,
        message: {
          message: contactMessage.message,
          created_at: contactMessage.created_at,
        },
        original_message: contactMessage.message,
        created_at: contactMessage.created_at,
        replies: repliesResult.rows,
      },
    });
  } catch (error) {
    console.error("PUBLIC CONTACT LOOKUP ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your conversation right now.",
    });
  }
});

// ============================================================
// PUBLIC: VISITOR REPLIES TO THEIR CONVERSATION
// POST /api/admin/contact-messages/thread/reply
// ============================================================

router.post("/thread/reply", async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const credentials = validateAccessCredentials(
      req.body?.email,
      req.body?.token
    );

    const reply = String(req.body?.reply || "").trim();

    if (!credentials) {
      return res.status(400).json({
        success: false,
        message: "Your email address or conversation access code is invalid.",
      });
    }

    if (!reply) {
      return res.status(400).json({
        success: false,
        message: "Please enter your reply.",
      });
    }

    if (reply.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Your reply is too long.",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const messageResult = await client.query(
      `
        SELECT id
        FROM contact_messages
        WHERE email = $1
          AND access_code_hash = $2
        FOR UPDATE
      `,
      [credentials.email, credentials.accessCodeHash]
    );

    if (!messageResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Conversation not found. Check your access details.",
      });
    }

    const messageId = messageResult.rows[0].id;

    const replyResult = await client.query(
      `
        INSERT INTO contact_message_replies
          (contact_message_id, reply, sender_type, created_at)
        VALUES ($1, $2, 'visitor', NOW())
        RETURNING id, contact_message_id, reply, sender_type, created_at
      `,
      [messageId, reply]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Your reply has been sent successfully.",
      data: replyResult.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("VISITOR CONTACT REPLY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send your reply right now.",
    });
  } finally {
    client?.release();
  }
});

// ============================================================
// ADMIN: GET ALL CONTACT MESSAGES
// GET /api/admin/contact-messages
// ============================================================

router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        cm.id,
        cm.name,
        cm.email,
        cm.message,
        cm.is_read,
        cm.created_at,
        (
          SELECT COUNT(*)::INT
          FROM contact_message_replies r
          WHERE r.contact_message_id = cm.id
        ) AS reply_count,
        (
          SELECT MAX(r.created_at)
          FROM contact_message_replies r
          WHERE r.contact_message_id = cm.id
        ) AS last_reply_at
      FROM contact_messages cm
      ORDER BY cm.created_at DESC
    `);

    return res.json({
      success: true,
      messages: result.rows,
    });
  } catch (error) {
    console.error("FETCH CONTACT MESSAGES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch contact messages.",
    });
  }
});

// ============================================================
// ADMIN: GET ONE CONTACT MESSAGE
// GET /api/admin/contact-messages/:id
// ============================================================

router.get("/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const result = await pool.query(
      `
        SELECT id, name, email, message, is_read, created_at
        FROM contact_messages
        WHERE id = $1
        LIMIT 1
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    return res.json({
      success: true,
      message: result.rows[0],
    });
  } catch (error) {
    console.error("FETCH CONTACT MESSAGE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch this contact message.",
    });
  }
});

// ============================================================
// ADMIN: MARK MESSAGE AS READ
// PATCH /api/admin/contact-messages/:id/read
// ============================================================

router.patch("/:id/read", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const result = await pool.query(
      `
        UPDATE contact_messages
        SET is_read = TRUE
        WHERE id = $1
        RETURNING id, is_read
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    return res.json({
      success: true,
      message: "Message marked as read.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("MARK CONTACT MESSAGE READ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update message status.",
    });
  }
});

// ============================================================
// ADMIN: GET REPLY HISTORY
// GET /api/admin/contact-messages/:id/replies
// ============================================================

router.get("/:id/replies", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const messageExists = await pool.query(
      "SELECT id FROM contact_messages WHERE id = $1",
      [id]
    );

    if (!messageExists.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    const result = await pool.query(
      `
        SELECT
          id,
          contact_message_id,
          reply,
          COALESCE(sender_type, 'admin') AS sender_type,
          created_at
        FROM contact_message_replies
        WHERE contact_message_id = $1
        ORDER BY created_at ASC, id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      replies: result.rows,
    });
  } catch (error) {
    console.error("FETCH CONTACT REPLIES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch reply history.",
    });
  }
});

// ============================================================
// ADMIN: SAVE REPLY AND EMAIL VISITOR
// POST /api/admin/contact-messages/:id/reply
// ============================================================

router.post("/:id/reply", requireAdmin, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { id } = req.params;
    const reply = String(req.body?.reply || "").trim();

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    if (!reply) {
      return res.status(400).json({
        success: false,
        message: "Please enter a reply.",
      });
    }

    if (reply.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Reply is too long.",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const messageResult = await client.query(
      `
        SELECT id, name, email
        FROM contact_messages
        WHERE id = $1
        FOR UPDATE
      `,
      [id]
    );

    if (!messageResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    const visitor = messageResult.rows[0];

    const replyResult = await client.query(
      `
        INSERT INTO contact_message_replies
          (contact_message_id, reply, sender_type, created_at)
        VALUES ($1, $2, 'admin', NOW())
        RETURNING id, contact_message_id, reply, sender_type, created_at
      `,
      [id, reply]
    );

    await client.query(
      `
        UPDATE contact_messages
        SET is_read = TRUE
        WHERE id = $1
      `,
      [id]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    // Send email after saving the reply.
    const emailResult = await sendContactReplyEmail({
      name: visitor.name,
      email: visitor.email,
      reply,
    });

    return res.status(201).json({
      success: true,
      message: emailResult.sent
        ? "Reply saved and email sent successfully."
        : "Reply saved successfully, but the email could not be sent.",
      emailSent: emailResult.sent,
      emailWarning: emailResult.sent ? null : emailResult.reason,
      data: replyResult.rows[0],
      recipient: {
        name: visitor.name,
        email: visitor.email,
      },
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("SAVE CONTACT REPLY ERROR:", {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table,
      column: error.column,
    });

    return res.status(500).json({
      success: false,
      message: "Unable to save your reply.",
    });
  } finally {
    client?.release();
  }
});

// ============================================================
// ADMIN: DELETE CONTACT MESSAGE
// DELETE /api/admin/contact-messages/:id
// ============================================================

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM contact_messages
        WHERE id = $1
        RETURNING id
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    return res.json({
      success: true,
      message: "Contact message deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE CONTACT MESSAGE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete contact message.",
    });
  }
});

export default router;
