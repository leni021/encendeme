// Iconos propios, trazo de 2 px en una grilla de 24.
const TRAZOS = {
  flecha: 'M5 12h14M13 6l6 6-6 6',
  volver: 'M19 12H5M11 6l-6 6 6 6',
  cerrar: 'M6 6l12 12M18 6L6 18',
  abajo: 'M6 9l6 6 6-6',
  mas: 'M12 5v14M5 12h14',
  ayuda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.4-1.3 1-1.3 2M12 17h.01',
  recargar: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6',
  copiar:
    'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1ZM16 6V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1',
  compartir: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7',
  bajar: 'M12 4v11M7.5 10.5 12 15l4.500-4.500M5 20h14',
  charla: 'M4 20l1.300-4A8 8 0 1 1 8.500 19L4 20Z',
  campana: 'M6 16V11a6 6 0 1 1 12 0v5l1.500 2h-15L6 16ZM10 21h4',
  llave: 'M14.500 14a5 5 0 1 0-4.600-3L4 17v3h3v-2h2v-2h2l1.200-1.200c.7.200 1.500.200 2.300.200ZM15.500 8.500h.01',
  basura: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  pincel: 'M14 4l6 6-8.500 8.500a3 3 0 0 1-2.100.900H5v-4.400c0-.8.300-1.600.900-2.100L14 4ZM12 6l6 6',
  camara:
    'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4ZM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM16.800 7.200h.01',
  codigo: 'M8.500 7 3.500 12l5 5M15.500 7l5 5-5 5M13.500 4.500l-3 15',
  pluma: 'M5 19c1-8 6-13 14-14-1 8-6 12-11 12M5 19l7-7',
  globo:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.500 12h17M12 3c2.500 2.500 3.600 5.500 3.600 9s-1.100 6.500-3.600 9c-2.500-2.500-3.600-5.500-3.600-9S9.500 5.500 12 3Z',
  casa: 'M4 11 12 4l8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20',
  letra: 'M5 19 11 5h2l6 14M7.500 14h9',
  patita:
    'M12 12.500c-2.600 0-4.800 2.300-4.800 4.600 0 1.500 1.200 2.400 2.500 2.200.9-.1 1.500-.4 2.300-.4s1.400.3 2.300.4c1.300.2 2.500-.7 2.500-2.200 0-2.300-2.200-4.600-4.800-4.600ZM5.300 10.500h.01M9.300 6.800h.01M14.700 6.800h.01M18.700 10.500h.01',
  luna: 'M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10Z',
  dado: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01',
  chispa: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  cohete: 'M12 3l3.500 4.500V14h-7V7.500L12 3ZM12 14v7M8.500 10.500h7'
};
function icono(nombre, t = 22) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 24 24',
    width: t,
    height: t,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    class: 'ico'
  }))
    s.setAttribute(k, v);
  p.setAttribute('d', TRAZOS[nombre]);
  s.append(p);
  return s;
}
