# Nube Market · Tienda online en Amazon S3

**Web desplegada en Amazon S3:** http://julio-ayala-next-bucket.s3-website-us-east-1.amazonaws.com

Práctica final del taller **Microservicios serverless en AWS** (UPM).

Tienda online sencilla que permite **crear pedidos y ver su estado**. Es una web 100 % frontend
(HTML + CSS + JavaScript, sin frameworks), desplegada como **sitio web estático en Amazon S3**.

## Funcionalidades

- **Catálogo** de productos con buscador.
- **Carrito**: añadir productos, cambiar cantidades y ver el total.
- **Crear pedido**: formulario con nombre, email, dirección y método de envío (estándar / express).
- **Mis pedidos**: listado con el **estado** de cada pedido y una barra de progreso.
  - Estados: `Pendiente → Preparando → Enviado → Entregado` (o `Cancelado`).
  - Se puede avanzar el estado o cancelar un pedido pendiente / en preparación.
  - Filtro por estado y búsqueda por ID de pedido.
- Los datos se guardan en el `localStorage` del navegador (no hace falta backend).

## Estructura

```
index.html   Página principal (catálogo, carrito y pedidos)
styles.css   Estilos
app.js       Lógica de la tienda
error.html   Página de error del sitio web estático de S3
```

## Despliegue en Amazon S3

1. Crear un bucket de uso general (región `us-east-1`).
2. Desactivar **Bloquear todo el acceso público**.
3. Subir `index.html`, `styles.css`, `app.js` y `error.html`.
4. En **Propiedades → Alojamiento de sitios web estáticos**: habilitar, documento de índice
   `index.html` y documento de error `error.html`.
5. En **Permisos → Política del bucket**, permitir la lectura pública de los objetos:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::NOMBRE-DEL-BUCKET/*"
    }
  ]
}
```

6. Abrir la URL del punto de enlace del sitio web:
   `http://NOMBRE-DEL-BUCKET.s3-website-us-east-1.amazonaws.com`

## Ejecutar en local

Basta con abrir `index.html` en el navegador.
