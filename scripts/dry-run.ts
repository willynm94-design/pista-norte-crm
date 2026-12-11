import { evaluate, runPipeline } from "./pipeline";
const { rows, nulls, phoneInName, res } = runPipeline();
console.log("== Filas leídas:", rows.length, "| teléfonos escritos en el campo nombre:", phoneInName);
console.log("== Valores nulos por campo (vacío / inutilizable):");
for (const [s, f] of Object.entries(nulls)) for (const [k, v] of Object.entries(f)) console.log(`   ${s}.${k}: vacíos=${v.empty} inutilizables=${v.unusable}`);
console.log("== Resolución:", JSON.stringify(res.stats, null, 1));
console.log("== Evaluación contra la verdad de referencia:", JSON.stringify(evaluate(res), null, 1));
