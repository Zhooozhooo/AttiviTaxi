# QA — AttiviTaxi 7.0.6

## Verifiche automatizzate
- Sintassi JS dei file applicativi e degli script inline standalone.
- Assenza della funzione e del pulsante per preparare email di conferma.
- Registrazione immediata con codice di recupero; recupero password e cambio password non alterati.
- Coerenza HTML/JS/CSS tra PWA e standalone.
- Integrità ZIP e SHA256SUMS.

## Verifiche operative su dispositivo ancora necessarie
- Completare registrazione in tre passaggi su iPhone/Safari: non deve aprirsi il client email.
- Verificare login, codice di recupero password, cambio password e riavvio offline della PWA.
- Verificare schede Home, Consuntivo, Impostazioni e demo.

## Ripristino KPI Home
- Controllo presenza delle cinque card, dei relativi ID e della chiamata di aggiornamento nelle tre viste.
- Verifica della parità PWA/standalone e del fatto che il riepilogo agenda «N voci · X € netto» rimanga assente.
- Test manuali ancora necessari: controllo dei KPI su dati reali, passaggio Giorno/Mese/Anno e aggiornamento offline su Safari/iPhone.
