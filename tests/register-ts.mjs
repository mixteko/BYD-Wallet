// Permite que `node --test` importe archivos .ts (Node 22 no los carga solo).
import { register } from "node:module";
register("./ts-loader.mjs", import.meta.url);
