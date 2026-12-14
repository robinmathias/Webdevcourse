# Kodutöö 4

Kasuta Node.js 24 või uuemat ning PostgreSQL-i. Käivita projekti kaustas esimesel korral `npm ci` ja seejärel `npm run dev`. Ava http://localhost:5173 ja loo konto nupuga Signup.

Windowsis otsib database.js PostgreSQL 18 programme vaikekaustast. Teise asukoha korral määra enne käivitamist PowerShellis näiteks `$env:PGBIN = 'C:\Program Files\PostgreSQL\17\bin'`. Linuxis ja macOS-is peavad initdb ja pg_ctl olema PATH-is või määra PGBIN.

Esimene käivitus loob .env faili, juhuslikud saladused ja kohaliku PostgreSQL-i andmekausta .pgdata. Port on 55434. Olemasoleva serveri kasutamiseks loo enne esimest käivitust ise .env, kus on eraldi ridadel DATABASE_URL ja JWT_SECRET. Kasuta pikka juhuslikku võtit. Ära lisa .env ega .pgdata versioonihaldusse.

Ctrl+C peatab Vite ja API. Kohaliku andmebaasi peatamiseks käivita projekti kaustas PowerShellis `& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D .pgdata stop`.

## Kuidas postituse muutmine käib?

Kui avad postituse aadressil `/posts/7`, annab ruuter komponendile `Post.vue` ID 7. Komponent küsib funktsiooni `request` kaudu serverilt postituse teksti. Salvestamisel saadab sama funktsioon päringu `PUT /api/posts/7`. Express kontrollib küpsist, ID-d ja teksti. PostgreSQL muudab vastava rea ning tagastab selle. Eduka vastuse järel avab Vue avalehe ja `Home.vue` küsib uuendatud loendi.

## Rakenduse töö

Vue Router kontrollib kaitstud lehtede avamisel seanssi. Vite suunab /api päringud Expressile pordil 3000. Server kontrollib JWT allkirja ja aegumist. JWT on HttpOnly küpsises kaks tundi. Logout eemaldab küpsise. Paroolist salvestatakse scrypt-räsi koos juhusliku soolaga.

Server loob käivitumisel tabelid hw4_users ja hw4_posts. Kõik sisselogitud kasutajad jagavad sama postituste loendit. Delete all kustutab kinnitamise järel kõik postitused.

## Kontroll

- `npm run build` kompileerib Vue rakenduse.
- `npm test` kontrollib API-t töötava andmebaasiga ajutises skeemis. Test vajab skeemi loomise õigust ja vaba porti 31987.
