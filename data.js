/*
 * Configuración de EnoRegalo · Enodifusion
 * Todos los textos y precios que se muestran en la interfaz salen de aquí.
 */
window.ENOREGALO_DATA = {
  negocio: {
    nombre: 'Enodifusion',
    web: 'https://www.enodifusion.com',
    // Mientras desarrollamos usamos el correo de pruebas.
    // Antes de publicar: 'enodifusion@gmail.com'
    email: 'candodelacuadra@gmail.com',
    // Número con prefijo de país, sin espacios ni símbolos. Ejemplo: '34600111222'
    // Si está vacío, la opción de WhatsApp se desactiva.
    whatsapp: '34600255567',
    condiciones: 'https://www.enodifusion.com/condiciones-bono-regalo/',
    privacidad: 'https://www.enodifusion.com/politica-privacidad/'
  },

  catas: [
    {
      id: 'caracter',
      nombre: 'Cata Carácter',
      precio: 20, // € por persona · precio orientativo
      minPersonas: 1,
      emoji: '🍷',
      color: '#7b2d3b',
      descripcion: 'Cinco vinos representativos de nuestra región.',
      incluye: [
        '5 vinos de calidad de diferentes características',
        'Tapa gourmet de quesos y patés',
        'Cata de aceite AOVE de los Montes de Toledo'
      ]
    },
    {
      id: 'caracter-plus',
      nombre: 'Cata Carácter Plus',
      precio: 24,
      minPersonas: 1,
      emoji: '🥂',
      color: '#5a1f2d',
      descripcion: 'Cinco vinos de la región con tapa de caza.',
      incluye: [
        '5 vinos de calidad representativos de nuestra región',
        'Tapa de quesos y patés',
        'Tapa de embutidos de ciervo o jabalí de los Montes de Toledo',
        'Cata de aceite AOVE de los Montes de Toledo'
      ]
    },
    {
      id: 'top',
      nombre: 'Cata Top',
      precio: 30,
      minPersonas: 2,
      emoji: '🍇',
      color: '#3c2a1e',
      descripcion: 'Cinco vinos superiores de cinco bodegas.',
      incluye: [
        '5 vinos superiores de cinco bodegas',
        'Tapa de quesos, patés y embutidos de caza',
        'Cata de aceite AOVE'
      ]
    }
  ]
};
