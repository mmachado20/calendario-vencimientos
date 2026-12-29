'use strict';
/* Módulo 1: registro de firma, equipo y clientes, con respaldo. */

const CLAVE = 'calendario-vencimientos';
const VERSION = 1;

// Sugerencias para escribir siempre igual cada municipio. Se puede escribir cualquier otro.
const MUNICIPIOS = ['Bogotá D.C.', 'Medellín (Antioquia)', 'Bello (Antioquia)', 'Envigado (Antioquia)', 'Itagüí (Antioquia)', 'Rionegro (Antioquia)', 'Sabaneta (Antioquia)', 'Barranquilla (Atlántico)', 'Soledad (Atlántico)', 'Cartagena (Bolívar)', 'Tunja (Boyacá)', 'Manizales (Caldas)', 'Florencia (Caquetá)', 'Yopal (Casanare)', 'Popayán (Cauca)', 'Valledupar (Cesar)', 'Quibdó (Chocó)', 'Montería (Córdoba)', 'Cajicá (Cundinamarca)', 'Chía (Cundinamarca)', 'Cota (Cundinamarca)', 'Funza (Cundinamarca)', 'Mosquera (Cundinamarca)', 'Soacha (Cundinamarca)', 'Zipaquirá (Cundinamarca)', 'Neiva (Huila)', 'Riohacha (La Guajira)', 'Santa Marta (Magdalena)', 'Villavicencio (Meta)', 'Pasto (Nariño)', 'Cúcuta (Norte de Santander)', 'Mocoa (Putumayo)', 'Armenia (Quindío)', 'Pereira (Risaralda)', 'Dosquebradas (Risaralda)', 'San Andrés (San Andrés y Providencia)', 'Bucaramanga (Santander)', 'Floridablanca (Santander)', 'Girón (Santander)', 'Barrancabermeja (Santander)', 'Sincelejo (Sucre)', 'Ibagué (Tolima)', 'Cali (Valle del Cauca)', 'Palmira (Valle del Cauca)', 'Yumbo (Valle del Cauca)', 'Buenaventura (Valle del Cauca)', 'Leticia (Amazonas)', 'Arauca (Arauca)', 'Inírida (Guainía)', 'San José del Guaviare (Guaviare)', 'Mitú (Vaupés)', 'Puerto Carreño (Vichada)'];

const TIPOS = { juridica: 'Persona jurídica', natural: 'Persona natural' };
const IVA = { bimestral: 'IVA bimestral', cuatrimestral: 'IVA cuatrimestral', no_responsable: 'No responsable de IVA' };
const PREGUNTAS = { granContribuyente: 'gran contribuyente', regimenSimple: 'Régimen Simple', agenteRetencion: 'agente de retención', tieneEmpleados: 'empleados' };

/* ---------- NIT ---------- */

function digitoVerificacion(nit) {
  const pesos = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
  const resto = [...nit].reverse().reduce((suma, d, i) => suma + Number(d) * pesos[i], 0) % 11;
  return resto > 1 ? 11 - resto : resto;
}

// Devuelve { nit, dv, error, aviso }. "nit" siempre queda sin dígito de verificación.
function revisarNit(texto, tipo) {
  const partes = String(texto).trim().match(/^(\d+|\d{1,3}(?:[., ]\d{3})+)(?:\s*[-–—]\s*(\d))?$/);
  if (!partes) return { error: 'Escribe solo números. Ejemplo: 900000001.' };
  const nit = partes[1].replace(/\D/g, '');
  const dvEscrito = partes[2];

  if (nit.length === 10 && /^[89]/.test(nit)) return { error: 'Tiene 10 dígitos. Parece que incluye el dígito de verificación. Escribe solo los 9 primeros.' };
  if (nit.length > 10) return { error: 'Tiene más de 10 dígitos. Quita el dígito de verificación.' };
  if (nit.length < 5) return { error: 'Tiene muy pocos dígitos.' };
  if (nit[0] === '0') return { error: 'No puede empezar por cero.' };
  if (tipo === 'juridica' && nit.length !== 9) return { error: 'El NIT de una persona jurídica tiene 9 dígitos, sin el de verificación.' };

  const dv = digitoVerificacion(nit);
  if (dvEscrito !== undefined && Number(dvEscrito) !== dv) return { error: `El dígito de verificación no coincide. Para ${nit} debería ser ${dv}. Revisa el número.` };

  // Cédula con el dígito de verificación pegado: no se puede saber con certeza, se avisa.
  const pareceEmpresa = tipo !== 'natural' && nit.length === 9 && /^[89]/.test(nit);
  const sospechoso = dvEscrito === undefined && !pareceEmpresa && nit.length < 10 && Number(nit.slice(-1)) === digitoVerificacion(nit.slice(0, -1));
  return { nit, dv, aviso: sospechoso ? `El último dígito (${nit.slice(-1)}) podría ser el de verificación. Confírmalo con el RUT.` : '' };
}

/* ---------- Lista pegada ---------- */

function leerLinea(linea) {
  const texto = linea.replace(/"/g, '').trim();
  const numero = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+)(?:\\s*[-–—]\\s*(\\d)|\\s*[\\t;,]\\s*(\\d))?';
  const opciones = [];
  let m = texto.match(new RegExp(`^(.*?[^\\t;,\\s].*?)[\\t;,\\s]+${numero}$`));
  if (m) opciones.push({ nombre: m[1], nit: m[2], dv: m[3] ?? m[4] });
  m = texto.match(new RegExp(`^${numero}[\\t;,\\s]+(.+)$`));
  if (m) opciones.push({ nombre: m[4], nit: m[1], dv: m[2] ?? m[3] });

  const leidas = opciones.map(o => ({
    nombre: o.nombre.replace(/[\s,;:–—-]+$/, '').replace(/\s+nit\.?$/i, '').replace(/[\s,;:–—-]+$/, '').replace(/\s+/g, ' ').trim().slice(0, 150),
    ...revisarNit(o.dv === undefined ? o.nit : `${o.nit}-${o.dv}`, null),
  })).filter(o => /\p{L}/u.test(o.nombre));
  return leidas.find(o => !o.error) || leidas[0] || { nombre: texto, error: 'No encontré un nombre y un NIT en esta línea.' };
}

function leerLista(texto, clientes) {
  const vistos = new Set(clientes.map(c => c.nit));
  return texto.split(/\r?\n/).filter(l => l.trim() && (/\d/.test(l) || !/\bnit\b/i.test(l))).map(linea => {
    const fila = { ...leerLinea(linea), linea };
    if (!fila.error) {
      if (vistos.has(fila.nit)) fila.error = 'NIT repetido. Ya está registrado o aparece antes en la lista.';
      vistos.add(fila.nit);
    }
    return fila;
  });
}

/* ---------- Datos ---------- */

const vacio = () => ({ version: VERSION, firma: null, equipo: [], clientes: [], ultimoRespaldo: null });
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const simplificar = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function nombreMunicipio(texto) {
  const limpio = texto.replace(/\s+/g, ' ').trim().slice(0, 80);
  const buscado = simplificar(limpio);
  return MUNICIPIOS.find(m => simplificar(m) === buscado)
    || MUNICIPIOS.find(m => simplificar(m).replace(/ (\(.*\)|d\.c\.)$/, '') === buscado)
    || limpio;
}

function sumarMunicipio(lista, texto) {
  const nombre = nombreMunicipio(texto);
  if (nombre && !lista.some(m => simplificar(m) === simplificar(nombre))) lista.push(nombre);
}

// Revisa datos guardados o importados. Lanza un error claro si algo no sirve.
function validarDatos(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.equipo) || !Array.isArray(d.clientes)) throw new Error('El archivo no es un respaldo de esta herramienta.');
  if (d.version !== VERSION) throw new Error('El respaldo es de otra versión de la herramienta.');
  const texto = v => (typeof v === 'string' ? v.trim() : '');
  const nitValido = (v, tipo, quien) => {
    const r = revisarNit(texto(v), tipo);
    if (r.error) throw new Error(`NIT no válido en ${quien}. ${r.error}`);
    return r.nit;
  };
  const ids = new Set();
  const idUnico = (v, quien) => {
    if (!texto(v) || ids.has(v)) throw new Error(`El registro de ${quien} está dañado o repetido.`);
    ids.add(v);
    return v;
  };
  const conNombre = (v, que) => {
    if (!v || !texto(v.nombre)) throw new Error(`Hay ${que} sin nombre.`);
    return texto(v.nombre);
  };

  const firma = d.firma ? { nombre: conNombre(d.firma, 'una firma'), nit: nitValido(d.firma.nit, null, 'la firma'), ciudad: texto(d.firma.ciudad), correo: texto(d.firma.correo) } : null;
  const equipo = d.equipo.map(p => {
    const nombre = conNombre(p, 'una persona del equipo');
    return { id: idUnico(p.id, nombre), nombre, rol: texto(p.rol), correo: texto(p.correo) };
  });
  const personas = new Set(equipo.map(p => p.id));
  const nits = new Set();
  const clientes = d.clientes.map(c => {
    const nombre = conNombre(c, 'un cliente');
    const tipo = Object.hasOwn(TIPOS, c.tipo) ? c.tipo : null;
    const nit = nitValido(c.nit, tipo, nombre);
    if (nits.has(nit)) throw new Error(`El NIT ${nit} está repetido.`);
    nits.add(nit);
    const municipios = [];
    (Array.isArray(c.municipios) ? c.municipios : []).forEach(m => sumarMunicipio(municipios, texto(m)));
    const cliente = { id: idUnico(c.id, nombre), nombre, nit, nitConfirmado: c.nitConfirmado === true, tipo, responsable: personas.has(c.responsable) ? c.responsable : null, municipios, iva: Object.hasOwn(IVA, c.iva) ? c.iva : null };
    for (const p in PREGUNTAS) cliente[p] = typeof c[p] === 'boolean' ? c[p] : null;
    return cliente;
  });
  const respaldo = Number.isNaN(Date.parse(d.ultimoRespaldo)) ? null : d.ultimoRespaldo;
  return { version: VERSION, firma, equipo, clientes, ultimoRespaldo: respaldo };
}

function faltantes(c) {
  const falta = [];
  if (!c.nitConfirmado && revisarNit(c.nit, c.tipo).aviso) falta.push('confirmar NIT');
  if (!c.tipo) falta.push('tipo');
  if (!c.responsable) falta.push('responsable');
  if (!c.municipios.length) falta.push('municipios');
  for (const p in PREGUNTAS) if (c[p] === null) falta.push(PREGUNTAS[p]);
  if (!c.iva) falta.push('IVA');
  return falta;
}

function datosFicticios() {
  const ana = nuevoId(), luis = nuevoId();
  const cliente = (nombre, nit, extra) => ({ id: nuevoId(), nombre, nit, nitConfirmado: true, tipo: 'juridica', responsable: ana, municipios: ['Bogotá D.C.'], granContribuyente: false, regimenSimple: false, agenteRetencion: true, tieneEmpleados: true, iva: 'bimestral', ...extra });
  return { ...vacio(),
    firma: { nombre: 'Firma Ficticia S.A.S.', nit: '900000000', ciudad: 'Bogotá D.C.', correo: 'firma@example.com' },
    equipo: [
      { id: ana, nombre: 'Ana Ejemplo', rol: 'Contador', correo: 'ana@example.com' },
      { id: luis, nombre: 'Luis Prueba', rol: 'Auxiliar contable', correo: 'luis@example.com' }],
    clientes: [
      cliente('Comercial Inventada S.A.S.', '900000001', { municipios: ['Bogotá D.C.', 'Chía (Cundinamarca)'] }),
      cliente('Servicios de Prueba Ltda.', '900000015', { responsable: luis, iva: 'cuatrimestral' }),
      cliente('Industrias Demo S.A.', '900000090', { granContribuyente: true, municipios: ['Medellín (Antioquia)'] }),
      cliente('Persona Imaginaria', '12345', { tipo: 'natural', responsable: null, agenteRetencion: null, tieneEmpleados: null, iva: null, municipios: [] })],
  };
}

/* ---------- Pantalla ---------- */

let estado = vacio();
let personaEditada = null;
let clienteEditado = null;
let municipiosForm = [];

const $ = s => document.querySelector(s);
const formFirma = $('#form-firma'), formEquipo = $('#form-equipo'), formCliente = $('#form-cliente'), formLista = $('#form-lista');

// Crea elementos con texto plano. Así ningún dato escrito se ejecuta como código.
function crear(etiqueta, propiedades = {}, ...hijos) {
  const e = Object.assign(document.createElement(etiqueta), propiedades);
  e.append(...hijos);
  return e;
}

function avisar(texto, esError = false) {
  const m = $('#mensaje');
  m.textContent = texto;
  m.classList.toggle('error', esError);
  if (texto) m.scrollIntoView({ block: 'nearest' });
}

// Guarda primero y actualiza la pantalla después. Si falla el guardado, nada cambia.
function guardar(nuevo) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevo));
  } catch {
    avisar('No se pudo guardar. El navegador bloqueó el almacenamiento o no tiene espacio.', true);
    return false;
  }
  estado = nuevo;
  pintar();
  return true;
}

function cargar() {
  let guardado = null;
  try {
    guardado = localStorage.getItem(CLAVE);
    estado = guardado ? validarDatos(JSON.parse(guardado)) : vacio();
  } catch {
    estado = vacio();
    if (guardado === null) return avisar('Este navegador no permite guardar datos. Revisa si estás en modo privado.', true);
    try { localStorage.setItem(`${CLAVE}-copia`, guardado); } catch { /* sin espacio para la copia */ }
    avisar('Los datos guardados están dañados y no se pudieron abrir. Importa tu último respaldo.', true);
  }
}

function irA(paso) {
  for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== `paso-${paso}`;
  for (const b of document.querySelectorAll('[data-paso]')) {
    if (b.dataset.paso === paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  }
  avisar('');
  $(`#paso-${paso} h2`).focus({ preventScroll: true });
  scrollTo(0, 0);
}

function elegirModo(modo) {
  formCliente.hidden = modo !== 'uno';
  formLista.hidden = modo !== 'lista';
  for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', b.dataset.modo === modo);
}

function mostrarNit(form, mostrarVacio = false) {
  const campo = form.nit;
  const ayuda = $(`#${campo.id}-ayuda`);
  const texto = campo.value.trim();
  const r = texto || mostrarVacio ? revisarNit(texto, form.tipo?.value || null) : null;
  ayuda.className = `ayuda${r?.error ? ' error' : r?.aviso ? ' alerta' : ''}`;
  campo.setAttribute('aria-invalid', Boolean(r?.error));
  ayuda.textContent = !r ? 'Si lo tienes con dígito de verificación, sepáralo con guion. Nosotros lo quitamos.'
    : r.error || `Se guarda ${r.nit}. Dígito de verificación calculado: ${r.dv}. Compáralo con el RUT. ${r.aviso}`.trim();
  return r;
}

function pintarFirma() {
  for (const n of ['nombre', 'nit', 'ciudad', 'correo']) formFirma[n].value = estado.firma?.[n] || '';
  mostrarNit(formFirma);
}

function botones(nombre, editar, eliminar) {
  return crear('div', { className: 'botones' },
    crear('button', { type: 'button', onclick: editar, ariaLabel: `Editar ${nombre}` }, 'Editar'),
    crear('button', { type: 'button', className: 'peligro', onclick: eliminar, ariaLabel: `Eliminar ${nombre}` }, 'Eliminar'));
}

function pintar() {
  $('#nombre-firma').textContent = estado.firma?.nombre || '';
  $('#total-equipo').textContent = estado.equipo.length ? `(${estado.equipo.length})` : '';
  $('#total-clientes').textContent = estado.clientes.length ? `(${estado.clientes.length})` : '';
  $('#ultimo-respaldo').textContent = 'Último respaldo: ' + (estado.ultimoRespaldo ? new Date(estado.ultimoRespaldo).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : 'ninguno') + '.';

  for (const lista of [formCliente.responsable, formLista.responsable]) {
    const elegido = lista.value;
    lista.replaceChildren(crear('option', { value: '' }, estado.equipo.length ? 'Sin asignar' : 'Sin asignar. Registra primero el equipo'),
      ...estado.equipo.map(p => crear('option', { value: p.id }, `${p.nombre} (${p.rol})`)));
    lista.value = estado.equipo.some(p => p.id === elegido) ? elegido : '';
  }

  $('#lista-equipo').replaceChildren(...(estado.equipo.length ? estado.equipo.map(p => crear('li', {},
    crear('div', { className: 'datos' }, crear('strong', {}, p.nombre), crear('p', {}, `${p.rol} · ${p.correo}`)),
    botones(p.nombre, () => editarPersona(p), () => eliminarPersona(p)))) : [crear('li', { className: 'vacio' }, 'Aún no hay personas registradas.')]));

  const personas = new Map(estado.equipo.map(p => [p.id, p.nombre]));
  $('#lista-clientes').replaceChildren(...(estado.clientes.length ? estado.clientes.map(c => {
    const falta = faltantes(c);
    const perfil = [TIPOS[c.tipo], IVA[c.iva], c.granContribuyente && 'Gran contribuyente', c.regimenSimple && 'Régimen Simple', c.agenteRetencion && 'Agente de retención', c.tieneEmpleados && 'Con empleados'].filter(Boolean);
    const datos = crear('div', { className: 'datos' }, crear('strong', {}, c.nombre),
      crear('p', {}, `NIT ${c.nit} · Responsable: ${personas.get(c.responsable) || 'sin asignar'}`));
    if (perfil.length) datos.append(crear('p', {}, perfil.join(' · ')));
    if (c.municipios.length) datos.append(crear('p', {}, `Municipios: ${c.municipios.join(', ')}`));
    datos.append(crear('p', { className: falta.length ? 'falta' : '' }, falta.length ? `Falta: ${falta.join(', ')}` : 'Perfil completo'));
    return crear('li', {}, datos, botones(c.nombre, () => editarCliente(c), () => eliminarCliente(c)));
  }) : [crear('li', { className: 'vacio' }, 'Aún no hay clientes registrados.')]));
}

/* ---------- Firma ---------- */

const valor = (form, campo) => form[campo].value.replace(/\s+/g, ' ').trim();

// Los espacios solos no cuentan como respuesta.
function camposLlenos(form, campos) {
  const falta = campos.find(c => !valor(form, c));
  if (!falta) return true;
  avisar('Completa los campos obligatorios.', true);
  form[falta].focus();
  return false;
}

// Devuelve el NIT revisado, o null si hay que corregirlo.
function nitDelFormulario(form) {
  const r = mostrarNit(form, true);
  if (r.error) { avisar(r.error, true); form.nit.focus(); return null; }
  if (r.aviso && !confirm(`${r.aviso}\n\n¿El NIT ${r.nit} está sin dígito de verificación?`)) { form.nit.focus(); return null; }
  return r.nit;
}

formFirma.addEventListener('submit', e => {
  e.preventDefault();
  if (!camposLlenos(formFirma, ['nombre', 'ciudad'])) return;
  const nit = nitDelFormulario(formFirma);
  if (!nit) return;
  const firma = { nombre: valor(formFirma, 'nombre'), nit, ciudad: nombreMunicipio(formFirma.ciudad.value), correo: valor(formFirma, 'correo') };
  if (guardar({ ...estado, firma })) { pintarFirma(); irA('equipo'); avisar('Firma guardada.'); }
});

/* ---------- Equipo ---------- */

function limpiarPersona() {
  personaEditada = null;
  formEquipo.reset();
  $('#titulo-equipo').textContent = 'Agregar persona';
  $('#cancelar-equipo').hidden = true;
}

function editarPersona(p) {
  personaEditada = p.id;
  for (const n of ['nombre', 'rol', 'correo']) formEquipo[n].value = p[n];
  $('#titulo-equipo').textContent = `Editar a ${p.nombre}`;
  $('#cancelar-equipo').hidden = false;
  formEquipo.scrollIntoView();
  formEquipo.nombre.focus({ preventScroll: true });
}

function eliminarPersona(p) {
  const total = estado.clientes.filter(c => c.responsable === p.id).length;
  if (!confirm(`¿Eliminar a ${p.nombre}?${total ? ` Clientes que quedan sin responsable: ${total}.` : ''}`)) return;
  if (guardar({ ...estado, equipo: estado.equipo.filter(x => x.id !== p.id), clientes: estado.clientes.map(c => (c.responsable === p.id ? { ...c, responsable: null } : c)) })) {
    if (personaEditada === p.id) limpiarPersona();
    avisar('Persona eliminada.');
  }
}

// Reemplaza el registro si existe. Si no, lo agrega.
const poner = (lista, x) => (lista.some(y => y.id === x.id) ? lista.map(y => (y.id === x.id ? x : y)) : [...lista, x]);

formEquipo.addEventListener('submit', e => {
  e.preventDefault();
  if (!camposLlenos(formEquipo, ['nombre', 'rol'])) return;
  const persona = { id: personaEditada || nuevoId(), nombre: valor(formEquipo, 'nombre'), rol: valor(formEquipo, 'rol'), correo: valor(formEquipo, 'correo') };
  if (estado.equipo.some(p => p.id !== persona.id && p.correo.toLowerCase() === persona.correo.toLowerCase())) return avisar('Ya hay una persona con ese correo.', true);
  if (guardar({ ...estado, equipo: poner(estado.equipo, persona) })) { limpiarPersona(); avisar(`${persona.nombre} quedó en el equipo.`); }
});
$('#cancelar-equipo').addEventListener('click', limpiarPersona);

/* ---------- Clientes ---------- */

function pintarMunicipios() {
  $('#municipios-elegidos').replaceChildren(...municipiosForm.map(m => crear('li', {}, m,
    crear('button', { type: 'button', ariaLabel: `Quitar ${m}`, onclick: () => { municipiosForm = municipiosForm.filter(x => x !== m); pintarMunicipios(); } }, '×'))));
}

function agregarMunicipio() {
  sumarMunicipio(municipiosForm, $('#municipio').value);
  $('#municipio').value = '';
  pintarMunicipios();
}

function limpiarCliente() {
  clienteEditado = null;
  municipiosForm = [];
  formCliente.reset();
  $('#titulo-cliente').textContent = 'Agregar cliente';
  $('#cancelar-cliente').hidden = true;
  pintarMunicipios();
  mostrarNit(formCliente);
}

function editarCliente(c) {
  elegirModo('uno');
  limpiarCliente();
  clienteEditado = c.id;
  municipiosForm = [...c.municipios];
  formCliente.nombre.value = c.nombre;
  formCliente.nit.value = c.nit;
  formCliente.tipo.value = c.tipo || '';
  formCliente.iva.value = c.iva || '';
  formCliente.responsable.value = c.responsable || '';
  for (const p in PREGUNTAS) formCliente[p].value = c[p] === null ? '' : c[p] ? 'si' : 'no';
  $('#titulo-cliente').textContent = `Editar ${c.nombre}`;
  $('#cancelar-cliente').hidden = false;
  pintarMunicipios();
  mostrarNit(formCliente);
  formCliente.scrollIntoView();
  formCliente.nombre.focus({ preventScroll: true });
}

function eliminarCliente(c) {
  if (!confirm(`¿Eliminar a ${c.nombre}?`)) return;
  if (guardar({ ...estado, clientes: estado.clientes.filter(x => x.id !== c.id) })) {
    if (clienteEditado === c.id) limpiarCliente();
    avisar('Cliente eliminado.');
  }
}

formCliente.addEventListener('submit', e => {
  e.preventDefault();
  if (!camposLlenos(formCliente, ['nombre'])) return;
  const nit = nitDelFormulario(formCliente);
  if (!nit) return;
  const repetido = estado.clientes.find(c => c.nit === nit && c.id !== clienteEditado);
  if (repetido) return avisar(`Ese NIT ya está registrado: ${repetido.nombre}.`, true);
  agregarMunicipio();
  const f = formCliente;
  const cliente = { id: clienteEditado || nuevoId(), nombre: valor(f, 'nombre'), nit, nitConfirmado: true, tipo: f.tipo.value || null, responsable: f.responsable.value || null, municipios: municipiosForm, iva: f.iva.value || null };
  for (const p in PREGUNTAS) cliente[p] = f[p].value ? f[p].value === 'si' : null;
  if (guardar({ ...estado, clientes: poner(estado.clientes, cliente) })) {
    limpiarCliente();
    const falta = faltantes(cliente);
    avisar(`${cliente.nombre} guardado.${falta.length ? ` Falta: ${falta.join(', ')}.` : ''}`);
  }
});
$('#cancelar-cliente').addEventListener('click', limpiarCliente);
$('#agregar-municipio').addEventListener('click', () => { agregarMunicipio(); $('#municipio').focus(); });
$('#municipio').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); agregarMunicipio(); } });
for (const f of [formFirma, formCliente]) f.nit.addEventListener('input', () => mostrarNit(f));
for (const r of formCliente.tipo) r.addEventListener('change', () => mostrarNit(formCliente));

const limpiarVista = () => $('#vista-previa').replaceChildren();
formLista.texto.addEventListener('input', limpiarVista);

formLista.addEventListener('submit', e => {
  e.preventDefault();
  avisar('');
  const filas = leerLista(formLista.texto.value, estado.clientes);
  const buenas = filas.filter(f => !f.error);
  const vista = $('#vista-previa');
  vista.replaceChildren(crear('h4', {}, `Listos: ${buenas.length}. Con problema: ${filas.length - buenas.length}.`),
    crear('ul', { className: 'lista' }, ...filas.map(f => crear('li', {}, crear('div', { className: 'datos' },
      crear('strong', {}, f.nombre),
      f.error ? crear('p', { className: 'malo' }, `No se agrega. ${f.error}`) : crear('p', {}, `NIT ${f.nit} · Dígito de verificación calculado: ${f.dv}`),
      ...(!f.error && f.aviso ? [crear('p', { className: 'falta' }, f.aviso)] : []))))));
  if (buenas.length) vista.append(crear('div', { className: 'acciones' }, crear('button', { type: 'button', className: 'principal', onclick: agregarLista }, `Agregar clientes (${buenas.length})`)));
});

function agregarLista() {
  // Se lee otra vez por si los clientes cambiaron después de revisar.
  const filas = leerLista(formLista.texto.value, estado.clientes);
  const nuevos = filas.filter(f => !f.error).map(f => ({ id: nuevoId(), nombre: f.nombre, nit: f.nit, nitConfirmado: false, tipo: null, responsable: formLista.responsable.value || null, municipios: [], iva: null, ...Object.fromEntries(Object.keys(PREGUNTAS).map(p => [p, null])) }));
  if (!guardar({ ...estado, clientes: [...estado.clientes, ...nuevos] })) return;
  // Las líneas con problema se quedan en el cuadro para corregirlas.
  formLista.texto.value = filas.filter(f => f.error).map(f => f.linea).join('\n');
  limpiarVista();
  const fuera = filas.length - nuevos.length;
  avisar(`Clientes agregados: ${nuevos.length}.${fuera ? ` No agregados: ${fuera}. Siguen en el cuadro para que los corrijas.` : ''} Usa "Editar" para completar cada perfil.`);
}

/* ---------- Respaldo ---------- */

function reemplazarTodo(nuevo) {
  if (!guardar(nuevo)) return false;
  limpiarPersona();
  limpiarCliente();
  formLista.reset();
  limpiarVista();
  pintarFirma();
  return true;
}

$('#exportar').addEventListener('click', () => {
  const ahora = new Date();
  if (!guardar({ ...estado, ultimoRespaldo: ahora.toISOString() })) return;
  const dos = n => String(n).padStart(2, '0');
  const url = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
  const enlace = crear('a', { href: url, download: `respaldo-vencimientos-${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}.json` });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  avisar('Respaldo generado. Revisa tu carpeta de descargas.');
});

$('#importar').addEventListener('change', async e => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  try {
    let leido;
    try { leido = JSON.parse(await archivo.text()); } catch { throw new Error('El archivo no se puede leer. Usa el .json que descargaste aquí.'); }
    const nuevo = validarDatos(leido);
    const pregunta = `El archivo trae ${nuevo.clientes.length} clientes y ${nuevo.equipo.length} personas.\nReemplaza los ${estado.clientes.length} clientes y ${estado.equipo.length} personas de este navegador.\n\n¿Continuar?`;
    if (confirm(pregunta) && reemplazarTodo(nuevo)) avisar('Respaldo importado.');
  } catch (error) {
    avisar(`No se importó nada. ${error.message}`, true);
  } finally {
    e.target.value = '';
  }
});

$('#cargar-ejemplo').addEventListener('click', () => {
  if (estado.firma || estado.equipo.length || estado.clientes.length) return avisar('Ya hay datos registrados. Descarga un respaldo y borra todo antes de cargar la prueba.', true);
  if (reemplazarTodo(datosFicticios())) avisar('Datos ficticios cargados.');
});

$('#borrar-todo').addEventListener('click', () => {
  if (confirm('Se borran la firma, el equipo y todos los clientes de este navegador. No se puede deshacer.\n\n¿Borrar todo?') && reemplazarTodo(vacio())) avisar('Datos borrados.');
});

/* ---------- Inicio ---------- */

for (const b of document.querySelectorAll('[data-paso], [data-ir]')) b.addEventListener('click', () => irA(b.dataset.paso || b.dataset.ir));
for (const b of document.querySelectorAll('[data-modo]')) b.addEventListener('click', () => elegirModo(b.dataset.modo));
$('#lista-municipios').append(...MUNICIPIOS.map(m => crear('option', { value: m })));

// Si la herramienta está abierta en otra pestaña, toma los cambios de allá.
addEventListener('storage', e => { if (e.key === CLAVE || e.key === null) { cargar(); pintar(); } });

irA('firma');
cargar();
pintar();
pintarFirma();
mostrarNit(formCliente);
