# Ciclo completo desde la web en testnet

Parte 2 del roadmap (`docs/roadmap.md`): cinco personas en cinco navegadores aislados
(`p1.localhost` … `p5.localhost`, cada uno con su sesión y su llave de desarrollo)
completan un círculo desde la app web, contra el contrato `circulo` de
`testnet.json`. Círculo en la red: **#7**. Cuota $500, 5 integrantes.

Fecha: 2026-12-17 (UTC). Ledgers 6288866 a 6288999.

Resumen: 1 apertura, 5 lugares tomados, **25 aportes**, **5 cobros** y **5 garantías
devueltas**; el contrato quedó `Completado`. Los hashes salen de los eventos del contrato (`getEvents` del RPC);
los de las garantías, del historial de cada navegador (`cerrar_integrante` no emite
evento en `circulo`), y se comprobó en el RPC que todos quedaron confirmados.

| Acción | Persona | Ronda | Transacción |
|---|---|---|---|
| Abrir el círculo | Ana | — | [02203554…a78f](https://stellar.expert/explorer/testnet/tx/02203554a69335a01e87f73f68c6c6bd118b24288cef75efabd150dbe335a78f) |
| Su lugar, en la misma transacción (posición 1, garantía $1,750) | Ana | — | [02203554…a78f](https://stellar.expert/explorer/testnet/tx/02203554a69335a01e87f73f68c6c6bd118b24288cef75efabd150dbe335a78f) |
| Tomar su lugar (posición 3, garantía $750) | Carla | — | [3d2cf996…7297](https://stellar.expert/explorer/testnet/tx/3d2cf996b088cd0b357e6aa1a5e261c0a193c57fe576f0867b813acff0927297) |
| Tomar su lugar (posición 2, garantía $1,250) ¹ | Beto | — | [f800f24f…f5da](https://stellar.expert/explorer/testnet/tx/f800f24ffe3f9919f6ea1c58548c3801cb9e0864af14596d5bd583fb7f0df5da) |
| Tomar su lugar (posición 4, garantía $250) | Diego | — | [ea4b1847…d421](https://stellar.expert/explorer/testnet/tx/ea4b1847e69c48cf33167fd0ca0b66b9437147dd0ba8ddfe3dea9fcd4fd6d421) |
| Tomar su lugar (posición 5, garantía $0) | Elena | — | [1be61573…c30e](https://stellar.expert/explorer/testnet/tx/1be61573b6153d52621390a5c0cedac95f13e262f9026c87a1099e7fe891c30e) |
| Aportar $500 | Carla | 1 | [e1e5b6fc…c773](https://stellar.expert/explorer/testnet/tx/e1e5b6fc97b2bdf3f975bdca938630aeb55832f1601b4c0be89c4eaecc8fc773) |
| Aportar $500 | Diego | 1 | [298b868d…9ac6](https://stellar.expert/explorer/testnet/tx/298b868d775afb0ebd82986a25ba9827184a104ea53733e3e3235f7d5a859ac6) |
| Aportar $500 | Elena | 1 | [04fa3b72…8106](https://stellar.expert/explorer/testnet/tx/04fa3b72ea6d6f71d2eccd9322dab2dfe80af97966ee72da205fac1791d48106) |
| Aportar $500 | Ana | 1 | [e45fdf3c…02d1](https://stellar.expert/explorer/testnet/tx/e45fdf3cda87057a9e949037ce09e913f9dcf908160240fe41241a3f61b102d1) |
| Aportar $500 | Beto | 1 | [ff49df06…63d9](https://stellar.expert/explorer/testnet/tx/ff49df068b525f40005004c01759b3d5fa712534d73e3f0cd32d485a6da463d9) |
| Cobrar el bote (neto $2,475) | Ana | 1 | [41fb890b…2e97](https://stellar.expert/explorer/testnet/tx/41fb890b166a1e95eadfaef8bea4d1d992b703a7da0349c965abda945a3c2e97) |
| Aportar $500 | Elena | 2 | [32ade456…e8ef](https://stellar.expert/explorer/testnet/tx/32ade4565f7f2e2d2072dacad83a6b1e1045cdab868a5fcdeac4407f8234e8ef) |
| Aportar $500 | Carla | 2 | [8d4ee45f…0282](https://stellar.expert/explorer/testnet/tx/8d4ee45f0ff45dd86d9338a9eee505b9f241cd38965c6def55f60e1c22ca0282) |
| Aportar $500 | Beto | 2 | [6954c245…7842](https://stellar.expert/explorer/testnet/tx/6954c24547eaedd381a46721fdd1052fd3e9c39fb00148318425c6b25d6e7842) |
| Aportar $500 | Ana | 2 | [85e6f912…ac22](https://stellar.expert/explorer/testnet/tx/85e6f912e9d7ea71111743eb7f062a8b724b1bbc824f75e0705f402efab5ac22) |
| Aportar $500 | Diego | 2 | [953ee5d6…3a0f](https://stellar.expert/explorer/testnet/tx/953ee5d61ab8d1bb2e6ce4e3a2b942f8f03b62b14e0c08cb903d8bbd7ac43a0f) |
| Cobrar el bote (neto $2,475) | Beto | 2 | [4bc54e12…75b0](https://stellar.expert/explorer/testnet/tx/4bc54e124fce7bb46a5adca0ee19a6f4054ed1b0743833a7f52086493ad175b0) |
| Aportar $500 | Beto | 3 | [52c1a1fc…6c35](https://stellar.expert/explorer/testnet/tx/52c1a1fcc38cf9834124bea4f26b414a6f22b3c1b9a3b8dc44df6a3ab9bc6c35) |
| Aportar $500 | Ana | 3 | [3151baad…211b](https://stellar.expert/explorer/testnet/tx/3151baad20178bca0f370231a7e1ce891110fdab13f47793a32aedea6d8f211b) |
| Aportar $500 | Diego | 3 | [4a720766…8a25](https://stellar.expert/explorer/testnet/tx/4a720766b2ed282830f02847ac679d5bd909bc4d23df2aa8ac1d70bca2ac8a25) |
| Aportar $500 | Elena | 3 | [4a37408a…f682](https://stellar.expert/explorer/testnet/tx/4a37408ad19799d23d72d467aed8d6e1ea8526292ac09ddfbecc8c0a5f86f682) |
| Aportar $500 | Carla | 3 | [081bd993…8be0](https://stellar.expert/explorer/testnet/tx/081bd99381d27964e9b4d7ddda9050f784524b775094812d0fabf5e9e8668be0) |
| Cobrar el bote (neto $2,475) | Carla | 3 | [08941885…0253](https://stellar.expert/explorer/testnet/tx/08941885d86d6dee4b9972ea14998e695c4a6f79c6eafd14e29325f706f90253) |
| Aportar $500 | Ana | 4 | [52a9bbc0…d3cb](https://stellar.expert/explorer/testnet/tx/52a9bbc011795fba37b6f903dcb2882fbfdcdb8b507cb952aaef71683366d3cb) |
| Aportar $500 | Beto | 4 | [83cfc618…2dbc](https://stellar.expert/explorer/testnet/tx/83cfc6184672a758eed35dd901e9bbf083c08dcac3608bfd1505063702a62dbc) |
| Aportar $500 | Diego | 4 | [55c60d14…b419](https://stellar.expert/explorer/testnet/tx/55c60d1410f78d770ef394b670fb73591cfc1aa45fb1c6e968399dc5af34b419) |
| Aportar $500 | Elena | 4 | [f7d4f394…0d4b](https://stellar.expert/explorer/testnet/tx/f7d4f394f03ad939099cd716762ad9b21ac0768a5152f4188ed2cd93d9350d4b) |
| Aportar $500 | Carla | 4 | [81e888a6…feda](https://stellar.expert/explorer/testnet/tx/81e888a6229fac9594e9e2268d6ebc4053580c0079f4cb773b50aedf27f4feda) |
| Cobrar el bote (neto $2,475) | Diego | 4 | [85c63571…890f](https://stellar.expert/explorer/testnet/tx/85c63571b01e05c485abe370d4dd156014a94fb3294c81325064d202ee70890f) |
| Aportar $500 | Carla | 5 | [61e3fb71…3b82](https://stellar.expert/explorer/testnet/tx/61e3fb7167db03095ce6c6fca91f28651b95fc553e4d05fd6d4c523e2bdd3b82) |
| Aportar $500 | Beto | 5 | [40e46470…0d9b](https://stellar.expert/explorer/testnet/tx/40e464704ed4817695127495f6ae5f2561dae1359f96ed8269b5259736050d9b) |
| Aportar $500 | Elena | 5 | [d1e29a3e…6ad9](https://stellar.expert/explorer/testnet/tx/d1e29a3e7c53723a3278eee4ab5ffff6250741377deb4bafe1ef21c1aaf86ad9) |
| Aportar $500 | Diego | 5 | [db0fd067…0789](https://stellar.expert/explorer/testnet/tx/db0fd067514dfbe7a7c98efc45ce484b47be73fec20026a7e88d00a7648b0789) |
| Aportar $500 | Ana | 5 | [597ac359…0c6d](https://stellar.expert/explorer/testnet/tx/597ac359cddcd615b4dc62147d8ec1eef6c241f8b48fd97484e4c4add9600c6d) |
| Cobrar el bote (neto $2,475) | Elena | 5 | [0d65e917…78f7](https://stellar.expert/explorer/testnet/tx/0d65e917be748241762ecb982b816c2fe1856f5d7bf6e4aef351436d367d78f7) |
| Recuperar la garantía ($1,750) | Ana | — | [444611a4…86ba](https://stellar.expert/explorer/testnet/tx/444611a4a38f22755dfc2f1f2ad969d6e7100eccbe42489928fc1f002e9086ba) |
| Recuperar la garantía ($1,250) | Beto | — | [7f200304…a9d5](https://stellar.expert/explorer/testnet/tx/7f2003045f79dca1c00b561185c51cb80f40daaf7ebac321c0c396909812a9d5) |
| Recuperar la garantía ($750) | Carla | — | [8b32efa3…358e](https://stellar.expert/explorer/testnet/tx/8b32efa3d7522af31220d1c9c71f310a580a10de8bcadba2de8a0fde2af2358e) |
| Recuperar la garantía ($250) | Diego | — | [92987078…9d5d](https://stellar.expert/explorer/testnet/tx/9298707869e907a8c19a1083bd21a2219adef39e64226ba147ccc91be1229d5d) |
| Recuperar la garantía ($0, la cerró Ana con «Cerrar por Elena») | Elena | — | [4e141c5b…5762](https://stellar.expert/explorer/testnet/tx/4e141c5be6a6df4a5517621a0398c33aa19ebe1d9f1b8eb064f9b6a7bb935762) |

¹ Beto, Carla, Diego y Elena pulsaron "Tomar mi lugar" casi al mismo tiempo; solo entró
Carla y los otros tres vieron "Algo salió mal". El lugar de Beto se tomó desde la consola
del navegador con la misma función del botón (`unirse`), y Diego y Elena con el botón, uno
por uno. Después se añadió a `escribir` (`apps/app-web/src/stellar/circulo.ts`) un
reintento automático con nueva simulación. Los 5 aportes de cada ronda se enviaron al
mismo tiempo y entraron todos sin que el reintento hiciera falta (no hubo avisos de
reintento en la consola), así que ese reintento aún no está probado con un choque real.

Los aportes y cobros se hicieron con los botones "Aportar $500" (y su confirmación) y
"Cobrar el bote" de Mi círculo y Tu turno. Las garantías se devolvieron con
"Recuperar mi garantía" (Mi círculo) y, la de Elena, con "Cerrar por Elena" (El grupo);
cada saldo cuadró (Ana: $8,225 antes y $9,975 después).
