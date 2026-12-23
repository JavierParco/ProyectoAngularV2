# Productos financieros

Aplicación web desarrollada con Angular para consultar y administrar productos financieros. Incluye listado, búsqueda, paginación en cliente y operaciones de creación, edición y eliminación mediante una API REST de desarrollo.

## Contenido

- [Funcionalidades](#funcionalidades)
- [Tecnologías](#tecnologías)
- [Requisitos](#requisitos)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Rutas y API](#rutas-y-api)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Buenas prácticas aplicadas](#buenas-prácticas-aplicadas)
- [Validaciones del formulario](#validaciones-del-formulario)
- [Pruebas y cobertura](#pruebas-y-cobertura)
- [Compilación y despliegue](#compilación-y-despliegue)

## Funcionalidades

| Código | Funcionalidad | Descripción |
| --- | --- | --- |
| F1 | Listado | Consulta y muestra los productos financieros obtenidos desde la API. |
| F2 | Búsqueda | Filtra productos por identificador, nombre o descripción. |
| F3 | Cantidad de resultados | Permite seleccionar 5, 10 o 20 registros y muestra el total correspondiente. |
| F4 | Agregar | Crea productos mediante un formulario con validaciones y opción para reiniciarlo. |
| F5 | Editar | Permite actualizar un producto existente; su identificador permanece deshabilitado. |
| F6 | Eliminar | Solicita confirmación antes de eliminar un producto y permite cancelar la acción. |

La interfaz contempla skeletons de carga, errores visibles, menús y confirmaciones con transiciones suaves, y estados sin resultados. Los estilos se implementan en el proyecto, sin frameworks de CSS ni bibliotecas de componentes prefabricados, y se adaptan a distintos tamaños de pantalla. Se respeta la preferencia del sistema para reducir el movimiento.

## Tecnologías

- Angular 19 y TypeScript.
- RxJS y `HttpClient` para las operaciones asíncronas y HTTP.
- JSON Server como API REST local para desarrollo.
- Jasmine y Karma para pruebas unitarias y de componentes.
- CSS propio para la maquetación y el diseño responsive.

## Requisitos

- Node.js y npm en versiones compatibles con Angular 19.
- Chrome o Chromium, con sus dependencias del sistema operativo, para ejecutar las pruebas con Karma.

Comprueba las versiones instaladas antes de comenzar:

```bash
node --version
npm --version
```

## Instalación y ejecución

Desde la raíz del repositorio, instala las dependencias:

```bash
npm ci
```

El proyecto utiliza dos procesos de desarrollo. Inicia cada uno en una terminal distinta, desde la raíz:

**Terminal 1 — API local**

```bash
npm run start:api
```

JSON Server lee `api/db.json` y publica los productos en `http://localhost:3018/products`.

**Terminal 2 — aplicación Angular**

```bash
npm start
```

Abre la dirección que indique Angular CLI, normalmente `http://localhost:4200`. El servidor de desarrollo reenvía las peticiones del navegador a JSON Server mediante `proxy.conf.json`.

### En VS Code local

Clona el repositorio y ábrelo en VS Code. En las terminales integradas, ejecuta los comandos anteriores desde la carpeta raíz: una terminal para la API y otra para Angular. En este entorno, la aplicación queda normalmente disponible en `http://localhost:4200`; no es necesario cambiar la URL del API en el código porque el proxy de desarrollo reenvía `/products` a `http://localhost:3018`.

### En GitHub Codespaces

Ejecuta ambos comandos dentro del mismo Codespace. Abre en el navegador la URL del puerto de Angular que muestre Codespaces. El proxy hace que las peticiones de la aplicación lleguen a la API dentro del Codespace, sin intentar conectarse a `localhost:3018` en el equipo del usuario.

## Rutas y API

### Rutas de la aplicación

| Ruta | Pantalla |
| --- | --- |
| `/` | Listado y búsqueda de productos. |
| `/add` | Formulario para agregar un producto. |
| `/edit/:id` | Formulario para editar el producto indicado. |

### Endpoints de desarrollo

| Método | Endpoint | Operación |
| --- | --- | --- |
| `GET` | `/products` | Obtener todos los productos. |
| `GET` | `/products/:id` | Obtener un producto por identificador. |
| `POST` | `/products` | Crear un producto. |
| `PUT` | `/products/:id` | Actualizar un producto. |
| `DELETE` | `/products/:id` | Eliminar un producto. |

Los datos de prueba se encuentran en `api/db.json`. JSON Server es únicamente el backend de desarrollo de este proyecto; no debe considerarse un servicio de producción.

## Estructura del proyecto

```text
api/
  db.json                         Datos locales de JSON Server
src/app/
  api/
    api.service.ts                Acceso HTTP a productos
  components/
    add/                           Formulario de creación
    date-picker/                   Calendario accesible compartido por los formularios
    edit/                          Formulario de edición
    product-table/                 Listado y acciones de productos
    product-form.validation.ts     Reglas compartidas de validación
  models/
    product.model.ts               Tipo Product
  app.routes.ts                    Rutas de la aplicación
proxy.conf.json                    Proxy del servidor de desarrollo
karma.conf.cjs                     Configuración de pruebas y cobertura
```

## Buenas prácticas aplicadas

### Responsabilidades separadas

`ApiService` centraliza las peticiones HTTP y los componentes se encargan de la interacción y el estado de cada pantalla. Las reglas de formularios están en funciones reutilizables e independientes de la interfaz.

Por ejemplo, los componentes usan el servicio en vez de construir URLs y peticiones HTTP directamente en cada pantalla:

```typescript
this.apiService.getAll().subscribe({
  next: products => {
    this.products = products;
    this.isLoading = false;
  },
  error: () => {
    this.errorMessage = 'No fue posible cargar los productos.';
    this.isLoading = false;
  }
});
```

La separación aplica principios de diseño como responsabilidad única y facilita probar cada parte. Es una aplicación de SOLID pragmática, no una afirmación de que todos sus principios estén implementados de forma estricta en cada componente.

### Tipos explícitos y fechas consistentes

El modelo `Product` define la forma de los datos compartida entre pantallas y API. Las fechas se manejan como cadenas `YYYY-MM-DD`; el calendario compartido las conserva como fechas locales y evita conversiones de zona horaria para valores sin hora.

### Validación reutilizable y verificable

`validateProductFields` y `validateProduct` concentran las reglas en funciones puras. La primera comprueba los campos necesarios para habilitar el envío; la segunda añade las reglas semánticas de fechas al enviar el formulario.

```typescript
const errors = validateProduct(product, existingIds, currentId);
```

Los componentes pueden mostrar los errores junto a cada campo sin duplicar las reglas de negocio entre creación y edición.

### Errores y estados visibles

Las pantallas distinguen entre carga, error, ausencia de resultados y envío en curso. Los errores de la API se comunican en la interfaz, en lugar de dejar al usuario sin respuesta cuando falla una operación.

### Compatibilidad entre navegador, SSR y Codespaces

En el navegador, `ApiService` utiliza la ruta relativa `/products`. En el servidor, usa `http://localhost:3018/products`. Para desarrollo, Angular aplica el proxy configurado en `proxy.conf.json`, de modo que el navegador no necesita hacer una petición cross-origin al API local.

### Estilos propios y responsive

La aplicación utiliza CSS del proyecto en lugar de un framework de estilos o componentes prefabricados. Los formularios, el calendario, la tabla, el menú contextual y el modal se maquetan con esos estilos y contemplan pantallas de distintos tamaños.

### Pruebas enfocadas

Los archivos `*.spec.ts` contienen pruebas unitarias y de interacción para validaciones, componentes y acceso a la API. Los servicios externos se pueden sustituir por dobles de prueba, manteniendo las pruebas aisladas del backend local.

## Validaciones del formulario

- **ID:** entre 3 y 10 caracteres y no repetido.
- **Nombre:** entre 5 y 100 caracteres.
- **Descripción:** entre 10 y 200 caracteres.
- **Logo:** campo obligatorio.
- **Fecha de liberación:** obligatoria y no anterior a la fecha actual al enviar.
- **Fecha de revisión:** obligatoria y exactamente un año después de la fecha de liberación al enviar.

El botón de envío permanece deshabilitado mientras falten campos o no se cumplan las reglas. Las validaciones se actualizan mientras se completa el formulario y los errores se muestran al tocar el campo o intentar enviar.

## Pruebas y cobertura

Ejecuta las pruebas en modo interactivo:

```bash
npm test
```

Genera el informe de cobertura en `coverage/tcs1` y ejecuta la suite una sola vez:

```bash
npm run test:coverage
```

La configuración de Karma establece un mínimo global del **70%** para statements, branches, functions y lines. El umbral es una condición de la ejecución: el porcentaje real solo se confirma cuando las pruebas terminan correctamente en un entorno con Chrome o Chromium y sus dependencias del sistema instaladas. La existencia de este umbral no implica por sí sola que la cobertura ya haya alcanzado el 70%.

## Compilación y despliegue

Genera la compilación de producción con:

```bash
npm run build
```

El proyecto incluye renderizado del lado del servidor (SSR). Para una ejecución SSR de la compilación:

```bash
npm run serve:ssr:tcs1
```

Antes de desplegar, configura el acceso al backend del entorno destino. `proxy.conf.json` solo lo utiliza el servidor de desarrollo de Angular y no sustituye la configuración de proxy del despliegue. Además, el endpoint usado durante SSR está definido en `ApiService`; debe apuntar al backend disponible desde el servidor de producción. No exponger JSON Server como API de producción.

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor de desarrollo de Angular con el proxy configurado. |
| `npm run start:api` | Inicia JSON Server en el puerto `3018`. |
| `npm test` | Ejecuta las pruebas en modo interactivo. |
| `npm run test:coverage` | Ejecuta las pruebas una vez y genera el informe de cobertura. |
| `npm run build` | Compila la aplicación para producción. |
| `npm run serve:ssr:tcs1` | Inicia la compilación SSR generada previamente. |
