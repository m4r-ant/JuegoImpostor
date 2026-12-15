# Juego Impostor · Arte y deducción

Juego social multijugador. Una persona crea una sala y comparte un código. El grupo observa pistas sobre obras, describe lo que ve y vota para identificar a los impostores.

## Probar en el mismo equipo

Necesitas Node.js 22 y tres pestañas de navegador.

```bash
npm ci
npm run dev:socket
```

En otra terminal, ejecuta `npm run dev` y abre http://localhost:3000.

1. Crea una sala y copia el código.
2. Abre otras dos pestañas y únete con dos nombres distintos.
3. Inicia la partida desde la pestaña del anfitrión. Las tres pestañas deben avanzar al sector. Sigue las pistas, los turnos y las votaciones para recorrer el juego.

Con ambos servicios activos, ejecuta `npm run test:demo`. La prueba abre una sala ficticia, comprueba el mínimo de tres jugadores y recibe por Socket.IO las notificaciones de incorporación, inicio, empate y resultado final. Usa `DEMO_ORIGIN` y `NEXT_PUBLIC_SOCKET_URL` si cambias los puertos.

## Cómo está construido

- **Next.js y React:** vestíbulo, fases de juego y rutas API.
- **Node.js y Socket.IO:** un proceso separado retransmite las actualizaciones de cada sala.
- **Roles y turnos:** el servidor sortea roles y mezcla los turnos de los jugadores activos sin ordenarlos por rol.

La demo usa una instancia de Next.js y conserva las salas en memoria mientras el proceso está activo. Está pensada para jugar con personas conocidas en un entorno local.
