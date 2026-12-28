// Solo para los avisos: no guarda nada en cache ni toca las peticiones de la web.
self.addEventListener('push', (event) => {
  const { title, body } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, icon: '/icon-192.png', lang: 'es' }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window' });
      if (!open) return self.clients.openWindow('/recurring');
      // Se trae la que ya estaba abierta sin moverla de pantalla: puede haber un formulario a medias.
      return open.focus();
    })(),
  );
});
