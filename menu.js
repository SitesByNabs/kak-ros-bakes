// ===== STEP 1: Paste the client's published CSV link here =====
// Leave it empty ("") to see the sample data below.
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQVYJLzDPM24FHJCTjw_HRP6Ersgf0uxuRhtI47udqiokHNY1f6v9b7g4naJHYoGf6b9oa8FKRHAFJv/pub?gid=0&single=true&output=csv";

// Sample data so this file works before you connect a sheet.
// It's in the same format as the sheet (first row = headers).
const SAMPLE_CSV = `name,price,description,image,available
Burnt Cheesecake,38,"6-inch, creamy centre, caramelised top",https://picsum.photos/seed/cake1/400,yes
Pandan Chiffon,28,Fluffy and fragrant. Made with fresh pandan,https://picsum.photos/seed/cake2/400,yes
Biscoff Brownies (box of 9),25,"Fudgy, gooey, topped with Biscoff spread",https://picsum.photos/seed/cake3/400,no
Kueh Lapis,32,"Layered spice cake, 20cm loaf",https://picsum.photos/seed/cake4/400,yes`;


// ===== STEP 2: Turn CSV text into a list of rows =====
// Handles commas inside quotes, e.g. "6-inch, creamy centre"
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } // escaped quote
      else if (c === '"') inQuotes = false;
      else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c !== "\r") field += c;
    }
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// ===== STEP 3: Turn rows into objects using the header row =====
// ["Burnt Cheesecake","38",...]  ->  { name: "Burnt Cheesecake", price: "38", ... }
function rowsToProducts(rows) {
  const headers = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1)
    .filter(r => r.some(cell => cell.trim() !== "")) // skip empty rows
    .map(r => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = (r[i] || "").trim());
      return obj;
    });
}

// Turns a normal Google Drive share link into a link that works in <img>.
// (Client must set the photo to "Anyone with the link can view".)
function fixImageLink(url) {
  const match = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
  return match ? `https://drive.google.com/thumbnail?id=${match[1]}&sz=w800` : url;
}

// Stops sheet text from being treated as HTML (safety habit).
// String(s || "") means a missing value becomes "" instead of crashing.
function escapeHTML(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ===== STEP 4: Build a card for each product =====
// Same card structure as the original static menu, so the existing CSS styles it.
function showProducts(products) {
  const container = document.getElementById("products");
  container.innerHTML = products.map(p => {
    // If the "available" column is missing or blank, treat the item as available
    const available = (p.available || "").toLowerCase() !== "no";
    return `
      <article class="card ${available ? "" : "sold-out"}">
        <img src="${escapeHTML(fixImageLink(p.image || ""))}" alt="${escapeHTML(p.name)}" loading="lazy">
        <div class="card-body">
          <h3>${escapeHTML(p.name)}</h3>
          <p>${escapeHTML(p.description)}</p>
          ${available ? "" : '<span class="badge">Sold out</span>'}
          <p class="price">S$${escapeHTML(p.price)}</p>
        </div>
      </article>`;
  }).join("");
}

// ===== STEP 5: Fetch the sheet and run everything =====
async function loadMenu() {
  const status = document.getElementById("status");
  try {
    let csvText = SAMPLE_CSV;
    if (SHEET_CSV_URL) {
      const res = await fetch(SHEET_CSV_URL);
      if (!res.ok) throw new Error("Couldn't load sheet");
      csvText = await res.text();
    }
    const products = rowsToProducts(parseCSV(csvText));
    showProducts(products);
    status.textContent = "";
  } catch (err) {
    status.textContent = "Sorry, the menu couldn't load. Please refresh or WhatsApp us to order!";
    console.error(err);
  }
}

loadMenu();