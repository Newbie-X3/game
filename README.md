# WILDERNESS 2.0

A browser-based 3D survival adventure with an open-world island, two camera modes, resource gathering, survival meters, and a lightweight real-time multiplayer foundation.

## Requirements
- Node.js 18 or newer
- npm

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000 in your browser. To test multiplayer locally, open the page in two browser tabs.

## Controls
- **WASD / Arrow keys** — move
- **Shift** — sprint
- **Space** — jump
- **Drag the mouse** — rotate the camera
- **V** — switch first-person / third-person
- **E** — gather nearby wood or stone

## Current milestone: 0.2
- Three.js low-poly island scene
- Third-person and first-person camera toggle
- Walking, sprinting and jumping
- Mouse-controlled camera rotation
- Wood and stone gathering
- Health, hunger and thirst HUD
- Day/night lighting cycle
- Socket.IO player presence and position synchronization

## Multiplayer note
The included Socket.IO server synchronizes player presence and movement. It is a development foundation, not yet a production multiplayer service. The server should later become authoritative for inventory, health, resource respawns, combat, quests, and world events. Deploy the Node server to a host that supports persistent WebSocket connections before inviting remote players.

## Next milestones
1. Character animation and improved movement/collision
2. Better island terrain, buildings, caves and points of interest
3. Inventory, crafting, food, water and shelter
4. NPCs, quests, wildlife and world events
5. Combat, abilities and bosses
6. Persistent accounts, saved worlds and secure multiplayer