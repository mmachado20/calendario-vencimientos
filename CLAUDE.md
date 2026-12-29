# Calendario de vencimientos de clientes

Herramienta web para firmas contables en Colombia. Controla los vencimientos de cada cliente y el avance del equipo.

El dueño del proyecto es contador, no programador. Explícale cada cambio en español, en frases cortas y sin jerga.

## Reglas de trabajo

- Construye solo el módulo que se pida. No adelantes otros.
- Entrega cada módulo en un pull request con: qué cambió, cómo probarlo y qué falta.
- Usa HTML, CSS y JavaScript sin librerías ni instalación. Debe funcionar en GitHub Pages.
- Separa los archivos: `index.html`, `estilos.css`, `app.js`, `fechas.js`, `normas/2027.json`.
- Toda la interfaz va en español de Colombia y debe funcionar en celular.
- Este repositorio es público. Usa solo datos ficticios. Nunca incluyas clientes, NIT, cédulas ni claves reales.
- Nunca inventes una fecha de vencimiento. Si no hay norma cargada, muestra "Por confirmar".

## Datos

**Firma:** nombre, NIT, ciudad, correo.
**Miembro del equipo:** nombre, rol, correo.
**Cliente:** nombre, NIT sin dígito de verificación, responsable (miembro del equipo) y municipios donde tiene ingresos.
**Perfil del cliente**, necesario para saber qué obligaciones le aplican:
- Tipo: persona jurídica, persona natural.
- ¿Es gran contribuyente? ¿Está en Régimen Simple?
- ¿Es agente de retención?
- IVA: bimestral, cuatrimestral, no responsable.
- ¿Tiene empleados?

**Obligación:** cliente, categoría, nombre, periodo, fecha, estado, responsable, norma de origen, notas.

En esta versión los datos se guardan en el navegador (localStorage), con opción de exportar e importar un archivo de respaldo. Avísalo en pantalla: "Los datos están solo en este navegador".

## Jerarquía de obligaciones

1. Impuestos nacionales
2. Impuestos municipales
3. Seguridad social
4. Obligaciones manuales (cámara de comercio, contratos, informes, otras)

El tablero muestra primero las vencidas. Luego agrupa por mes y, dentro del mes, ordena por esta jerarquía y después por fecha.

## Estados

- Pendiente
- En proceso
- En revisión
- Presentada, pendiente de pago
- Cerrada
- No aplica (exige escribir el motivo)

"Presentada, pendiente de pago" no cierra la obligación: sigue visible y con alerta.
Cada cambio de estado guarda quién lo hizo y cuándo.

Semáforo: rojo, vencida. Amarillo, vence en 7 días o menos. Morado, fecha por confirmar. Verde, cerrada.

## Reglas de fechas

El NIT se toma sin dígito de verificación. Esto es crítico: con el dígito, la fecha sale mal.

**Nacionales: retención en la fuente (F. 350) e IVA (F. 300).** Decreto 2229 de 2023. Vencen en días hábiles del mes siguiente al periodo, según el último dígito del NIT: el 1 vence el día hábil 7, el 2 el día hábil 8, y así hasta el 9 (día hábil 15) y el 0 (día hábil 16).

**Seguridad social (PILA).** Decreto 1990 de 2016. Vence en el mes siguiente, según los dos últimos dígitos:

| Dígitos | Día hábil | Dígitos | Día hábil | Dígitos | Día hábil |
|---|---|---|---|---|---|
| 00 a 07 | 2 | 36 a 42 | 7 | 70 a 75 | 12 |
| 08 a 14 | 3 | 43 a 49 | 8 | 76 a 81 | 13 |
| 15 a 21 | 4 | 50 a 56 | 9 | 82 a 87 | 14 |
| 22 a 28 | 5 | 57 a 63 | 10 | 88 a 93 | 15 |
| 29 a 35 | 6 | 64 a 69 | 11 | 94 a 99 | 16 |

**Municipales (ICA, ReteICA).** Cada municipio fija sus fechas por resolución. No hay regla general. Se cargan en `normas/2027.json` con el número de la resolución. Municipio sin resolución cargada: "Por confirmar", con campo para escribir la fecha a mano.

**Otros impuestos** (renta, consumo, Régimen Simple, exógena): se agregan cuando el dueño entregue la regla verificada.

**Festivos 2027:** 1 ene, 11 ene, 22 mar, 25 mar, 26 mar, 1 may, 10 may, 31 may, 7 jun, 5 jul, 12 jul, 20 jul, 7 ago, 16 ago, 18 oct, 1 nov, 15 nov, 8 dic, 25 dic.
El 16 de abril (día cívico) está por confirmar: trátalo como dato editable.

Cada norma guarda: nombre, número, enlace, fecha de verificación y quién la verificó. Una fecha calculada sin verificar muestra la etiqueta "Calculada, por confirmar".

## Casos de prueba

Con vencimiento en enero de 2027:

| NIT ficticio | Retención dic 2026 | PILA nómina dic 2026 |
|---|---|---|
| 900000001 | 13 ene 2027 | 5 ene 2027 |
| 900000015 | 19 ene 2027 | 7 ene 2027 |
| 900000090 | 26 ene 2027 | 25 ene 2027 |

## Módulos

1. **Registro:** formulario por pasos (firma, equipo, clientes con su perfil y municipios). Carga de clientes uno a uno o pegando una lista de nombre y NIT. Respaldo: exportar e importar.
2. **Nacionales y tablero:** motor de fechas, retención e IVA, tablero con semáforo, estados y filtros por cliente, responsable y categoría.
3. **Seguridad social y manuales:** PILA y formulario de obligación manual, única o repetida.
4. **Municipales:** ICA por municipio desde `normas/2027.json`.
5. **Seguimiento:** vista por responsable, historial de estados y exportación a calendario (.ics).

Fuera de alcance por ahora: usuarios con contraseña, base de datos compartida, correos automáticos, pagos.
