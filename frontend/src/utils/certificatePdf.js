/**
 * Zero-dependency pure PDF 1.4 generator matching the ChallengeTube
 * white, navy & gold geometric lattice Certificate Template, with
 * natively embedded JPEG handwritten signatures (Parth & Anand).
 * Outputs a crisp, print-ready A4 landscape PDF (841.89 x 595.28 pt).
 */

function escapePdfText(text) {
    const clean = String(text ?? "")
        .replace(/[\r\n\t]+/g, " ")
        .replace(/[^\x20-\x7E]/g, "");
    return clean
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
}

function formatDotDate(rawDate) {
    const d = rawDate ? new Date(rawDate) : new Date();
    if (Number.isNaN(d.getTime())) return String(rawDate || "");
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
}

function getYear(rawDate) {
    const d = rawDate ? new Date(rawDate) : new Date();
    return Number.isNaN(d.getTime())
        ? String(new Date().getFullYear())
        : String(d.getFullYear());
}

function wrapText(text, maxChars) {
    const words = String(text || "").trim().split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
        if (!current) {
            current = word;
        } else if ((current + " " + word).length <= maxChars) {
            current += " " + word;
        } else {
            lines.push(current);
            current = word;
        }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [""];
}

function drawGeometricRibbonOps(ops, x0, y0, width, height, cells, r, g, b) {
    const cellH = height / cells;
    const cx = x0 + width / 2;
    const railW = Math.max(4, width * 0.1);

    ops.push(`${r} ${g} ${b} rg ${x0.toFixed(2)} ${y0.toFixed(2)} ${railW.toFixed(2)} ${height.toFixed(2)} re f`);
    ops.push(`${r} ${g} ${b} rg ${(x0 + width - railW).toFixed(2)} ${y0.toFixed(2)} ${railW.toFixed(2)} ${height.toFixed(2)} re f`);

    ops.push(`q ${x0.toFixed(2)} ${y0.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re W n`);
    ops.push(`${r} ${g} ${b} RG ${(width * 0.15).toFixed(2)} w`);
    for (let i = 0; i < cells; i++) {
        const cy = y0 + i * cellH;
        const halfW = width * 0.4;
        ops.push(
            `${cx.toFixed(2)} ${(cy - 2).toFixed(2)} m ` +
            `${(cx + halfW).toFixed(2)} ${(cy + cellH / 2).toFixed(2)} l ` +
            `${cx.toFixed(2)} ${(cy + cellH + 2).toFixed(2)} l ` +
            `${(cx - halfW).toFixed(2)} ${(cy + cellH / 2).toFixed(2)} l h S`
        );

        ops.push(`${r} ${g} ${b} rg`);
        const notchW = width * 0.17;
        const notchH = cellH * 0.22;
        const ny1 = cy + cellH * 0.24;
        const ny2 = cy + cellH * 0.76;

        for (const ny of [ny1, ny2]) {
            ops.push(
                `${x0.toFixed(2)} ${(ny - notchH / 2).toFixed(2)} m ` +
                `${(x0 + notchW).toFixed(2)} ${ny.toFixed(2)} l ` +
                `${x0.toFixed(2)} ${(ny + notchH / 2).toFixed(2)} l h f`
            );
            ops.push(
                `${(x0 + width).toFixed(2)} ${(ny - notchH / 2).toFixed(2)} m ` +
                `${(x0 + width - notchW).toFixed(2)} ${ny.toFixed(2)} l ` +
                `${(x0 + width).toFixed(2)} ${(ny + notchH / 2).toFixed(2)} l h f`
            );
        }
    }
    ops.push("Q");
}

function concatUint8Arrays(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
        out.set(c, offset);
        offset += c.length;
    }
    return out;
}

async function fetchJpegBytes(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        return new Uint8Array(buf);
    } catch {
        return null;
    }
}

export function buildCertificatePdfBytes(cert, signatures = {}) {
    const pageW = 841.89;
    const pageH = 595.28;

    const username = cert.username || "Learner";
    const challengeTitle = cert.challengeTitle || "Challenge";
    const category = cert.challengeCategory || "";
    const code = cert.certificateCode || "CT-2026-VERIFIED";
    const completionDate = formatDotDate(cert.completedAt);
    const completionYear = getYear(cert.completedAt);

    const parthJpg = signatures.parthJpg || null;
    const anandJpg = signatures.anandJpg || null;

    const ops = [];

    const drawText = (text, x, y, font, size, r, g, b) => {
        const safe = escapePdfText(text);
        ops.push(
            `BT ${r} ${g} ${b} rg /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`
        );
    };

    // Pure white background
    ops.push(`1 1 1 rg 0 0 ${pageW} ${pageH} re f`);

    // Double deep-navy border frame (#0F2138)
    ops.push(`0.059 0.129 0.220 RG 3.5 w 16 16 ${pageW - 32} ${pageH - 32} re S`);
    ops.push(`0.059 0.129 0.220 RG 1.2 w 22 22 ${pageW - 44} ${pageH - 44} re S`);

    // Left bold gold geometric lattice ribbon (#B48F1F)
    drawGeometricRibbonOps(ops, 52, 22, 60, pageH - 44, 7, 0.706, 0.561, 0.122);

    // Right subtle pale-gray geometric lattice ribbon (#EFF3F8)
    drawGeometricRibbonOps(ops, pageW - 180, 22, 92, pageH - 44, 7, 0.937, 0.953, 0.973);

    // Top-left Certificate ID
    drawText(`NO: ${code}`, 152, 526, "F1", 11.5, 0.180, 0.250, 0.340);

    // Top-right interlocked gold diamond logo + ChallengeTube branding
    ops.push(`0.706 0.561 0.122 RG 2.2 w`);
    ops.push(`648 536 m 659 525 l 648 514 l 637 525 l h S`);
    ops.push(`648 525 m 659 514 l 648 503 l 637 514 l h S`);

    drawText("ChallengeTube", 670, 523, "F2", 13.5, 0.059, 0.129, 0.220);
    drawText("Learn. Build. Compete.", 670, 509, "F1", 9, 0.278, 0.333, 0.412);

    // Title block
    drawText("Certificate", 152, 444, "F4", 54, 0.059, 0.129, 0.220);
    drawText("of Completion", 152, 392, "F4", 54, 0.059, 0.129, 0.220);

    // Lead-in
    drawText("This is to proudly certify that", 152, 344, "F1", 15.5, 0.180, 0.250, 0.340);

    // Recipient name
    const userSize = username.length > 26 ? 30 : 40;
    drawText(username, 152, 286, "F5", userSize, 0.059, 0.129, 0.220);

    // Horizontal underline rule
    ops.push(`0.059 0.129 0.220 RG 1.4 w 152 268 m 568 268 l S`);

    // Description & Challenge title
    const challengeLabel = category
        ? `Successfully completed the ${category} Challenge`
        : "Successfully completed the Challenge";
    drawText(challengeLabel, 152, 232, "F1", 15, 0.145, 0.200, 0.280);

    const quotedTitle = `'${challengeTitle}'`;
    const titleLines = wrapText(quotedTitle, 46).slice(0, 2);
    let ty = 210;
    for (const line of titleLines) {
        drawText(line, 152, ty, "F2", 15.5, 0.059, 0.129, 0.220);
        ty -= 20;
    }

    // Certified on date
    drawText(`Certified on: ${completionDate}`, 152, 164, "F2", 13.5, 0.059, 0.129, 0.220);

    // Signature 1 (Parth — ChallengeTube Team / Head of Curriculum)
    if (parthJpg) {
        // Aspect 277x135 (~2.05:1) -> 108 x 52.6 pt
        ops.push("q 108 0 0 52.6 154 91 cm /ImParth Do Q");
    } else {
        ops.push(`0.059 0.129 0.220 RG 1.3 w`);
        ops.push(`162 96 m 174 118 190 120 186 106 c 182 94 170 96 184 104 c 196 112 208 120 214 102 c 220 92 232 114 242 106 c 250 100 258 106 270 104 c S`);
    }
    ops.push(`0.200 0.255 0.333 RG 0.9 w 152 88 m 318 88 l S`);
    drawText("ChallengeTube Team", 152, 70, "F2", 12, 0.059, 0.129, 0.220);
    drawText("Head of Curriculum", 152, 55, "F1", 10, 0.278, 0.333, 0.412);

    // Signature 2 (Anand — Verified Achievement · ChallengeTube)
    if (anandJpg) {
        // Aspect 687x291 (~2.36:1) -> 124 x 52.5 pt
        ops.push("q 124 0 0 52.5 374 91 cm /ImAnand Do Q");
    } else {
        ops.push(`0.059 0.129 0.220 RG 1.3 w`);
        ops.push(`382 96 m 394 120 404 118 398 102 c 394 92 414 112 426 106 c 436 100 444 118 452 102 c 458 92 472 112 484 106 c 492 102 502 116 512 108 c S`);
    }
    ops.push(`0.200 0.255 0.333 RG 0.9 w 372 88 m 538 88 l S`);
    drawText("Verified Achievement", 372, 70, "F2", 12, 0.059, 0.129, 0.220);
    drawText("ChallengeTube", 372, 55, "F1", 9.5, 0.278, 0.333, 0.412);

    // Bottom-right navy ribbon year badge
    const bx = pageW - 134;
    const by = 104;
    ops.push(`0.059 0.129 0.220 rg`);
    ops.push(`${bx - 12} ${by - 14} m ${bx - 30} ${by - 56} l ${bx - 15} ${by - 47} l ${bx - 4} ${by - 56} l ${bx} ${by - 18} l h f`);
    ops.push(`${bx + 12} ${by - 14} m ${bx + 30} ${by - 56} l ${bx + 15} ${by - 47} l ${bx + 4} ${by - 56} l ${bx} ${by - 18} l h f`);
    ops.push(`${bx} ${by + 36} m ${bx + 36} ${by} l ${bx} ${by - 36} l ${bx - 36} ${by} l h f`);
    ops.push(`0.788 0.635 0.153 RG 1.8 w`);
    ops.push(`${bx} ${by + 28} m ${bx + 28} ${by} l ${bx} ${by - 28} l ${bx - 28} ${by} l h S`);
    drawText(completionYear, bx - 15, by - 5, "F4", 14.5, 1, 1, 1);

    const streamContent = ops.join("\n");
    const encoder = new TextEncoder();

    const xObjRefs = [];
    const extraObjects = [];
    let nextObjNum = 10;

    let parthObjNum = null;
    if (parthJpg) {
        parthObjNum = nextObjNum++;
        xObjRefs.push(`/ImParth ${parthObjNum} 0 R`);
        extraObjects.push({
            num: parthObjNum,
            bytes: concatUint8Arrays([
                encoder.encode(
                    `${parthObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width 277 /Height 135 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${parthJpg.length} >>\nstream\n`
                ),
                parthJpg,
                encoder.encode(`\nendstream\nendobj\n`)
            ])
        });
    }

    let anandObjNum = null;
    if (anandJpg) {
        anandObjNum = nextObjNum++;
        xObjRefs.push(`/ImAnand ${anandObjNum} 0 R`);
        extraObjects.push({
            num: anandObjNum,
            bytes: concatUint8Arrays([
                encoder.encode(
                    `${anandObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width 687 /Height 291 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${anandJpg.length} >>\nstream\n`
                ),
                anandJpg,
                encoder.encode(`\nendstream\nendobj\n`)
            ])
        });
    }

    const xObjDict =
        xObjRefs.length > 0 ? ` /XObject << ${xObjRefs.join(" ")} >>` : "";

    const baseObjects = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R /F4 7 0 R /F5 8 0 R >>${xObjDict} >> /Contents 9 0 R >>\nendobj\n`,
        "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
        "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n",
        "7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>\nendobj\n",
        "8 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-BoldItalic >>\nendobj\n",
        `9 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    ].map((str) => encoder.encode(str));

    const header = encoder.encode("%PDF-1.4\n");
    const chunks = [header];
    const offsets = [0];
    let bytePos = header.length;

    for (const objBytes of baseObjects) {
        offsets.push(bytePos);
        chunks.push(objBytes);
        bytePos += objBytes.length;
    }

    for (const extra of extraObjects) {
        offsets.push(bytePos);
        chunks.push(extra.bytes);
        bytePos += extra.bytes.length;
    }

    const totalObjects = offsets.length;
    const xrefOffset = bytePos;
    let xref = `xref\n0 ${totalObjects}\n`;
    xref += "0000000000 65535 f \n";
    for (let i = 1; i < totalObjects; i++) {
        xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    xref += `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    chunks.push(encoder.encode(xref));
    return concatUint8Arrays(chunks);
}

export async function downloadCertificatePdf(certificate) {
    const [parthJpg, anandJpg] = await Promise.all([
        fetchJpegBytes("/signatures/parth.jpg"),
        fetchJpegBytes("/signatures/anand.jpg")
    ]);

    const bytes = buildCertificatePdfBytes(certificate, {
        parthJpg,
        anandJpg
    });

    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    const safeName = String(certificate.challengeTitle || "challenge")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48);

    const link = document.createElement("a");
    link.href = url;
    link.download = `ChallengeTube-${safeName || "certificate"}-certificate.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
