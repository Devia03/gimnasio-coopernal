/* ARCHIVO GENERADO por tools/build-seed.js a partir de data/datos.json. No editar a mano. */
window.GYM_SEED = {
  "version": 3,
  "config": {
    "nombreGimnasio": "Gym Coopernal",
    "moneda": "COP",
    "diasRetracto": 5,
    "diasPorVencer": 7,
    "metodosPagoEnLinea": [
      "Tarjeta débito/crédito",
      "PSE",
      "Nequi",
      "Daviplata"
    ],
    "sesionMinutos": 60,
    "recuperacionMinutos": 15,
    "codigoAccesoMinutos": 5,
    "maxIntentosLogin": 5,
    "bloqueoLoginSegundos": 60,
    "credencialesDemo": [
      {
        "rolId": "administrador",
        "etiqueta": "Administrador",
        "identificador": "admin@coopernal.demo",
        "contrasena": "Admin123*"
      },
      {
        "rolId": "personal",
        "etiqueta": "Personal / Recepción",
        "identificador": "recepcion@coopernal.demo",
        "contrasena": "Recepcion123*"
      },
      {
        "rolId": "cliente",
        "etiqueta": "Cliente",
        "identificador": "cliente@coopernal.demo",
        "contrasena": "Cliente123*"
      }
    ],
    "metodosPagoRecepcion": [
      "Efectivo",
      "Tarjeta (datáfono)",
      "Nequi",
      "Transferencia"
    ],
    "stockMinimo": 3
  },
  "roles": [
    {
      "id": "administrador",
      "nombre": "Administrador",
      "descripcion": "Control total del sistema, incluidos roles y configuración.",
      "permisos": [
        "*"
      ],
      "rutaInicio": "app.html#/inicio"
    },
    {
      "id": "personal",
      "nombre": "Personal / Recepción",
      "descripcion": "Atiende ingreso y cobros y opera inventario, calendario y zona húmeda.",
      "permisos": [
        "dashboard.leer",
        "usuarios.leer",
        "usuarios.crear",
        "usuarios.editar",
        "membresias.leer",
        "membresias.crear",
        "membresias.editar",
        "pagos.leer",
        "pagos.crear",
        "acceso.*",
        "inventario.leer",
        "inventario.crear",
        "inventario.editar",
        "calendario.leer",
        "calendario.crear",
        "calendario.editar",
        "zonahumeda.leer",
        "zonahumeda.crear",
        "zonahumeda.editar",
        "proteinas.leer",
        "planes.leer",
        "clases.leer",
        "inscripciones.crear",
        "perfil.leer",
        "perfil.editar",
        "actividad.leer",
        "inscripciones.cancelar",
        "membresias.cancelar"
      ],
      "rutaInicio": "app.html#/acceso"
    },
    {
      "id": "cliente",
      "nombre": "Cliente",
      "descripcion": "Portal de solo lectura: su membresía, pagos y clases.",
      "permisos": [
        "perfil.leer",
        "perfil.editar",
        "membresia.leer.propia",
        "pagos.leer.propios",
        "clases.leer",
        "inscripciones.crear.propia",
        "inscripciones.cancelar.propia",
        "proteinas.leer",
        "planes.leer",
        "membresia.comprar.propia",
        "membresia.cancelar.propia",
        "notificaciones.leer.propias",
        "actividad.leer.propia"
      ],
      "rutaInicio": "app.html#/mi-membresia"
    }
  ],
  "planes": [
    {
      "id": "pln_dia",
      "nombre": "Pase diario",
      "duracionDias": 1,
      "precio": 12000,
      "descripcion": "Acceso por un día a la zona de máquinas y pesas.",
      "beneficios": [
        "Zona de máquinas",
        "Zona de pesas libres"
      ],
      "condiciones": [
        "Válido solo el día de la compra.",
        "No incluye clases grupales ni zona húmeda.",
        "No admite cancelación ni reembolso."
      ],
      "clasesGrupales": false,
      "cancelable": false
    },
    {
      "id": "pln_mensual",
      "nombre": "Mensual",
      "duracionDias": 30,
      "precio": 80000,
      "descripcion": "Acceso ilimitado durante 30 días.",
      "beneficios": [
        "Acceso ilimitado",
        "Clases grupales",
        "Zona de máquinas y pesas"
      ],
      "condiciones": [
        "30 días calendario desde la fecha de inicio.",
        "Inscripción a clases sujeta a cupo.",
        "Reembolso total si cancelas dentro de los 5 días siguientes a la compra."
      ],
      "clasesGrupales": true,
      "cancelable": true
    },
    {
      "id": "pln_trimestral",
      "nombre": "Trimestral",
      "duracionDias": 90,
      "precio": 210000,
      "descripcion": "Tres meses con precio preferencial.",
      "beneficios": [
        "Acceso ilimitado",
        "Clases grupales",
        "Zona húmeda"
      ],
      "condiciones": [
        "90 días calendario desde la fecha de inicio.",
        "Zona húmeda en horario de 6:00 a 21:00.",
        "Reembolso total si cancelas dentro de los 5 días siguientes a la compra."
      ],
      "clasesGrupales": true,
      "cancelable": true
    },
    {
      "id": "pln_semestral",
      "nombre": "Semestral",
      "duracionDias": 180,
      "precio": 380000,
      "descripcion": "Seis meses de entrenamiento continuo.",
      "beneficios": [
        "Acceso ilimitado",
        "Clases grupales",
        "Zona húmeda",
        "Valoración física"
      ],
      "condiciones": [
        "180 días calendario desde la fecha de inicio.",
        "Una valoración física al inicio del plan (con cita previa).",
        "Reembolso total si cancelas dentro de los 5 días siguientes a la compra."
      ],
      "clasesGrupales": true,
      "cancelable": true,
      "destacado": true
    },
    {
      "id": "pln_anual",
      "nombre": "Anual",
      "duracionDias": 365,
      "precio": 680000,
      "descripcion": "Un año completo, el mejor precio por mes.",
      "beneficios": [
        "Acceso ilimitado",
        "Clases grupales",
        "Zona húmeda",
        "Valoración física",
        "Invitado por mes"
      ],
      "condiciones": [
        "365 días calendario desde la fecha de inicio.",
        "Un invitado al mes, con registro en recepción.",
        "Reembolso total si cancelas dentro de los 5 días siguientes a la compra."
      ],
      "clasesGrupales": true,
      "cancelable": true
    }
  ],
  "usuarios": [
    {
      "id": "usr_001",
      "nombre": "Carolina Restrepo Mejía",
      "cedula": "1017123401",
      "email": "admin@coopernal.demo",
      "telefono": "3001234501",
      "salt": "sal001coopernal",
      "contrasenaHash": "729bc55bedf0a5e346b0c5334f29c8dbe212e9e8c566c387b99dc14880894f15",
      "fechaRegistro": "2025-10-22",
      "estado": "activo",
      "rolId": "administrador",
      "numeroRecibo": null
    },
    {
      "id": "usr_002",
      "nombre": "Andrés Felipe Ruiz",
      "cedula": "1017123402",
      "email": "recepcion@coopernal.demo",
      "telefono": "3001234502",
      "salt": "sal002coopernal",
      "contrasenaHash": "32dce9a4b9bb5a2bd5b62a2275e95a24ec2c54155db77aad1ccef8487d03dd67",
      "fechaRegistro": "2026-01-30",
      "estado": "activo",
      "rolId": "personal",
      "numeroRecibo": null
    },
    {
      "id": "usr_003",
      "nombre": "Laura Marcela Gómez",
      "cedula": "1017123403",
      "email": "laura.gomez@coopernal.demo",
      "telefono": "3001234503",
      "salt": "sal003coopernal",
      "contrasenaHash": "7bf467938a79385b5b2b71f9fb84ef7f10621d32cfd72e01cb0803464ee57ccc",
      "fechaRegistro": "2026-04-30",
      "estado": "activo",
      "rolId": "personal",
      "numeroRecibo": null
    },
    {
      "id": "usr_004",
      "nombre": "Camila Ortiz Londoño",
      "cedula": "1017123404",
      "email": "cliente@coopernal.demo",
      "telefono": "3001234504",
      "salt": "sal004coopernal",
      "contrasenaHash": "8bb812d9e0e9e25639490517b8c5ce2cc856007fc7a0771a5312508cbcabb816",
      "fechaRegistro": "2026-11-06",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0001"
    },
    {
      "id": "usr_005",
      "nombre": "Sebastián Vélez Arango",
      "cedula": "1017123405",
      "email": "sebastian.velez@coopernal.demo",
      "telefono": "3001234505",
      "salt": "sal005coopernal",
      "contrasenaHash": "476257f8f83b6b85b5cb2ff58b3c404ee289fa978dd42ef575925a6cd733474c",
      "fechaRegistro": "2026-10-30",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0002"
    },
    {
      "id": "usr_006",
      "nombre": "Daniela Cárdenas Ruiz",
      "cedula": "1017123406",
      "email": "daniela.cardenas@coopernal.demo",
      "telefono": "3001234506",
      "salt": "sal006coopernal",
      "contrasenaHash": "186da0216b74708a8df7139c8b08f08e75cf62445bbb7cbe31219e881b0483b2",
      "fechaRegistro": "2026-09-17",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0003"
    },
    {
      "id": "usr_007",
      "nombre": "Mateo Zapata Henao",
      "cedula": "1017123407",
      "email": "mateo.zapata@coopernal.demo",
      "telefono": "3001234507",
      "salt": "sal007coopernal",
      "contrasenaHash": "cbd0c7be5290aefd062cae5a52f93b5ede9579434d782c3133254fb5b85f5441",
      "fechaRegistro": "2026-10-12",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0004"
    },
    {
      "id": "usr_008",
      "nombre": "Valentina Sierra Muñoz",
      "cedula": "1017123408",
      "email": "valentina.sierra@coopernal.demo",
      "telefono": "3001234508",
      "salt": "sal008coopernal",
      "contrasenaHash": "6966ff54874b816edf91568a35c215256b21cb6e210746f49088673922544fdb",
      "fechaRegistro": "2026-11-23",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": null
    },
    {
      "id": "usr_009",
      "nombre": "Jorge Pineda Osorio",
      "cedula": "1017123409",
      "email": "jorge.pineda@coopernal.demo",
      "telefono": "3001234509",
      "salt": "sal009coopernal",
      "contrasenaHash": "85fffccba4e0722c2d0191922692e073a47839e511f9d626e1bcb09b7104171e",
      "fechaRegistro": "2026-07-29",
      "estado": "inactivo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0005"
    },
    {
      "id": "usr_010",
      "nombre": "Juliana Restrepo Díaz",
      "cedula": "1017123410",
      "email": "juliana.restrepo@coopernal.demo",
      "telefono": "3001234510",
      "salt": "sal005coopernal",
      "contrasenaHash": "476257f8f83b6b85b5cb2ff58b3c404ee289fa978dd42ef575925a6cd733474c",
      "fechaRegistro": "2026-06-10",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0006"
    },
    {
      "id": "usr_011",
      "nombre": "Felipe Gómez Arias",
      "cedula": "1017123411",
      "email": "felipe.gomez@coopernal.demo",
      "telefono": "3001234511",
      "salt": "sal005coopernal",
      "contrasenaHash": "476257f8f83b6b85b5cb2ff58b3c404ee289fa978dd42ef575925a6cd733474c",
      "fechaRegistro": "2026-07-05",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0008"
    },
    {
      "id": "usr_012",
      "nombre": "Natalia Muñoz Peña",
      "cedula": "1017123412",
      "email": "natalia.munoz@coopernal.demo",
      "telefono": "3001234512",
      "salt": "sal005coopernal",
      "contrasenaHash": "476257f8f83b6b85b5cb2ff58b3c404ee289fa978dd42ef575925a6cd733474c",
      "fechaRegistro": "2026-11-25",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0010"
    },
    {
      "id": "usr_013",
      "nombre": "Ricardo Henao Vélez",
      "cedula": "1017123413",
      "email": "ricardo.henao@coopernal.demo",
      "telefono": "3001234513",
      "salt": "sal005coopernal",
      "contrasenaHash": "476257f8f83b6b85b5cb2ff58b3c404ee289fa978dd42ef575925a6cd733474c",
      "fechaRegistro": "2026-07-02",
      "estado": "activo",
      "rolId": "cliente",
      "numeroRecibo": "REC-2026-0009"
    }
  ],
  "membresias": [
    {
      "id": "mem_001",
      "usuarioId": "usr_004",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-11-14",
      "fechaFin": "2026-12-14"
    },
    {
      "id": "mem_002",
      "usuarioId": "usr_005",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-10-30",
      "fechaFin": "2026-11-29"
    },
    {
      "id": "mem_003",
      "usuarioId": "usr_006",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-10-17",
      "fechaFin": "2026-11-16"
    },
    {
      "id": "mem_004",
      "usuarioId": "usr_007",
      "planId": "pln_trimestral",
      "tipo": "Trimestral",
      "precio": 210000,
      "fechaInicio": "2026-10-27",
      "fechaFin": "2027-01-25"
    },
    {
      "id": "mem_005",
      "usuarioId": "usr_009",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-08-28",
      "fechaFin": "2026-09-27"
    },
    {
      "id": "mem_006",
      "usuarioId": "usr_010",
      "planId": "pln_anual",
      "tipo": "Anual",
      "precio": 680000,
      "fechaInicio": "2026-06-10",
      "fechaFin": "2027-06-10"
    },
    {
      "id": "mem_007",
      "usuarioId": "usr_011",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-07-05",
      "fechaFin": "2026-08-04"
    },
    {
      "id": "mem_008",
      "usuarioId": "usr_011",
      "planId": "pln_semestral",
      "tipo": "Semestral",
      "precio": 380000,
      "fechaInicio": "2026-08-05",
      "fechaFin": "2027-02-01"
    },
    {
      "id": "mem_009",
      "usuarioId": "usr_013",
      "planId": "pln_trimestral",
      "tipo": "Trimestral",
      "precio": 210000,
      "fechaInicio": "2026-07-02",
      "fechaFin": "2026-09-30"
    },
    {
      "id": "mem_010",
      "usuarioId": "usr_012",
      "planId": "pln_mensual",
      "tipo": "Mensual",
      "precio": 80000,
      "fechaInicio": "2026-11-25",
      "fechaFin": "2026-12-25"
    }
  ],
  "pagos": [
    {
      "id": "pag_001",
      "usuarioId": "usr_004",
      "membresiaId": "mem_001",
      "metodoPago": "Efectivo",
      "monto": 80000,
      "fechaPago": "2026-11-14",
      "numeroRecibo": "REC-2026-0001"
    },
    {
      "id": "pag_002",
      "usuarioId": "usr_005",
      "membresiaId": "mem_002",
      "metodoPago": "Nequi",
      "monto": 80000,
      "fechaPago": "2026-10-30",
      "numeroRecibo": "REC-2026-0002"
    },
    {
      "id": "pag_003",
      "usuarioId": "usr_006",
      "membresiaId": "mem_003",
      "metodoPago": "Tarjeta",
      "monto": 80000,
      "fechaPago": "2026-10-17",
      "numeroRecibo": "REC-2026-0003"
    },
    {
      "id": "pag_004",
      "usuarioId": "usr_007",
      "membresiaId": "mem_004",
      "metodoPago": "Transferencia",
      "monto": 210000,
      "fechaPago": "2026-10-27",
      "numeroRecibo": "REC-2026-0004"
    },
    {
      "id": "pag_005",
      "usuarioId": "usr_009",
      "membresiaId": "mem_005",
      "metodoPago": "Efectivo",
      "monto": 80000,
      "fechaPago": "2026-08-28",
      "numeroRecibo": "REC-2026-0005"
    },
    {
      "id": "pag_006",
      "usuarioId": "usr_010",
      "membresiaId": "mem_006",
      "metodoPago": "Tarjeta (datáfono)",
      "monto": 680000,
      "fechaPago": "2026-06-10",
      "numeroRecibo": "REC-2026-0006",
      "estado": "aprobado",
      "concepto": "Compra plan Anual"
    },
    {
      "id": "pag_007",
      "usuarioId": "usr_011",
      "membresiaId": "mem_007",
      "metodoPago": "Efectivo",
      "monto": 80000,
      "fechaPago": "2026-07-05",
      "numeroRecibo": "REC-2026-0007",
      "estado": "aprobado",
      "concepto": "Compra plan Mensual"
    },
    {
      "id": "pag_008",
      "usuarioId": "usr_011",
      "membresiaId": "mem_008",
      "metodoPago": "Transferencia",
      "monto": 380000,
      "fechaPago": "2026-08-05",
      "numeroRecibo": "REC-2026-0008",
      "estado": "aprobado",
      "concepto": "Renovación plan Semestral"
    },
    {
      "id": "pag_009",
      "usuarioId": "usr_013",
      "membresiaId": "mem_009",
      "metodoPago": "Efectivo",
      "monto": 210000,
      "fechaPago": "2026-07-02",
      "numeroRecibo": "REC-2026-0009",
      "estado": "aprobado",
      "concepto": "Compra plan Trimestral"
    },
    {
      "id": "pag_010",
      "usuarioId": "usr_012",
      "membresiaId": "mem_010",
      "metodoPago": "Nequi",
      "monto": 80000,
      "fechaPago": "2026-11-25",
      "numeroRecibo": "REC-2026-0010",
      "estado": "aprobado",
      "concepto": "Compra plan Mensual"
    }
  ],
  "clases": [
    {
      "id": "cls_001",
      "nombre": "Spinning",
      "horaInicio": "06:00",
      "horaFin": "07:00",
      "cupoMax": 15,
      "adminId": "usr_001"
    },
    {
      "id": "cls_002",
      "nombre": "Yoga",
      "horaInicio": "18:00",
      "horaFin": "19:00",
      "cupoMax": 12,
      "adminId": "usr_001"
    },
    {
      "id": "cls_003",
      "nombre": "Funcional",
      "horaInicio": "19:00",
      "horaFin": "20:00",
      "cupoMax": 10,
      "adminId": "usr_001"
    },
    {
      "id": "cls_004",
      "nombre": "Boxeo recreativo",
      "horaInicio": "20:00",
      "horaFin": "21:00",
      "cupoMax": 8,
      "adminId": "usr_001"
    }
  ],
  "horarios": [
    {
      "id": "hor_001",
      "claseId": "cls_001",
      "dia": "Lunes",
      "horaInicio": "06:00",
      "horaFin": "07:00"
    },
    {
      "id": "hor_002",
      "claseId": "cls_001",
      "dia": "Miércoles",
      "horaInicio": "06:00",
      "horaFin": "07:00"
    },
    {
      "id": "hor_003",
      "claseId": "cls_002",
      "dia": "Martes",
      "horaInicio": "18:00",
      "horaFin": "19:00"
    },
    {
      "id": "hor_004",
      "claseId": "cls_003",
      "dia": "Jueves",
      "horaInicio": "19:00",
      "horaFin": "20:00"
    },
    {
      "id": "hor_005",
      "claseId": "cls_004",
      "dia": "Viernes",
      "horaInicio": "20:00",
      "horaFin": "21:00"
    },
    {
      "id": "hor_006",
      "claseId": "cls_002",
      "dia": "Jueves",
      "horaInicio": "18:00",
      "horaFin": "19:00"
    },
    {
      "id": "hor_007",
      "claseId": "cls_003",
      "dia": "Sábado",
      "horaInicio": "08:00",
      "horaFin": "09:00"
    }
  ],
  "inscripciones": [
    {
      "id": "ins_001",
      "usuarioId": "usr_004",
      "claseId": "cls_001",
      "fechaInscripcion": "2026-11-21"
    },
    {
      "id": "ins_002",
      "usuarioId": "usr_007",
      "claseId": "cls_002",
      "fechaInscripcion": "2026-11-17"
    },
    {
      "id": "ins_003",
      "usuarioId": "usr_005",
      "claseId": "cls_001",
      "fechaInscripcion": "2026-11-12"
    }
  ],
  "inventario": [
    {
      "id": "inv_001",
      "tipo": "equipo",
      "nombre": "Caminadora profesional",
      "cantidad": 6,
      "estado": "Operativo"
    },
    {
      "id": "inv_002",
      "tipo": "equipo",
      "nombre": "Bicicleta de spinning",
      "cantidad": 10,
      "estado": "Operativo"
    },
    {
      "id": "inv_003",
      "tipo": "equipo",
      "nombre": "Prensa de piernas",
      "cantidad": 1,
      "estado": "En mantenimiento"
    },
    {
      "id": "inv_004",
      "tipo": "suplemento",
      "nombre": "Creatina monohidratada 300 g",
      "cantidad": 12,
      "estado": "Disponible",
      "minimo": 3
    },
    {
      "id": "inv_005",
      "tipo": "insumo",
      "nombre": "Toallas de microfibra",
      "cantidad": 40,
      "estado": "Disponible",
      "minimo": 3
    },
    {
      "id": "inv_006",
      "tipo": "insumo",
      "nombre": "Desinfectante 5 L",
      "cantidad": 2,
      "estado": "Bajo stock",
      "minimo": 3
    }
  ],
  "proteinas": [
    {
      "id": "pro_001",
      "nombre": "Whey Isolate Vainilla",
      "marca": "NutriMax",
      "presentacion": "2 lb",
      "precio": 165000,
      "stock": 14
    },
    {
      "id": "pro_002",
      "nombre": "Whey Concentrate Chocolate",
      "marca": "NutriMax",
      "presentacion": "5 lb",
      "precio": 259000,
      "stock": 8
    },
    {
      "id": "pro_003",
      "nombre": "Proteína vegana de arveja",
      "marca": "FuerzaPro",
      "presentacion": "2 lb",
      "precio": 148000,
      "stock": 6
    },
    {
      "id": "pro_004",
      "nombre": "Caseína nocturna",
      "marca": "FuerzaPro",
      "presentacion": "2 lb",
      "precio": 172000,
      "stock": 0
    },
    {
      "id": "pro_005",
      "nombre": "Mass Gainer Fresa",
      "marca": "NutriMax",
      "presentacion": "6 lb",
      "precio": 198000,
      "stock": 5
    }
  ],
  "tareas": [
    {
      "id": "tar_001",
      "titulo": "Mantenimiento prensa de piernas",
      "tipo": "mantenimiento",
      "fecha": "2026-11-28",
      "estado": "pendiente",
      "responsableId": "usr_002",
      "notas": ""
    },
    {
      "id": "tar_002",
      "titulo": "Pedido de desinfectante",
      "tipo": "tarea",
      "fecha": "2026-11-27",
      "estado": "pendiente",
      "responsableId": "usr_003",
      "notas": ""
    },
    {
      "id": "tar_003",
      "titulo": "Revisión de caminadoras",
      "tipo": "recordatorio",
      "fecha": "2026-12-03",
      "estado": "pendiente",
      "responsableId": "usr_002",
      "notas": ""
    },
    {
      "id": "tar_004",
      "titulo": "Cambio de filtros del jacuzzi",
      "tipo": "mantenimiento",
      "fecha": "2026-11-24",
      "estado": "hecha",
      "responsableId": "usr_003",
      "notas": ""
    }
  ],
  "zonaHumeda": [
    {
      "id": "zh_001",
      "zona": "Sauna",
      "tipo": "limpieza",
      "fecha": "2026-11-26",
      "hora": "06:30",
      "responsableId": "usr_003",
      "notas": "Limpieza y desinfección de bancas.",
      "personas": null
    },
    {
      "id": "zh_002",
      "zona": "Turco",
      "tipo": "uso",
      "fecha": "2026-11-26",
      "hora": "07:15",
      "responsableId": "usr_002",
      "notas": "8 personas durante la mañana.",
      "personas": 8
    },
    {
      "id": "zh_003",
      "zona": "Jacuzzi",
      "tipo": "mantenimiento",
      "fecha": "2026-11-24",
      "hora": "14:00",
      "responsableId": "usr_003",
      "notas": "Cambio de filtros y ajuste de cloro.",
      "personas": null
    }
  ],
  "accesos": [
    {
      "id": "acc_001",
      "usuarioId": "usr_004",
      "fecha": "2026-11-25",
      "hora": "06:02",
      "resultado": "permitido",
      "codigo": "482915"
    },
    {
      "id": "acc_002",
      "usuarioId": "usr_006",
      "fecha": "2026-11-25",
      "hora": "18:45",
      "resultado": "denegado",
      "codigo": null
    },
    {
      "id": "acc_003",
      "usuarioId": "usr_004",
      "fecha": "2026-11-23",
      "hora": "06:05",
      "resultado": "permitido",
      "codigo": "731604"
    },
    {
      "id": "acc_004",
      "usuarioId": "usr_004",
      "fecha": "2026-11-18",
      "hora": "17:40",
      "resultado": "permitido",
      "codigo": "205118"
    },
    {
      "id": "acc_005",
      "usuarioId": "usr_005",
      "fecha": "2026-11-20",
      "hora": "06:10",
      "resultado": "permitido",
      "codigo": "339595"
    },
    {
      "id": "acc_006",
      "usuarioId": "usr_007",
      "fecha": "2026-11-20",
      "hora": "18:30",
      "resultado": "permitido",
      "codigo": "347514"
    },
    {
      "id": "acc_007",
      "usuarioId": "usr_010",
      "fecha": "2026-11-21",
      "hora": "07:00",
      "resultado": "permitido",
      "codigo": "355433"
    },
    {
      "id": "acc_008",
      "usuarioId": "usr_011",
      "fecha": "2026-11-21",
      "hora": "19:15",
      "resultado": "permitido",
      "codigo": "363352"
    },
    {
      "id": "acc_009",
      "usuarioId": "usr_004",
      "fecha": "2026-11-21",
      "hora": "06:03",
      "resultado": "permitido",
      "codigo": "371271"
    },
    {
      "id": "acc_010",
      "usuarioId": "usr_007",
      "fecha": "2026-11-22",
      "hora": "09:20",
      "resultado": "permitido",
      "codigo": "379190"
    },
    {
      "id": "acc_011",
      "usuarioId": "usr_010",
      "fecha": "2026-11-24",
      "hora": "06:45",
      "resultado": "permitido",
      "codigo": "387109"
    },
    {
      "id": "acc_012",
      "usuarioId": "usr_011",
      "fecha": "2026-11-24",
      "hora": "18:05",
      "resultado": "permitido",
      "codigo": "395028"
    },
    {
      "id": "acc_013",
      "usuarioId": "usr_005",
      "fecha": "2026-11-24",
      "hora": "19:40",
      "resultado": "permitido",
      "codigo": "402947"
    },
    {
      "id": "acc_014",
      "usuarioId": "usr_007",
      "fecha": "2026-11-25",
      "hora": "17:55",
      "resultado": "permitido",
      "codigo": "410866"
    },
    {
      "id": "acc_015",
      "usuarioId": "usr_012",
      "fecha": "2026-11-25",
      "hora": "18:20",
      "resultado": "permitido",
      "codigo": "418785"
    },
    {
      "id": "acc_016",
      "usuarioId": "usr_010",
      "fecha": "2026-11-26",
      "hora": "06:20",
      "resultado": "permitido",
      "codigo": "426704"
    },
    {
      "id": "acc_017",
      "usuarioId": "usr_011",
      "fecha": "2026-11-26",
      "hora": "07:10",
      "resultado": "permitido",
      "codigo": "434623"
    },
    {
      "id": "acc_018",
      "usuarioId": "usr_013",
      "fecha": "2026-11-23",
      "hora": "08:10",
      "resultado": "denegado",
      "codigo": null
    }
  ],
  "notificaciones": [
    {
      "id": "ntf_001",
      "usuarioId": "usr_004",
      "tipo": "bienvenida",
      "titulo": "¡Bienvenida a Gym Coopernal!",
      "mensaje": "Tu cuenta quedó creada. Elige un plan para empezar a entrenar.",
      "fecha": "2026-11-06T09:12:00",
      "leida": true
    },
    {
      "id": "ntf_002",
      "usuarioId": "usr_004",
      "tipo": "pago",
      "titulo": "Pago confirmado",
      "mensaje": "Recibimos tu pago de $ 80.000 por el plan Mensual. Recibo REC-2026-0001.",
      "fecha": "2026-11-14T10:30:00",
      "leida": true
    },
    {
      "id": "ntf_003",
      "usuarioId": "usr_004",
      "tipo": "clase",
      "titulo": "Inscripción a Spinning",
      "mensaje": "Quedaste inscrita en Spinning (lunes y miércoles, 06:00).",
      "fecha": "2026-11-21T19:05:00",
      "leida": false
    },
    {
      "id": "ntf_004",
      "usuarioId": "usr_004",
      "tipo": "aviso",
      "titulo": "Horario de fin de año",
      "mensaje": "El 24 y 31 de diciembre el gimnasio cierra a las 14:00.",
      "fecha": "2026-11-25T08:00:00",
      "leida": false
    }
  ],
  "actividades": [
    {
      "id": "act_001",
      "usuarioId": "usr_004",
      "tipo": "cuenta",
      "descripcion": "Creaste tu cuenta en el portal.",
      "fecha": "2026-11-06T09:12:00"
    },
    {
      "id": "act_002",
      "usuarioId": "usr_004",
      "tipo": "membresia",
      "descripcion": "Compraste el plan Mensual (14 nov 2026 – 14 dic 2026).",
      "fecha": "2026-11-14T10:30:00"
    },
    {
      "id": "act_003",
      "usuarioId": "usr_004",
      "tipo": "clase",
      "descripcion": "Te inscribiste en Spinning.",
      "fecha": "2026-11-21T19:05:00"
    }
  ],
  "recuperaciones": []
};
