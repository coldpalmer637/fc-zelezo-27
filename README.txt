FC ŽELEZO 27 – online 1v1

Soubory:
- index.html: hra pro mobilní prohlížeč
- server.js: multiplayerový WebSocket server
- package.json: závislosti a příkaz pro spuštění
- render.yaml: základní nastavení pro nasazení na Render

Nasazení:
1. Nahraj všechny soubory do GitHub repozitáře.
2. V Renderu zvol New + > Blueprint a připoj repozitář s render.yaml.
3. Po nasazení zkopíruj veřejnou adresu služby.
4. V index.html změň SERVER_URL na wss://TVA-ADRESA (bez koncového lomítka).
5. Znovu nahraj upravený index.html do telefonu / otevři ho.

Poznámka:
Server podporuje WebSocket. Render může bezplatnou službu po nečinnosti uspat.
Toto je prototyp; před veřejným provozem by bylo vhodné doplnit ochranu proti podvádění,
ověřování zpráv a další herní pravidla.
