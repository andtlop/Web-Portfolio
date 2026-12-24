/* ====== ASIGNATURAS Y APUNTES DE ASIR ======
   De aquí salen el menú del planeta, la portada y el índice de apuntes.

   Para publicar un tema nuevo:
     1. Copia apuntes/_plantilla.html con otro nombre, por ejemplo samba.html, y escríbelo.
     2. Busca aquí su asignatura y añádele una línea con t, url y d. Si el tema ya sale como pendiente, ponle url.
   Está explicado entero en COMO-HACER-APUNTES.md, que también sirve para dárselo a una IA.

   Asignatura: id        el mismo que se pone en data-asignatura de la página. Da el color (assets/base.css)
               curso     2 o 1
               corto     siglas
               nombre    nombre completo
               planeta   oceano, red, gigante, escudo, anillos, maquina, datos, base o senal
               temas     la lista. Si está vacía, la asignatura sale como «En preparación»
   Tema:       t         título
               url       archivo dentro de apuntes/. Sin url sale en gris, como pendiente
               d         una frase con lo que se aprende (opcional)
               f         fecha AAAA-MM-DD (opcional)
   ================================================== */
window.APUNTES = [
  /* ---------- Segundo ---------- */
  {
    id: 'aso', curso: 2, corto: 'ASO', nombre: 'Administración de sistemas operativos', planeta: 'oceano', temas: [
      { t: 'Shell script en Bash', url: 'bash.html', d: 'Variables, condiciones, bucles, arrays y funciones, con 60 ejercicios resueltos. Ocho de ellos son scripts completos.' },
      { t: 'PowerShell', url: 'powershell.html', d: 'Cmdlets, objetos, tuberías, parámetros, bucles y funciones, con las seis prácticas resueltas.' },
      { t: 'Integrity en PowerShell', url: 'powershell-integrity.html', d: 'Un script que avisa de los ficheros nuevos o cambiados comparando su hash, paso a paso y al lado del de Bash.' },
      { t: 'Tareas programadas', url: 'tareas-programadas.html', d: 'cron, anacron y las tareas de PowerShell, con la práctica y las preguntas de examen resueltas.' },
      { t: 'SSH y acceso remoto', url: 'ssh.html', d: 'Claves, configuración, túneles y SSH en Windows, con un simulador de terminales para practicar los comandos.' },
      { t: 'Procesos y servicios', url: 'procesos-y-servicios.html', d: 'Registros, procesos, señales y systemd, y cómo se hace lo mismo en Windows.' },
      { t: 'Carpetas compartidas con Samba y NFS' },
      { t: 'Proxmox' }
    ]
  },
  {
    id: 'sri', curso: 2, corto: 'SRI', nombre: 'Servicios de red e Internet', planeta: 'anillos', temas: [
      { t: 'Apache en Debian', url: 'apache.html', d: 'Cómo funciona HTTP, control de acceso, servidores virtuales y HTTPS, con las tareas resueltas.' },
      { t: 'IIS en Windows Server', url: 'iis.html', d: 'El servidor web de Windows: sitios, restricciones, autenticación y HTTPS, comparado con Apache.' },
      { t: 'Subnetting con VLSM', url: 'subnetting-ipv4.html', d: 'Repartir una red en subredes de distinto tamaño, paso a paso y con las tareas resueltas.' },
      { t: 'DHCP en Debian y Windows Server', url: 'dhcp.html', d: 'Ámbitos, reservas, balanceo de carga y alta disponibilidad, con las tareas de los dos sistemas.' },
      { t: 'FTP con vsftpd y FileZilla Server', url: 'ftp.html', d: 'Modo activo y pasivo, usuarios enjaulados y FTPS, con la práctica paso a paso y un test.' },
      { t: 'DNS, guía rápida', url: 'dns-chuleta.html', d: 'La teoría justa, los comandos y los pasos para montar el servidor, en una sola página.' },
      { t: 'DNS con BIND9', url: 'dns-examen.html', d: 'Registros, resolución y zonas, con cinco tareas resueltas y un entrenador para la parte práctica.' },
      { t: 'Correo electrónico', url: 'correo.html', d: 'El camino de un mensaje, los protocolos con sus puertos y cómo se frena el spam.' }
    ]
  },
  {
    id: 'sad', curso: 2, corto: 'SAD', nombre: 'Seguridad y alta disponibilidad', planeta: 'escudo', temas: [
      { t: 'Seguridad, de RA1 a RA4', url: 'seguridad-ra1-ra4.html', d: 'Seguridad de la información, seguridad activa, acceso remoto y cortafuegos, resumidos y con ejercicios de cada tema.' }
    ]
  },
  {
    id: 'iaw', curso: 2, corto: 'IAW', nombre: 'Implantación de aplicaciones web', planeta: 'gigante', temas: [
      { t: 'Aplicaciones web', url: 'aplicaciones-web.html', d: 'Qué trabaja en el navegador, qué en el servidor y cómo se llama cada cosa. Es corto.' },
      { t: 'Docker', url: 'docker.html', d: 'Apache con PHP, MySQL y phpMyAdmin en contenedores, con una sola orden.' },
      { t: 'PHP para el examen', url: 'php-examen.html', d: 'PHP y PHP con MySQL por bloques, con ejercicios que se corrigen solos y un simulacro.' },
      { t: 'Tareas de PHP resueltas', url: 'php-tareas.html', d: 'Los 39 ejercicios de clase con su código, lo que sale al ejecutarlos y cómo funcionan.' }
    ]
  },
  {
    id: 'sgbd', curso: 2, corto: 'ASGBD', nombre: 'Administración de bases de datos', planeta: 'base', temas: [
      { t: 'Automatización en MariaDB', url: 'sgbd-ut3.html', d: 'Procedimientos, funciones, triggers y eventos, con los ejercicios que más importan resueltos y probados.' },
      { t: 'MariaDB a fondo', url: 'sgbd-ut3-material.html', d: 'SQL desde cero y los cuatro boletines resueltos, para leerlo de principio a fin.' },
      { t: 'Instalación y configuración de MariaDB' },
      { t: 'Vistas, usuarios y permisos' }
    ]
  },
  {
    id: 'iot', curso: 2, corto: 'IoT', nombre: 'Internet de las cosas', planeta: 'red', temas: [
      { t: 'Internet de las cosas', url: 'internet-de-las-cosas.html', d: 'Qué es, sus tres capas, los sensores y los actuadores, y dónde se procesan los datos.' },
      { t: 'MicroPython con el ESP32', url: 'micropython.html', d: 'LED, pulsadores, sensor de temperatura, pantalla OLED y servomotor en Wokwi, con los proyectos resueltos.' },
      { t: 'Wi-Fi y MQTT con el ESP32', url: 'wifi-mqtt.html', d: 'Conectarlo a la red, enviar datos y recibir órdenes desde fuera, con los proyectos de clase.' }
    ]
  },

  /* ---------- Primero. Todavía sin temas: comparten planeta con la asignatura de segundo que las continúa ---------- */
  { id: 'iso', curso: 1, corto: 'ISO', nombre: 'Implantación de sistemas operativos', planeta: 'oceano', temas: [] },
  { id: 'par', curso: 1, corto: 'PAR', nombre: 'Planificación y administración de redes', planeta: 'red', temas: [] },
  { id: 'gbd', curso: 1, corto: 'GBD', nombre: 'Gestión de bases de datos', planeta: 'base', temas: [] },
  { id: 'lm', curso: 1, corto: 'LM', nombre: 'Lenguajes de marcas', planeta: 'gigante', temas: [] },
  { id: 'fh', curso: 1, corto: 'FH', nombre: 'Fundamentos de hardware', planeta: 'maquina', temas: [] }
];
