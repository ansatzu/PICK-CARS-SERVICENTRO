import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit because PDFs can be large Base64 strings
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Express endpoint to handle sending PDF emails
app.post("/api/send-email", async (req: express.Request, res: express.Response) => {
  const { pdfBase64, fichaId, clientName, patente, clientEmail } = req.body;

  if (!pdfBase64) {
    return res.status(400).json({ error: "No se proporcionaron datos de PDF." });
  }

  const recipientEmail = process.env.NOTIFICATION_EMAIL || "pickcars2026@gmail.com";
  
  // Custom Gmail Credentials from Secrets (as configured in screenshot)
  const gmailUser = (process.env.GMAIL_USER || process.env.SMTP_USER || "").trim();
  const rawPass = process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWO || process.env.SMTP_PASS || "";
  const gmailPass = rawPass.replace(/\s+/g, "");

  // Resend and other SMTP settings fallbacks
  const resendApiKey = process.env.RESEND_API_KEY;
  const isResendValid = resendApiKey && resendApiKey.startsWith("re_");
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);

  try {
    let sentInfo;

    // A: Prioritize direct Gmail SMTP if GMAIL_USER and GMAIL_APP_PASSWO are configured
    if (gmailUser && gmailPass) {
      console.log(`Sending email via Gmail SMTP Service as ${gmailUser}...`);
      
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      const mailOptions = {
        from: `"Pick Cars Servicentro" <${gmailUser}>`,
        to: recipientEmail,
        subject: `Formulario de Inspección - Ficha ${fichaId || ""} - ${clientName || ""} - ${patente || ""}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #1e293b; line-height: 1.5;">
            <div style="background-color: #1e293b; padding: 25px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 0.5px;">PICK CARS SERVICENTRO</h1>
              <p style="color: #94a3b8; margin: 5px 0 0 0; font-size: 13px;">Registro de Diagnóstico & Recepción de Vehículo</p>
            </div>
            
            <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px; background-color: #ffffff;">
              <p style="font-size: 15px; margin-top: 0;">Estimados,</p>
              <p>Se ha registrado un nuevo formulario detallado con toda la información de la inspección del vehículo. A continuación un resumen práctico:</p>
              
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 18px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold; width: 35%;">ID de Ficha:</td>
                    <td style="padding: 6px 0; font-size: 14px; font-weight: bold; color: #1e293b;">${fichaId || "N/A"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Propietario / Cliente:</td>
                    <td style="padding: 6px 0; font-size: 14px; color: #1e293b;">${clientName || "N/A"}</td>
                  </tr>
                  ${clientEmail ? `<tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Correo Cliente:</td>
                    <td style="padding: 6px 0; font-size: 14px; color: #1e293b;">${clientEmail}</td>
                  </tr>` : ""}
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Patente / Matrícula:</td>
                    <td style="padding: 6px 0; font-size: 14px; font-weight: bold; color: #2563eb; font-family: monospace;">${patente || "N/A"}</td>
                  </tr>
                </table>
              </div>
              
              <p style="font-size: 14px;">El informe completo y detallado en formato <strong>PDF</strong> ha sido generado con éxito y se encuentra adjunto a este correo electrónico.</p>
              
              <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #f1f5f9; text-align: center;">
                <span style="font-size: 11px; color: #94a3b8;">
                  Este mensaje ha sido enviado desde la dirección del administrador por el Sistema de Inspección y Recepción de Pick Cars.
                </span>
              </div>
            </div>
          </div>
        `,
        attachments: [
          {
            filename: `Inspeccion_${fichaId || "Vehiculo"}.pdf`,
            content: pdfBase64,
            encoding: "base64",
          },
        ],
      };

      sentInfo = await transporter.sendMail(mailOptions);
    } 
    // B: Use Resend if valid api key is present and Gmail is not configured
    else if (resendApiKey && isResendValid) {
      console.log("Sending email via Resend API...");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: gmailUser || "onboarding@resend.dev",
          to: ["pickcars2026@gmail.com"],
          subject: `Formulario de Inspección - Ficha ${fichaId || ""} - ${clientName || ""} - ${patente || ""}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #1e293b;">
              <h2 style="color: #2563eb; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px;">PICK CARS SERVICENTRO</h2>
              <p>Hola,</p>
              <p>Se ha generado el formulario detallado con toda la información de la inspección automotriz correspondiente.</p>
              
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #475569; font-size: 16px;">Detalles del Servicio</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-weight: bold; width: 35%;">ID Ficha:</td>
                    <td style="padding: 6px 0; font-weight: bold;">${fichaId || "N/A"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Cliente:</td>
                    <td>${clientName || "N/A"}</td>
                  </tr>
                  ${clientEmail ? `<tr>
                    <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Correo Cliente:</td>
                    <td>${clientEmail}</td>
                  </tr>` : ""}
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-weight: bold;">Patente / Matrícula:</td>
                    <td style="font-family: monospace; font-weight: bold; color: #2563eb;">${patente || "N/A"}</td>
                  </tr>
                </table>
              </div>
              
              <p>El informe detallado de la inspección vehicular ha sido compilado y se encuentra adjunto a este correo en formato <strong>PDF</strong>.</p>
              <p style="margin-top: 30px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 15px;">
                Mensaje automático del Sistema de Inspección y Recepción Vehicular de Pick Cars.
              </p>
            </div>
          `,
          attachments: [
            {
              filename: `Inspeccion_${fichaId || "Vehiculo"}.pdf`,
              content: pdfBase64,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resend API error: ${errorText}`);
      }
      sentInfo = await response.json();
    } 
    // C: Otherwise use general SMTP fallback
    else {
      console.log("Sending email via general Nodemailer SMTP fallback...");
      
      const realSmtpUser = process.env.SMTP_USER || "";
      const realSmtpPass = process.env.SMTP_PASS || "";

      if (!realSmtpUser || !realSmtpPass) {
        throw new Error(
          "Configuración de correo incompleta: por favor configure GMAIL_USER y GMAIL_APP_PASSWO en los Secretos para enviar correos desde su cuenta de Gmail."
        );
      }

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: realSmtpUser,
          pass: realSmtpPass,
        },
      });

      const mailOptions = {
        from: realSmtpUser,
        to: recipientEmail,
        subject: `Formulario de Inspección - Ficha ${fichaId || ""} - ${clientName || ""} - ${patente || ""}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #1e293b; line-height: 1.5;">
            <div style="background-color: #1e293b; padding: 20px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 0.5px;">PICK CARS SERVICENTRO</h1>
              <p style="color: #94a3b8; margin: 5px 0 0 0; font-size: 13px;">Registro de Diagnóstico & Recepción de Vehículo</p>
            </div>
            
            <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px; background-color: #ffffff;">
              <p style="font-size: 15px; margin-top: 0;">Estimados,</p>
              <p>Se ha registrado un formulario detallado con toda la información de la inspección del vehículo. A continuación un resumen práctico:</p>
              
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 18px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold; width: 35%;">ID de Ficha:</td>
                    <td style="padding: 6px 0; font-size: 14px; font-weight: bold; color: #1e293b;">${fichaId || "N/A"}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Propietario / Cliente:</td>
                    <td style="padding: 6px 0; font-size: 14px; color: #1e293b;">${clientName || "N/A"}</td>
                  </tr>
                  ${clientEmail ? `<tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Correo Cliente:</td>
                    <td style="padding: 6px 0; font-size: 14px; color: #1e293b;">${clientEmail}</td>
                  </tr>` : ""}
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; font-size: 13px; font-weight: bold;">Patente / Matrícula:</td>
                    <td style="padding: 6px 0; font-size: 14px; font-weight: bold; color: #2563eb; font-family: monospace;">${patente || "N/A"}</td>
                  </tr>
                </table>
              </div>
              
              <p style="font-size: 14px;">El formulario detallado en formato <strong>PDF</strong> ha sido generado con éxito y se incluye adjunto a este correo electrónico.</p>
              
              <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #f1f5f9; text-align: center;">
                <span style="font-size: 11px; color: #94a3b8;">
                  Este mensaje ha sido enviado de forma automatizada por el Sistema de Inspección y Recepción de Pick Cars.
                </span>
              </div>
            </div>
          </div>
        `,
        attachments: [
          {
            filename: `Inspeccion_${fichaId || "Vehiculo"}.pdf`,
            content: pdfBase64,
            encoding: "base64",
          },
        ],
      };

      sentInfo = await transporter.sendMail(mailOptions);
    }

    console.log("Email sent successfully!", sentInfo);
    return res.json({ success: true, message: "El PDF ha sido enviado con éxito a pickcars2026@gmail.com", info: sentInfo });
  } catch (error: any) {
    console.error("Error sending email:", error);
    return res.status(500).json({ error: error.message || "Error al enviar el correo con el PDF." });
  }
});

// Start server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
