import XLSX from "xlsx";

// Maps common spreadsheet header variants to our internal field names.
const FIELD_ALIASES = {
  name: ["name", "client name", "full name", "client"],
  company: ["company", "company name", "organization", "business"],
  email: ["email", "email address", "e-mail"],
  phone: ["phone", "phone number", "mobile", "contact number", "telephone"],
  country: ["country", "location"],
  industry: ["industry", "sector"],
  notes: ["notes", "note", "comment", "comments"],
};

function normalizeHeader(header) {
  return String(header || "").trim().toLowerCase();
}

function mapRow(row) {
  const mapped = { extra_fields: {} };
  const usedKeys = new Set();

  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    const matchKey = Object.keys(row).find((key) => aliases.includes(normalizeHeader(key)));
    if (matchKey) {
      mapped[field] = String(row[matchKey] ?? "").trim();
      usedKeys.add(matchKey);
    }
  }

  // Anything left over becomes a custom field, preserved as JSON.
  for (const key of Object.keys(row)) {
    if (!usedKeys.has(key) && row[key] !== undefined && row[key] !== "") {
      mapped.extra_fields[key] = row[key];
    }
  }

  return mapped;
}

/**
 * Parses an uploaded Excel buffer into normalized client rows.
 * Returns { rows, errors } where each row is { name, company, email, phone, country, industry, notes, extra_fields }.
 */
export function parseClientExcel(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const rows = [];
  const errors = [];

  rawRows.forEach((raw, index) => {
    const mapped = mapRow(raw);
    const rowNumber = index + 2; // +1 for header row, +1 for 1-indexing

    if (!mapped.name) {
      errors.push({ row: rowNumber, reason: "Missing client name." });
      return;
    }
    if (!mapped.email && !mapped.phone) {
      errors.push({ row: rowNumber, reason: "Row needs at least an email or phone number." });
      return;
    }

    rows.push(mapped);
  });

  return { rows, errors };
}
