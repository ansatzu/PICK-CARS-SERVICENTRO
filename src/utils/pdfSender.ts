import { FichaInspeccion } from "../types";

// Shield html2canvas from Tailwind CSS v4's oklch() color syntax which causes it to crash.
interface StylesheetBackup {
  linkElement?: HTMLLinkElement;
  styleElement?: HTMLStyleElement;
  originalText?: string;
  tempStyleElement?: HTMLStyleElement;
}

function patchOklchStylesheets(): () => void {
  const backups: StylesheetBackup[] = [];
  let canvasCtx: CanvasRenderingContext2D | null = null;

function oklchToRgb(l: number, c: number, hDeg: number, alpha: number = 1): string {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  return oklabToRgb(l, a, b, alpha);
}

function oklabToRgb(L: number, a: number, b: number, alpha: number = 1): string {
  // OKLAB to LMS
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855414 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  // LMS to linear sRGB
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413190470 * s;
  const b_ = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  // Linear sRGB to standard sRGB gamma correction
  const fn = (cVal: number) => {
    if (cVal <= 0.0031308) {
      return 12.92 * cVal;
    } else {
      return 1.055 * Math.pow(cVal, 1 / 2.4) - 0.055;
    }
  };

  const R = Math.max(0, Math.min(255, Math.round(fn(r) * 255)));
  const G = Math.max(0, Math.min(255, Math.round(fn(g) * 255)));
  const B = Math.max(0, Math.min(255, Math.round(fn(b_) * 255)));

  if (alpha === 1) {
    return `rgb(${R}, ${G}, ${B})`;
  } else {
    return `rgba(${R}, ${G}, ${B}, ${alpha})`;
  }
}

function parseAndConvertColor(colorStr: string): string {
  try {
    const cleanStr = colorStr.trim().toLowerCase();
    const isOklch = cleanStr.startsWith("oklch(");
    const isOklab = cleanStr.startsWith("oklab(");

    if (isOklch || isOklab) {
      const inner = cleanStr.substring(6, cleanStr.length - 1).trim();
      const parts = inner.split(/[\s,+/]+/);
      if (parts.length >= 3) {
        let p0 = parseFloat(parts[0]);
        if (parts[0].endsWith("%")) p0 = p0 / 100;

        let p1 = parseFloat(parts[1]);
        if (parts[1].endsWith("%")) p1 = p1 / 100;

        let p2 = parseFloat(parts[2]);
        if (parts[2].endsWith("%")) p2 = p2 / 100;

        let alpha = 1;
        if (parts[3] !== undefined) {
          alpha = parseFloat(parts[3]);
          if (parts[3].endsWith("%")) alpha = alpha / 100;
        }

        if (isOklch) {
          let hDeg = p2;
          if (parts[2].endsWith("deg")) {
            hDeg = parseFloat(parts[2].slice(0, -3));
          } else if (parts[2].endsWith("rad")) {
            hDeg = (parseFloat(parts[2].slice(0, -3)) * 180) / Math.PI;
          } else if (parts[2].endsWith("turn")) {
            hDeg = parseFloat(parts[2].slice(0, -4)) * 360;
          }
          return oklchToRgb(p0, p1, hDeg, alpha);
        } else {
          return oklabToRgb(p0, p1, p2, alpha);
        }
      }
    }
  } catch (e) {
    console.error("Failed to parse color:", colorStr, e);
  }
  return colorStr;
}

function cleanText(text: string): string {
  return text.replace(/(oklch|oklab)\([^)]+\)/g, (match) => {
    return parseAndConvertColor(match);
  });
}

  // 1. Clean inline <style> tags
  const styleElements = Array.from(document.querySelectorAll("style"));
  styleElements.forEach((styleTag) => {
    const text = styleTag.textContent || "";
    if (text.includes("oklch") || text.includes("oklab")) {
      backups.push({
        styleElement: styleTag,
        originalText: text,
      });
      styleTag.textContent = cleanText(text);
    }
  });

  // 2. Clear same-origin <link rel="stylesheet"> files by replacing them with cleaned <style> tags
  const linkElements = Array.from(document.querySelectorAll("link[rel='stylesheet']")) as HTMLLinkElement[];
  linkElements.forEach((linkTag) => {
    try {
      const sheet = linkTag.sheet;
      if (sheet) {
        let sheetText = "";
        try {
          sheetText = Array.from(sheet.cssRules)
            .map((rule) => rule.cssText)
            .join("\n");
        } catch (e) {
          // CORS restricted (e.g. Google Fonts)
        }

        if (sheetText && (sheetText.includes("oklch") || sheetText.includes("oklab"))) {
          // Disable the link tag
          linkTag.disabled = true;

          // Replace with clean style tag
          const tempStyle = document.createElement("style");
          tempStyle.type = "text/css";
          tempStyle.textContent = cleanText(sheetText);
          document.head.appendChild(tempStyle);

          backups.push({
            linkElement: linkTag,
            tempStyleElement: tempStyle,
          });
        }
      }
    } catch (e) {
      // safe ignore
    }
  });

  // 3. Monkeypatch getComputedStyle
  const originalGetComputedStyle = window.getComputedStyle;
  window.getComputedStyle = function (element, pseudoElt) {
    const style = originalGetComputedStyle(element, pseudoElt);
    return new Proxy(style, {
      get(target, prop) {
        if (prop === "getPropertyValue") {
          return function (propertyName: string) {
            const val = target.getPropertyValue(propertyName);
            return typeof val === "string" ? cleanText(val) : val;
          };
        }
        const val = Reflect.get(target, prop);
        if (typeof val === "string") {
          return cleanText(val);
        }
        if (typeof val === "function") {
          return val.bind(target);
        }
        return val;
      },
    }) as CSSStyleDeclaration;
  };

  // Restore everything on teardown
  return () => {
    backups.forEach((b) => {
      if (b.styleElement && b.originalText !== undefined) {
        b.styleElement.textContent = b.originalText;
      }
      if (b.linkElement && b.tempStyleElement) {
        b.linkElement.disabled = false;
        b.tempStyleElement.parentNode?.removeChild(b.tempStyleElement);
      }
    });
    window.getComputedStyle = originalGetComputedStyle;
  };
}

export async function sendInspectionEmail(
  ficha: FichaInspeccion, 
  onStart: () => void, 
  onSuccess: (message: string) => void, 
  onError: (err: string) => void
) {
  onStart();

  // Install the oklch/html2canvas compatibility shield before running html2canvas
  const restoreOklchShield = patchOklchStylesheets();

  try {
    // Lazily load heavy modules only when sending/generating PDF to avoid slowing down initial app startup.
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);
    // Look for printable-area-pdf (hidden, unscaled) or fallback to printable-area
    const element = document.getElementById("printable-area-pdf") || document.getElementById("printable-area");
    if (!element) {
      throw new Error("No se pudo detectar el área imprimible en el sistema.");
    }

    console.log("Generating high-resolution canvas of the inspection report using html2canvas with oklch shielding...");
    
    // TEMPORARY FIX: Remove Google Translate CSS temporarily to prevent CORS error on cssRules
    const gTranslateLinks = Array.from(document.head.querySelectorAll('link[href*="translate_http"]'));
    const parentNodes = gTranslateLinks.map(l => l.parentNode);
    gTranslateLinks.forEach(link => link.parentNode?.removeChild(link));

    let imgData: string;
    try {
      // We render the canvas cleanly
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      imgData = canvas.toDataURL("image/jpeg", 0.90);
    } finally {
      // Restore the links
      gTranslateLinks.forEach((link, idx) => {
        if (parentNodes[idx]) {
          parentNodes[idx]?.appendChild(link);
        }
      });
    }

    console.log("Compiling PDF document...");

    // Create A4 PDF (210mm x 297mm)
    const doc = new jsPDF("p", "mm", "a4");
    const imgWidth = 210;
    const pageHeight = 295;
    
    // Try to get dimensions of element to maintain aspect ratio
    const rect = element.getBoundingClientRect();
    const imgHeight = (rect.height * imgWidth) / rect.width;
    
    let heightLeft = imgHeight;
    let position = 0;

    // First page
    doc.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Support multi-page auto splicing if sheet is longer than A4
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      doc.addPage();
      doc.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    console.log("Encoding and transmitting PDF via secure mail service...");
    const pdfBase64 = doc.output("datauristring").split(",")[1];

    const response = await fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pdfBase64,
        fichaId: ficha.id,
        clientName: ficha.cliente.nombreCompleto,
        clientEmail: ficha.cliente.correoElectronico,
        patente: ficha.vehiculo.patenteMatricula,
      }),
    });

    const responseText = await response.text();
    let result: any = {};
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      if (responseText.includes("<!DOCTYPE") || responseText.includes("<html") || responseText.includes("The page")) {
        throw new Error(
          `El servidor de Vercel devolvió una página HTML en lugar de JSON (Status ${response.status}). Asegúrese de haber configurado las funciones serverless de Vercel y las variables GMAIL_USER y GMAIL_APP_PASSWO en el panel de Vercel.`
        );
      }
      throw new Error(`Error al procesar la respuesta del servidor (${response.status}): ${responseText || response.statusText}`);
    }

    if (!response.ok) {
      throw new Error(result.error || "No se pudo procesar el envío del correo.");
    }

    onSuccess(result.message || "¡PDF de Inspección enviado con éxito a pickcars2026@gmail.com!");
  } catch (error: any) {
    console.error("Error to send PDF:", error);
    onError(error.message || "Ocurrió un error inesperado al enviar el informe de inspección PDF.");
  } finally {
    // Restore styling back to original state
    restoreOklchShield();
  }
}
