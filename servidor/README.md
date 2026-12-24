# Servidor de la campaña de CRIS

Comprueba con Stripe que el donativo está pagado, entrega el mapa en la web y lo envía por correo.
El dinero entra directamente en la cuenta de Stripe **de la Fundación CRIS**. Run Your Words no lo toca.

## Qué hace falta

1. **Stripe de CRIS.** La Fundación crea o usa su cuenta, activa Bizum y tarjetas y da acceso para configurar esta campaña.
2. **Cloudflare**, para este servidor. **Resend** (u otro servicio), para los correos, con un dominio verificado.

## Puesta en marcha

    npx wrangler kv namespace create MAPAS      # copiar el id en wrangler.toml
    npx wrangler secret put STRIPE_CLAVE        # clave restringida: solo Checkout Sessions, escritura
    npx wrangler secret put STRIPE_AVISOS       # secreto del webhook
    npx wrangler secret put CORREO_CLAVE
    npx wrangler deploy

En Stripe, crear un webhook a `https://…/aviso` con `checkout.session.completed` y `checkout.session.async_payment_succeeded`.
Después, poner la dirección del servidor en `PAGO`, en `web/index.html`. Mientras esté vacío, la página funciona como demostración y no cobra.

Las claves se escriben solo con `wrangler secret`. Nunca en el código, en GitHub ni en un chat.

Prueba local: `node servidor/prueba.mjs`. Antes de abrirlo al público, hacer un pago completo con las claves de prueba de Stripe.
