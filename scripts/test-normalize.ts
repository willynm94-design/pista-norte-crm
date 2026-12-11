import assert from "node:assert/strict";
import { looksLikePhone, normEmail, normName, normPhone, parseConsent, parseDate } from "../lib/normalize";

// email
assert.equal(normEmail("  Maria.Lopez@Example.COM  "), "maria.lopez@example.com");
assert.equal(normEmail(""), null);
assert.equal(normEmail("no-es-un-email"), null);
// teléfono
assert.equal(normPhone("612 34 56 78"), "+34612345678");
assert.equal(normPhone("0034612345678"), "+34612345678");
assert.equal(normPhone("(+34) 612-345-678"), "+34612345678");
assert.equal(normPhone("34612345678"), "+34612345678");
assert.equal(normPhone("1234567"), null);
assert.equal(normPhone("abc"), null);
// nombre
assert.equal(normName("  MARÍA   López "), "maria lopez");
assert.equal(normName("612345678"), null);        // un teléfono en el campo nombre no es un nombre
assert.equal(looksLikePhone("612 345 678"), true);
// fechas
assert.equal(parseDate("21/03/2026"), "2026-03-21");
assert.equal(parseDate("2026-03-21"), "2026-03-21");
assert.equal(parseDate("31/02/2026"), null);       // imposible
assert.equal(parseDate("15/13/2026"), null);
assert.equal(parseDate("ayer"), null);
// consentimiento
assert.equal(parseConsent("SI"), true);
assert.equal(parseConsent("0"), false);
assert.equal(parseConsent(""), null);
console.log("Todos los tests de normalización pasan.");
