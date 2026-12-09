import type { Sesion } from '@/sesion/sesion'
import { esApagado, modulosPara, pantallasPara, ubicar } from './menu'

const sesion = (permisos: string[]): Sesion => ({
  usuarioId: 1,
  usuario: 'ana',
  nombre: 'Ana',
  empresaId: 1,
  empresa: 'RM Alemán',
  roles: [],
  permisos,
})

/** Permisos de cada rol (Rol.java). */
const ROL = {
  almacenista: ['movimiento:capturar', 'existencias:ver', 'estructura:ver-todo'],
  residente: ['requisicion:crear', 'vale:autorizar', 'existencias:ver', 'costo:ver-propio'],
  coordinacion: [
    'requisicion:crear',
    'documento:autorizar',
    'vale:autorizar',
    'existencias:ver',
    'costo:ver-todo',
    'presupuesto:editar',
    'estructura:ver-todo',
  ],
  compras: [
    'pedido:crear',
    'existencias:ver',
    'precio:ver',
    'catalogo:editar',
    'estructura:ver-todo',
  ],
  admin: [
    'sistema:administrar',
    'incidente:atender',
    'usuarios:administrar',
    'personas:administrar',
    'existencias:ver',
    'costo:ver-todo',
    'presupuesto:editar',
    'catalogo:editar',
    'estructura:ver-todo',
  ],
}

const pantallas = (permisos: string[]) =>
  pantallasPara(sesion(permisos)).map((u) => u.pantalla.texto)
const modulos = (permisos: string[]) => modulosPara(sesion(permisos)).map((m) => m.texto)

describe('árbol del menú por permisos', () => {
  it('a lo más 8 módulos, nunca vacíos', () => {
    for (const permisos of Object.values(ROL)) {
      const visibles = modulosPara(sesion(permisos))
      expect(visibles.length).toBeLessThanOrEqual(8)
      for (const m of visibles.filter((m) => !m.hito && m.id !== 'inicio')) {
        expect(m.elementos.some((e) => !esApagado(e))).toBe(true)
      }
    }
  })

  it('cada rol ve los módulos del árbol (arbol-navegacion.md)', () => {
    expect(modulos(ROL.almacenista)).toEqual(['Inicio', 'Obra', 'Almacén', 'Compras'])
    expect(modulos(ROL.residente)).toEqual(['Inicio', 'Obra', 'Almacén', 'Compras', 'Reportes'])
    expect(modulos(ROL.compras)).toEqual(['Inicio', 'Obra', 'Almacén', 'Compras', 'Reportes'])
    expect(modulos(ROL.coordinacion)).toEqual([
      'Inicio',
      'Obra',
      'Presupuestos',
      'Almacén',
      'Compras',
      'Reportes',
    ])
    expect(modulos(ROL.admin)).toEqual([
      'Inicio',
      'Obra',
      'Presupuestos',
      'Almacén',
      'Compras',
      'Personal',
      'Reportes',
      'Administración',
    ])
  })

  it('Presupuestos se ve apagado solo para quien edita presupuesto', () => {
    const presupuestos = modulosPara(sesion(ROL.coordinacion)).find((m) => m.id === 'presupuestos')
    expect(presupuestos?.hito).toBe('H10–H12')
    expect(modulos(ROL.compras)).not.toContain('Presupuestos')
  })

  it('el almacenista no ve Usuarios', () => {
    expect(pantallas(ROL.almacenista)).toContain('Existencias')
    expect(pantallas(ROL.almacenista)).not.toContain('Buscar usuarios')
  })

  it('el residente busca contratos y materiales, pero no da de alta ni ve Paquetes ni Catálogos', () => {
    const textos = pantallas(['requisicion:crear', 'costo:ver-propio'])
    expect(textos).toEqual(expect.arrayContaining(['Buscar contratos', 'Buscar materiales']))
    expect(textos).not.toContain('Nuevo contrato')
    expect(textos).not.toContain('Alta de material')
    expect(textos).not.toContain('Buscar paquetes')
    expect(textos).not.toContain('Catálogos de obra')
  })

  it('compras busca y da de alta proveedores y materiales; no contratos ni paquetes', () => {
    const compras = pantallas(['catalogo:editar', 'estructura:ver-todo'])
    expect(compras).toEqual(
      expect.arrayContaining([
        'Buscar proveedores',
        'Alta de proveedor',
        'Alta de material',
        'Catálogos de obra',
        'Buscar paquetes',
      ]),
    )
    expect(compras).not.toContain('Nuevo contrato')
    expect(compras).not.toContain('Alta de paquete')
  })

  it('buscar y dar de alta son entradas distintas de cada catálogo (I4)', () => {
    const secciones = modulosPara(sesion(ROL.admin))
      .flatMap((m) => m.elementos)
      .filter((e) => 'pantallas' in e)
      .map((e) => [e.texto, (e as { pantallas: { to: string }[] }).pantallas.map((p) => p.to)])
    expect(Object.fromEntries(secciones)).toMatchObject({
      Contratos: ['/contratos', '/contratos/alta'],
      Paquetes: ['/paquetes', '/paquetes/alta'],
      Materiales: ['/materiales', '/materiales/alta'],
      Proveedores: ['/proveedores', '/proveedores/alta'],
      Empleados: ['/personas', '/personas/alta', '/personas'],
      Usuarios: ['/usuarios', '/usuarios/alta'],
    })
  })

  it('el almacén ve existencias, documentos, préstamos y conteo; no autorizaciones ni cierre', () => {
    const textos = pantallas(['movimiento:capturar', 'existencias:ver'])
    expect(textos).toEqual(
      expect.arrayContaining(['Existencias', 'Buscar documentos', 'Préstamos', 'Conteos']),
    )
    expect(textos).not.toContain('Por autorizar')
    expect(textos).not.toContain('Cierre de mes')
  })

  it('solo quien captura ve «Nuevo documento», con un tipo por renglón', () => {
    const almacen = pantallasPara(sesion(ROL.almacenista)).filter(
      (u) => u.seccion?.texto === 'Nuevo documento',
    )
    expect(almacen.map((u) => u.pantalla.texto)).toEqual(
      expect.arrayContaining(['Vale de salida', 'Recepción de compra', 'Merma']),
    )
    expect(almacen.every((u) => u.pantalla.params?.tipo)).toBe(true)
    expect(pantallas(ROL.residente)).not.toContain('Vale de salida')
  })

  it('el residente y coordinación ven la bandeja de autorizaciones', () => {
    expect(pantallas(['vale:autorizar', 'existencias:ver'])).toContain('Por autorizar')
    expect(pantallas(['documento:autorizar'])).toContain('Por autorizar')
  })

  it('la migración y los empleados son solo de administración', () => {
    expect(pantallas(['sistema:administrar', 'personas:administrar'])).toEqual(
      expect.arrayContaining(['Cargas', 'Alias', 'Buscar empleados', 'Para revisar']),
    )
    const compras = pantallas(['catalogo:editar', 'estructura:ver-todo'])
    expect(compras).not.toContain('Cargas')
    expect(compras).not.toContain('Buscar empleados')
  })

  it('abastecimiento: el residente pide, compras pide al proveedor y el almacén recibe', () => {
    const residente = pantallas(['requisicion:crear', 'vale:autorizar'])
    expect(residente).toEqual(expect.arrayContaining(['Buscar requisiciones', 'Nueva requisición']))
    expect(residente).not.toContain('Buscar pedidos')
    const compras = pantallas(['pedido:crear', 'precio:ver'])
    expect(compras).toEqual(
      expect.arrayContaining(['Buscar requisiciones', 'Buscar pedidos', 'Falta comprar']),
    )
    expect(compras).not.toContain('Nueva requisición')
    expect(modulos(['pedido:crear', 'precio:ver'])).toContain('Reportes')
    const almacen = pantallas(['movimiento:capturar', 'existencias:ver'])
    expect(almacen).toEqual(expect.arrayContaining(['Buscar requisiciones', 'Buscar pedidos']))
    expect(almacen).not.toContain('Falta comprar')
    expect(modulos(['movimiento:capturar', 'existencias:ver'])).not.toContain('Reportes')
  })

  it('administración no ve Requisiciones con los permisos de hoy', () => {
    expect(pantallas(ROL.admin)).not.toContain('Buscar requisiciones')
    expect(pantallas(ROL.admin)).toContain('Buscar pedidos')
    expect(pantallas(ROL.admin)).not.toContain('Falta comprar')
  })

  it('las vistas de Reportes siguen los mismos permisos que sus pestañas', () => {
    expect(pantallas(['costo:ver-propio'])).toEqual(
      expect.arrayContaining(['Por contrato', 'Costo agrupado', 'Avisos de presupuesto']),
    )
    expect(pantallas(['costo:ver-propio'])).not.toContain('Valor del inventario')
    const compras = pantallas(['pedido:crear', 'precio:ver'])
    expect(compras).toEqual(
      expect.arrayContaining(['Requisición vs surtido', 'Valor del inventario']),
    )
    expect(compras).not.toContain('Por contrato')
  })

  it('la apertura la ven almacén, coordinación y administración, no compras', () => {
    expect(pantallas(['movimiento:capturar'])).toContain('Apertura')
    expect(pantallas(['documento:autorizar'])).toContain('Apertura')
    expect(pantallas(['existencias:ver', 'sistema:administrar'])).toContain('Apertura')
    expect(pantallas(['pedido:crear', 'catalogo:editar'])).not.toContain('Apertura')
  })

  it('todos ven Mis reportes; Incidentes y Estabilización, solo quien atiende o ve todo', () => {
    const almacen = pantallas(ROL.almacenista)
    expect(almacen).toContain('Mis reportes')
    expect(almacen).not.toContain('Incidentes')
    expect(almacen).not.toContain('Estabilización')
    expect(pantallas(ROL.admin)).toEqual(expect.arrayContaining(['Incidentes', 'Estabilización']))
    expect(pantallas(['costo:ver-todo'])).toContain('Estabilización')
  })
})

describe('dónde estoy: módulo y migas', () => {
  const admin = sesion(ROL.admin)
  const coordinacion = sesion(ROL.coordinacion)
  const textos = (u: ReturnType<typeof ubicar>) => u?.migas.map((m) => m.texto)

  it('una pantalla suelta y una dentro de una sección', () => {
    expect(textos(ubicar(admin, '/existencias'))).toEqual(['Almacén', 'Existencias'])
    expect(textos(ubicar(admin, '/migracion/alias'))).toEqual([
      'Administración',
      'Migración',
      'Alias',
    ])
    expect(ubicar(admin, '/migracion/alias')?.enFicha).toBe(false)
  })

  it('la ficha cuelga de su búsqueda, que lleva liga', () => {
    const u = ubicar(admin, '/migracion/12')
    expect(u?.modulo.id).toBe('administracion')
    expect(u?.enFicha).toBe(true)
    expect(u?.migas).toEqual([
      { texto: 'Administración' },
      { texto: 'Migración' },
      { texto: 'Cargas', to: '/migracion', params: undefined, search: undefined },
      { texto: 'Carga', ficha: true },
    ])
  })

  it('«nueva» no se confunde con una ficha, y corregir cuelga de la ficha', () => {
    expect(textos(ubicar(coordinacion, '/requisiciones/nueva'))).toEqual([
      'Compras',
      'Requisiciones',
      'Nueva requisición',
    ])
    const corregir = ubicar(coordinacion, '/requisiciones/42/editar')
    expect(corregir?.migas.slice(-2)).toEqual([
      { texto: 'Requisición', to: '/requisiciones/$id', params: { id: '42' }, ficha: true },
      { texto: 'Corregir', ficha: false },
    ])
  })

  it('un documento nuevo por tipo va a su renglón de «Nuevo documento»', () => {
    const u = ubicar(sesion(ROL.almacenista), '/movimientos/nuevo/salida')
    expect(textos(u)).toEqual(['Almacén', 'Nuevo documento', 'Vale de salida'])
  })

  it('las vistas de Reportes por ?vista=, y sin ella la primera que puede ver', () => {
    expect(textos(ubicar(admin, '/reportes', { vista: 'avisos' }))).toEqual([
      'Reportes',
      'Avisos de presupuesto',
    ])
    expect(textos(ubicar(admin, '/reportes'))).toEqual(['Reportes', 'Por contrato'])
    const compras = sesion(ROL.compras)
    expect(textos(ubicar(compras, '/reportes'))).toEqual(['Reportes', 'Requisición vs surtido'])
  })

  it('incidentes: en Administración para quien atiende, en Mi cuenta para los demás', () => {
    expect(ubicar(admin, '/incidentes')?.modulo.id).toBe('administracion')
    expect(textos(ubicar(sesion(ROL.almacenista), '/incidentes'))).toEqual([
      'Mi cuenta',
      'Mis reportes',
    ])
  })

  it('alta, ficha y editar de un catálogo cuelgan de su búsqueda (I4)', () => {
    expect(textos(ubicar(admin, '/personas/alta'))).toEqual([
      'Personal',
      'Empleados',
      'Dar de alta',
    ])
    expect(textos(ubicar(admin, '/personas/7'))).toEqual([
      'Personal',
      'Empleados',
      'Buscar empleados',
      'Empleado',
    ])
    const editar = ubicar(admin, '/materiales/5/editar')
    expect(editar?.modulo.id).toBe('almacen')
    expect(editar?.migas.slice(-2)).toEqual([
      { texto: 'Material', to: '/materiales/$id', params: { id: '5' }, ficha: true },
      { texto: 'Editar', ficha: false },
    ])
    expect(textos(ubicar(admin, '/contratos/alta'))).toEqual([
      'Obra',
      'Contratos',
      'Nuevo contrato',
    ])
    expect(textos(ubicar(admin, '/contratos/3/editar'))).toEqual([
      'Obra',
      'Contratos',
      'Buscar contratos',
      'Contrato',
      'Editar',
    ])
  })

  it('en los catálogos de obra «alta» no se lee como una ficha', () => {
    const alta = ubicar(admin, '/catalogos/frentes/alta')
    expect(alta?.migas.at(-1)).toEqual({ texto: 'Alta', ficha: true })
    expect(textos(ubicar(admin, '/catalogos/frentes/12'))).toEqual([
      'Obra',
      'Catálogos de obra',
      'Registro',
    ])
    expect(textos(ubicar(admin, '/catalogos/frentes/12/editar'))?.slice(-2)).toEqual([
      'Registro',
      'Editar',
    ])
  })

  it('«Para revisar» es la búsqueda de empleados con ?revisar=true', () => {
    expect(textos(ubicar(admin, '/personas', { revisar: true }))?.at(-1)).toBe('Para revisar')
    expect(textos(ubicar(admin, '/personas'))?.at(-1)).toBe('Buscar empleados')
  })

  it('sin permiso para la pantalla, o en Inicio, no hay ubicación', () => {
    expect(ubicar(sesion(ROL.almacenista), '/usuarios')).toBeNull()
    expect(ubicar(sesion(ROL.almacenista), '/usuarios/3')).toBeNull()
    expect(ubicar(admin, '/')).toBeNull()
  })
})
