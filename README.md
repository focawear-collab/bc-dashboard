# bc-dashboard · Dashboard Financiero

finanzas.blackchicken.tech — cierres mensuales de BC1 y BC2. Se entra desde BlackChicken APP con el PIN personal (`middleware.js`).

## Cargar un mes
1. En `index.html`, agregar una fila al final de `const BASE` con los datos del informe mensual:
   - `bc1v` / `bc2v`: venta del mes **con IVA**, en pesos.
   - `bc1c` / `bc2c`: costo de ventas, % de la venta.
   - `bc1p` / `bc2p`: costo de personal, % de la venta neta de IVA (cálculo normal del informe).
   - `bc1d` / `bc2d`: comisión de plataformas, % de la venta.
   - `bc1g` / `bc2g`: ganancia en pesos.
2. Si el dato es provisorio, anotarlo en `NOTAS` (se muestra como aviso en pantalla).
3. Correr `node test_cierres.js`. Si pasa, publicar.

`const BASE` es la única fuente de los cierres: portal.blackchicken.tech lo lee desde esta página (cabecera `x-portal-token`). No cambiar el nombre ni la forma de las filas.

## Cómo se calcula
- **Ganancia %**: ganancia ÷ venta con IVA, igual que el informe mensual.
- **Meta Modelo D** por local: la mayor entre mismo mes del año anterior × 1,10 y mes anterior × 1,04.
- **Avisos**: cada indicador contra su promedio de los 6 meses anteriores (±1,5 puntos), contra los últimos 12 meses y contra la meta.

## Archivos
`index.html` (página y datos) · `chart.umd.js` (Chart.js 4.4.1, copia local) · `fonts/` (29LT Okaso) · `vercel.json` (cabeceras de seguridad) · `test_cierres.js`.
