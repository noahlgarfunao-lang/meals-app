// Envío de emails. Con SMTP_URL (p. ej. smtps://usuario:clave@smtp.resend.com:465) envía de verdad.
// Sin SMTP_URL (desarrollo) guarda los emails en `outbox` y los imprime por consola.
const outbox = [];
let transport = null;
if (process.env.SMTP_URL) transport = require('nodemailer').createTransport(process.env.SMTP_URL);
else if (process.env.NODE_ENV === 'production') console.warn('⚠ SMTP_URL no configurado: los emails (verificación, recuperar contraseña) NO se enviarán.');

const FROM = process.env.MAIL_FROM || 'Meals <no-reply@localhost>';

async function sendMail({ to, subject, text, html }) {
  if (!transport) {
    outbox.push({ to, subject, text });
    if (process.env.NODE_ENV !== 'test') console.log(`\n✉  [dev] Para: ${to}\n   Asunto: ${subject}\n   ${text.replace(/\n/g, '\n   ')}\n`);
    return;
  }
  await transport.sendMail({ from: FROM, to, subject, text, html });
}

const layout = (title, body, btn, url) => `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#000">
<h1 style="font-size:22px">${title}</h1><p style="line-height:1.5">${body}</p>
<p><a href="${url}" style="display:inline-block;background:#34D17A;color:#000;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px">${btn}</a></p>
<p style="font-size:12px;color:#666">Si el botón no funciona, copia este enlace en tu navegador:<br>${url}</p></div>`;

module.exports = { sendMail, outbox, layout };
