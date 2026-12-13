(()=>{
'use strict';
const q=(title,text,options)=>({title,text,options});
const a=(title,text,steps,areaName,target='',urgent=false,source='')=>({title,text,steps,areaName,target,urgent,source});
const t=(label,next)=>({label,next});
const sources={heat:'https://buderus-de-de.boschtt-documents.com/download/file/file/6720647631.pdf',zodiac:'https://fluidraemea.helpshift.com/hc/de/3-fluidra-pool/faq/72-error-code-display-for-z550iq-heat-pump/',filter:'https://www.desjoyaux.de/faq-pool-filtersystem'};
const trees={
start:q('Was funktioniert nicht?','Wähle das passende Problem. Die App führt dich durch die sicheren Prüfungen.',[t('Internet / WLAN','net'),t('Apple Home / Siri','smart'),t('Beleuchtung in Apple Home','light'),t('Heizung / Warmwasser','heat'),t('Pool','pool'),t('Kamera / Türklingel','cam'),t('Strom, Wasser oder Gas','safety')]),
net:q('Wo tritt das Problem auf?','Teste eine Webseite auf dem iPhone und, wenn möglich, auf einem zweiten Gerät.',[t('Nur ein Gerät','netOne'),t('Nur ein Zimmer','netRoom'),t('Mehrere Geräte im Haus','netLed'),t('Ich weiß es nicht','netLed')]),
netOne:a('WLAN am Gerät prüfen','Wenn andere Geräte Internet haben, liegt es wahrscheinlich nicht am Anschluss.',['Öffne Einstellungen → WLAN. Wähle euer bekanntes Heimnetz.','Schalte WLAN kurz aus und wieder ein. Teste Safari erneut.','Wenn nur eine App nicht funktioniert, teste eine andere App.'],'internet'),
netRoom:a('Repeater prüfen','Direkt an der FRITZ!Box sollte die Verbindung funktionieren.',['Teste das iPhone näher am Router.','Kontrolliere, ob der Repeater 1200 Strom hat.','Wenn kein Update läuft, einmal aus- und wieder einstecken. Warten und erneut testen.','Kein Reset und keine neue Kopplung.'],'internet'),
netLed:q('Was zeigt die FRITZ!Box 6660 Cable?','Schau auf die Vorderseite. Wichtig sind Power/Cable und WLAN.',[t('Power/Cable blinkt länger','netCable'),t('WLAN-Licht ist aus','netWifi'),t('Beide leuchten','netConnected'),t('Keine Anzeige / unklar','netPower')]),
netCable:a('Kabelanschluss prüfen','Die FRITZ!Box sucht die Kabelverbindung oder hat sie verloren.',['Prüfe, ob das Koaxialkabel an Router und Datendose sichtbar fest sitzt.','Wenn kein Update läuft, Router über das Netzteil einmal neu starten.','Einige Minuten warten. Falls Power/Cable weiter blinkt, den Kabelanbieter kontaktieren.'],'internet'),
netWifi:a('WLAN einschalten','Wenn nur WLAN deaktiviert ist, muss der Router nicht zurückgesetzt werden.',['Prüfe zunächst, ob andere LEDs leuchten.','Wenn die WLAN-Funktion tatsächlich aus ist, WLAN-Taste einmal kurz drücken.','WLAN-Licht abwarten, dann iPhone mit dem Heimnetz verbinden.'],'internet'),
netConnected:a('Internetstatus prüfen','WLAN und Kabelverbindung können vorhanden sein, obwohl der Internetzugang gestört ist.',['Öffne im heimischen WLAN http://fritz.box im Browser.','Wenn du die Zugangsdaten hast, Übersicht und System → Ereignisse ansehen.','Fehlermeldungen notieren und ggf. Anbieter kontaktieren. Keine Konfiguration ändern.'],'internet'),
netPower:a('Stromversorgung prüfen','Keine Anzeige kann auch bedeuten, dass LEDs deaktiviert sind.',['Prüfe, ob das Netzteil eingesteckt ist.','Bei einem laufenden Update nicht vom Strom trennen.','Wenn kein Gerät Internet hat und der Router nicht reagiert, Anbieter kontaktieren.'],'internet'),
light:q('Welche Leuchten sind betroffen?','Öffne zuerst Apple Home. Hue ist der Vergleichstest bei einer Störung.',[t('Nur eine Lampe','lightOne'),t('Mehrere / alle Lampen','lightApps'),t('Nur der Funkschalter','lightSwitch')]),
lightOne:a('Einzelne Lampe prüfen','Zuerst Stromversorgung und direkte Bedienung testen.',['Normalen Wandschalter auf Ein stellen.','Lampe zuerst über Home testen; bei fehlender Antwort dieselbe Lampe in Hue prüfen.','Wenn sie dort nicht erreichbar ist, nicht aus der App löschen. Bei Defekt passende Hilfe holen.'],'light'),
lightSwitch:a('Hue-Schalter prüfen','Wenn die Lampe in der App reagiert, ist der Schalter möglicherweise das Problem.',['Lampe zunächst über Home und bei Bedarf zum Vergleich in Hue testen.','Hue → Einstellungen → Zubehör öffnen und Schalter auswählen.','Falls angezeigt, Batteriestand prüfen. Nur die zum Modell passende Batterie wechseln.'],'light'),
lightApps:q('Funktioniert das Licht in der Hue-App?','Vergleiche Hue und Apple Home.',[t('Ja, Hue funktioniert','smartHome'),t('Nein, Hue geht auch nicht','hueBridge'),t('Hue-App nicht verfügbar','hueBridge')]),
hueBridge:q('Was zeigt die weiße Hue Bridge?','Prüfe die drei kleinen blauen Statusleuchten.',[t('Stromlicht fehlt','huePower'),t('Mittlere Leuchte fehlt','hueLan'),t('Rechte Leuchte fehlt','hueInternet'),t('Alle leuchten / unklar','hueRestart')]),
huePower:a('Netzteil kontrollieren','Die Bridge benötigt eine Stromversorgung.',['Prüfe den Netzstecker und den Anschluss der Bridge von außen.','Wenn keine Anzeige und keine Reaktion vorhanden ist, Netzteil oder Bridge prüfen lassen.'],'light'),
hueLan:a('LAN-Verbindung kontrollieren','Die mittlere LED zeigt die Netzwerkverbindung an.',['Prüfe das Netzwerkkabel an Bridge und FRITZ!Box.','Teste, ob das Heimnetz funktioniert.','Hue-App erneut öffnen. Keine Bridge löschen.'],'light'),
hueInternet:a('Internetverbindung kontrollieren','Die rechte LED zeigt die Internetverbindung an.',['Teste Internet im heimischen WLAN.','Prüfe die Hue-App und mögliche Updates.','Bei anhaltendem Problem die Gerätehilfe hier in der App nutzen.'],'light'),
hueRestart:a('Bridge neu starten','Nur neu starten, nicht zurücksetzen.',['Wenn kein Update läuft, Netzteil kurz trennen.','Wieder anschließen und warten, bis die Statusleuchten stabil sind.','Hue-App testen. Keine Reset-Taste drücken.'],'light'),
smart:q('Wobei brauchst du in Apple Home Hilfe?','Apple Home ist die zentrale Bedienoberfläche des Hauses. Prüfe zuerst die Home-App.',[t('Geräte, Räume oder Szenen bedienen','smartControl'),t('Siri versteht mich nicht','smartSiri'),t('Apple Home: Keine Antwort','smartScope'),t('Zuhause fehlt oder Fernzugriff geht nicht','smartAccess'),t('HomePod reagiert nicht','smartPod')]),
smartControl:a('Apple Home bedienen','Die eingebundenen Geräte werden über Home und Siri gesteuert.',['Home öffnen und „Zuhause“ wählen.','Gerätesymbol zum Schalten und Gerätenamen für weitere Regler antippen.','Vorhandene Szenen und Räume in der Home-App auswählen.'],'smart','guideAppleHome'),
smartScope:q('Wie viele Geräte antworten nicht?','Teste in Home auch ein Gerät aus einem anderen Raum oder von einem anderen Hersteller.',[t('Nur Hue-Lampen','light'),t('Nur Kamera / Türklingel','cam'),t('Mehrere unterschiedliche Geräte','smartHome'),t('Nur ein anderes Gerät / unklar','smartHome')]),
smartAccess:a('Apple Home und Steuerzentrale prüfen','Fernzugriff und die bestehende Freigabe hängen von der Home-Einrichtung ab.',['Prüfe, ob das richtige Zuhause geöffnet und Home in iCloud aktiviert ist.','Unter Einstellungen des Zuhauses die Steuerzentralen prüfen.','Bei fehlender Berechtigung die zuständige Person ansprechen. Keine Geräte löschen oder neu einrichten.'],'smart','homeHub'),
smartSiri:q('Reagiert die Geräte-Kachel in Apple Home?','Öffne die Home-App und tippe die betroffene Lampe an.',[t('Ja','smartName'),t('Nein','smartHome')]),
smartName:a('Siri-Gerätename prüfen','Das Gerät ist erreichbar; wahrscheinlich betrifft das Problem die Sprachsteuerung.',['Verwende den exakten Gerätenamen und Raum aus Apple Home.','Teste einen einfachen Siri-Befehl.','Wenn Siri generell nicht reagiert, HomePod prüfen.'],'smart'),
smartHome:a('Apple Home prüfen','Wenn die Hersteller-App funktioniert, ist der Fehler eher in Apple Home oder der Steuerzentrale.',['iPhone mit dem Heim-WLAN verbinden und Bluetooth einschalten.','Home-App erneut öffnen. Prüfe, ob mehrere Hersteller betroffen sind.','Unter Einstellungen des Zuhauses die Steuerzentrale prüfen und Warnmeldungen ansehen.','Keine Geräte aus dem Zuhause löschen.'],'smart','smartHomeUnavailable',false,'https://support.apple.com/de-de/102056'),
smartPod:a('HomePod neu starten','Wenn der HomePod nicht reagiert, zuerst in der Home-App nachsehen, ob gerade ein Update läuft.',['Home-App öffnen → HomePod → Einstellungen → HomePod zurücksetzen → HomePod neu starten (nicht entfernen).','Alternativ, wenn kein Update läuft: Netzstecker ziehen, 15 Sekunden warten, wieder einstecken.','Drehendes weißes Licht zeigt den Start. Danach erneut testen.'],'smart','',false,'https://support.apple.com/de-de/101607'),
heat:q('Was fehlt?','Die Heizung wird über die Buderus RC35 bedient.',[t('Räume bleiben kalt','heatCheck'),t('Kein warmes Wasser','heatWater'),t('Fehlercode am Display','heatError')]),
heatCheck:q('Was steht auf dem RC35-Display?','Die Betriebsart steht unter der Temperatur. Sommerbetrieb und Nachtbetrieb haben unterschiedliche Ursachen.',[t('Sommerbetrieb','heatSummer'),t('Nachtbetrieb','heatMode'),t('Automatik Tag, aber kalt','heatScope'),t('Fehler / unbekannt','heatError')]),
heatScope:q('Wo bleibt es kalt?','Prüfe kurz einen zweiten Raum. Heizkörper können im normalen Betrieb zeitweise kühl sein.',[t('Nur ein Raum','heatRoom'),t('Mehrere Räume','heatTemp')]),
heatRoom:a('Den betroffenen Raum prüfen','Wenn andere Räume warm werden, prüfe zuerst die Bedienung in diesem Raum.',['Falls ein Heizkörperthermostat vorhanden ist, prüfen, ob es geschlossen oder auf Frostschutz steht. Bei Bedarf auf die gewohnte Temperatur stellen.','Thermostat und Heizkörper nicht mit Vorhängen oder Möbeln verdecken.','Zeit zum Aufwärmen geben. Bleibt nur dieser Raum kalt, den Heizungsservice mit dieser Beobachtung kontaktieren.'],'heat','dial'),
heatSummer:a('Sommerbetrieb verstehen','Die Raumheizung wartet wegen der Außentemperatur. Ein höherer Raum-Sollwert allein hebt diese Sperre nicht unbedingt auf.',['Unter So-/Wi-Schwelle die vorhandene Umschalttemperatur ansehen. Den Wert zunächst unverändert lassen.','Wenn du vorübergehend heizen möchtest: die Sonnentaste für manuellen Tagbetrieb verwenden.','Sobald der normale Zeitplan wieder gelten soll, AUT drücken.'],'heat','season'),
heatMode:a('Nachtbetrieb und Heizzeiten prüfen','Im Nachtbetrieb wird die Raumtemperatur abgesenkt. Das ist zunächst keine Störung.',['Uhrzeit und Wochentag auf dem RC35 mit der tatsächlichen Zeit vergleichen.','Im Schaltprogramm nachsehen, wann die nächste Tagphase beginnt.','Soll es schon jetzt wärmer werden, die Sonnentaste drücken. Für den normalen Zeitplan später wieder AUT wählen.'],'heat','schedule'),
heatTemp:a('Gewünschte Temperatur prüfen','Prüfe, ob Heizbedarf besteht.',['Solltemperatur mit tatsächlicher Raumtemperatur vergleichen.','Ist es zu kalt, Anleitung zur vorübergehenden Temperaturänderung öffnen.','Falls Heizkörperthermostate vorhanden sind, prüfen, ob sie geöffnet sind. Nach einer Änderung Zeit zum Aufwärmen geben.','Bleiben mehrere Räume trotz Heizbedarf kalt, Fehleranzeige und Uhrzeit notieren und den Heizungsservice kontaktieren.'],'heat','dial'),
heatWater:a('Warmwasser prüfen','Zuerst feststellen, ob nur eine Zapfstelle betroffen ist.',['An einem zweiten Wasserhahn prüfen.','RC35 auf Fehlermeldung kontrollieren.','Falls nötig die Anleitung zur einmaligen Warmwasser-Nachheizung öffnen.','Bei anhaltender Störung Heizungsservice verständigen.'],'heat','water'),
heatError:a('Heizungsservice kontaktieren','Eine Störung kann nicht allein aus dem Symptom sicher diagnostiziert werden.',['Fehlercode und Display fotografieren oder notieren.','Keine Verkleidung öffnen, keine Sicherheitsfunktion überbrücken.','Heizungsservice kontaktieren.'],'heat'),
pool:q('Welches Poolproblem liegt vor?','Die Anleitung bezieht sich auf PF.I 181 / P18, Zodiac Z550 iQ MD5 und JD SEL Premium.',[t('Pumpe läuft nicht / kein Wasserfluss','poolFrost'),t('Wasser grün / trüb / Werte falsch','poolWater'),t('Wärmepumpe heizt nicht','poolZodiac'),t('Redox / Salzanlage meldet Fehler','poolSalt'),t('Filter reinigen','poolFilter'),t('Pool ein- oder auswintern','poolSeason')]),
poolSeason:q('Was möchtest du vorbereiten?','Filterung, Wärmepumpe, Elektrolyse und Mess-/Dosieranlage werden getrennt betrachtet.',[t('Aktiver Winterbetrieb','poolWinterActive'),t('Pool stilllegen','poolWinterShutdown'),t('Im Frühjahr wieder in Betrieb nehmen','poolSpring')]),
poolWinterActive:a('Aktive Überwinterung vorbereiten','Eine intakte Filterpumpe bleibt in Betrieb. Bei Frostgefahr gilt Dauerbetrieb, nicht bei einer eingefrorenen oder defekten Anlage.',['Wasserstand und Filter kontrollieren. 30-µm-Filter verwenden, falls passend und vorhanden.','Unter 15 °C Elektrolyse abschalten. Wärmepumpe und Dosier-/Messanlage fachgerecht einwintern lassen.','Den Winterplan und die laufende Wasserpflege in der Anleitung prüfen.'],'pool','winterActive'),
poolWinterShutdown:a('Stillgelegte Winteranlage','Die Filterpumpe darf in einer entleerten oder stillgelegten Anlage nicht gestartet werden.',['Poolservice mit Absenkung, Ausbau, Entleerung und Frostschutz beauftragen.','Wasserstand und Abdeckung von außen kontrollieren.'],'pool','winterShutdown'),
poolSpring:a('Auswinterung vorbereiten','Die Wiederinbetriebnahme muss zur tatsächlichen Installation passen.',['Poolservice prüft Dichtungen, Leitungen, Pumpe und Wärmepumpe.','pH- und Redoxsonden kalibrieren lassen. Dosieranlage prüfen lassen.','Wasserwerte messen; Elektrolyse erst bei über 15 °C und ausreichendem Wasserfluss freigeben.'],'pool','springStart'),
poolFrost:q('Besteht Frostgefahr oder könnte die Anlage eingefroren sein?','Bei Frost ist ein Pumpenausfall besonders kritisch.',[t('Ja / unsicher','poolUrgent'),t('Nein','poolFlow')]),
poolUrgent:a('Jetzt Poolservice verständigen','Bei Frost und fehlendem Durchfluss besteht die Gefahr von Frostschäden.',['Nicht versuchen, eine eingefrorene oder defekte Pumpe zu starten.','Keine elektrischen Anschlüsse, Ventile oder unbekannten Einstellungen verändern.','Poolservice umgehend kontaktieren.'],'pool','filterNoFlow',true),
poolFlow:q('Was beobachtest du an der Rücklaufdüse?','Nur von außen prüfen.',[t('Pumpe läuft, Wasser kommt kaum','poolFilter'),t('Kein Geräusch / Pumpe aus','poolPump'),t('Lautes Geräusch / Schutzschalter ausgelöst','poolStop')]),
poolFilter:a('Filter und Wasserstand prüfen','Ein zugesetzter Filtersack oder zu niedriger Wasserstand kann den Durchfluss reduzieren.',['Wasserstand am Skimmer kontrollieren.','Pumpe am bekannten Filtrationsschalter stoppen und automatischen Wiederanlauf verhindern. Erst dann Vorfilterkorb und Filtersack nach der bebilderten Anleitung reinigen.','Nach korrektem Einsetzen prüfen, ob der Durchfluss zurückkehrt.'],'pool','filterClean'),
poolPump:a('Betriebsart und Laufzeit ansehen','Eine geplante Filterpause ist nicht automatisch ein Defekt.',['Am bekannten Filtrationsschalter prüfen, ob Stopp, Manuell oder Automatik gewählt ist. Die Beschriftung muss mit der Anleitung übereinstimmen.','Bei Automatik die Uhrzeit und die nächste programmierte Laufphase ansehen.','Wenn die Pumpe während einer vorgesehenen Laufphase stillsteht, brummt oder kein Wasser fördert, nicht mehrfach starten und den Poolservice kontaktieren.'],'pool','filterTimer'),
poolStillNoFlow:a('Durchfluss fehlt weiterhin','Wenn Wasserstand, Vorfilter und Filtersack in Ordnung sind, ist eine technische Prüfung nötig.',['Pumpe nicht ohne Wasserförderung weiterlaufen lassen. Am eindeutig bekannten Bedienungsschalter stoppen.','Geräusch, Display und Wasserstand notieren oder fotografieren.','Dem Poolservice sagen, dass die Reinigung bereits erfolglos geprüft wurde. Bei Außenfrost sofort melden.'],'pool','filterNoFlow'),
poolStop:a('Pumpe prüfen lassen','Bei ungewöhnlichen Geräuschen oder wiederholt ausgelöstem Schutzschalter nicht weiter experimentieren.',['Keine Gehäuse öffnen.','Die Anlage durch einen Fachbetrieb prüfen lassen. Bei Frostgefahr umgehend melden.'],'pool','filterNoFlow',true),
poolWater:a('Wasserwerte messen','Nicht baden, solange die Qualität unklar ist.',['Freies Chlor, pH und Salz unabhängig messen.','Messwerte in der App eingeben.','Nicht auf Verdacht mehrere Chemikalien zugeben; Fachbetrieb bei deutlicher Abweichung kontaktieren.'],'pool','waterPanel'),
poolZodiac:q('Was zeigt die Z550 iQ?','Prüfe Display und Rücklaufdüse. Eine eingewinterte Anlage bleibt ausgeschaltet.',[t('Fehlercode oder rotes Licht','poolZodiacCode'),t('Kein Wasserfluss','poolFrost'),t('Solltemperatur schon erreicht','poolZodiacReady'),t('Kein Fehler, trotzdem kalt','poolZodiacHeat'),t('Die Anlage ist eingewintert','poolZodiacWinter')]),
poolZodiacCode:a('Fehlercode gezielt prüfen','Der Code steht auf dem Bedienfeld der Wärmepumpe.',['Den vollständigen Code einschließlich einer Zahl nach E18 notieren.','Die Fehlercodetabelle öffnen und den angezeigten Code auswählen.','Bei E05 zuerst Wasserstand und Filterdurchfluss prüfen. Bypass und elektrische Teile bleiben Sache des Fachbetriebs.'],'pool','zodiacCodes',false,sources.zodiac),
poolZodiacReady:a('Die Heizung macht eine Pause','Wenn das Wasser den Sollwert erreicht hat, muss die Wärmepumpe gerade nicht heizen.',['Gemessene Wassertemperatur und eingestellten Sollwert vergleichen.','Warten, bis wieder Heizbedarf entsteht. Die Filtration weiter nach ihrem normalen Plan betreiben.'],'pool','zodiacLights'),
poolZodiacHeat:a('Wasserfluss und Heizbedarf prüfen','Die Wärmepumpe heizt nur, wenn Wasser durch sie fließt und die Temperaturregelung Wärme anfordert.',['Rücklaufdüse beobachten und Solltemperatur am Display ansehen.','Nach einem normalen Start zunächst die Startverzögerung von etwa zwei Minuten abwarten. Nicht mehrfach aus- und einschalten.','Luftansaugung und den Luftauslass oben von außen auf Hindernisse prüfen.','Das Aufwärmen des gesamten Beckens braucht deutlich länger als wenige Minuten. Bei Stillstand trotz Heizbedarf oder einer Meldung den Poolservice kontaktieren.'],'pool','zodiacCold'),
poolZodiacWinter:a('Eingewinterte Wärmepumpe ausgeschaltet lassen','Die Ventilstellung und Entwässerung gehören zur Einwinterung.',['Nicht allein durch Einschalten wieder in Betrieb nehmen.','Wiederinbetriebnahme mit dem Poolservice abstimmen.','Frostschutz der Filteranlage getrennt von der Wärmepumpe prüfen.'],'pool','zodiacWinter'),
poolSalt:q('Welches Steuergerät meldet sich?','Salzelektrolyse, Redox-Messung und pH-Dosierung sind drei verschiedene Funktionen.',[t('JD SEL Premium: A01, A15, A16 oder A17','poolSaltAlarm'),t('Redoxregelung: auffällige Werte oder Meldung','poolRedox'),t('pH-Regulierung: auffällige Werte oder Meldung','poolPH'),t('Chlorwert oder pH-Wert stimmt nicht','poolWater')]),
poolPH:a('pH-Regulierung prüfen','Die automatische pH-Regulierung gehört zur laut Rechnung eingebauten JD SEL PREMIUM 60. Das konkrete Reglermodell ist nicht angegeben.',['Meldung notieren und den pH-Wert unabhängig messen.','Kanisterfüllstand nur von außen kontrollieren.','Die integrierte Anleitung zur pH-Regulierung öffnen. Schutzfunktion nicht deaktivieren und keine Dosierung erzwingen.'],'pool','guidePH'),
poolRedox:a('Redoxregelung prüfen','Der Redoxwert ist kein direkt gemessener Chlorwert. Das konkrete Reglermodell ist nicht in der Rechnung angegeben.',['Anzeige und Meldung notieren.','Freies Chlor und pH separat messen.','Die integrierte Hilfe zur Redoxregelung öffnen. Sollwerte nicht auf Verdacht ändern.'],'pool','guideRedox'),
poolSaltAlarm:a('Salzanlage prüfen','Die JD SEL Premium meldet A01, A15, A16 oder A17.',['Fehlercode und Wasserwerte notieren. Filterbetrieb und sichtbaren Rücklauf kontrollieren.','Die Salzanlage benötigt laut Hersteller eine Wassertemperatur über 15 °C. Unter 15 °C abschalten; nicht mit der Filterpumpe verwechseln.','In der integrierten Tabelle oder am Übungsdisplay den Code auswählen. Kein Salz auf Verdacht nachfüllen.','Bei anhaltender Störung den Poolservice verständigen.'],'pool','saltCodes'),
cam:q('Was ist das Problem?','Wenn die Kamera in Apple Home eingebunden ist, prüfe zuerst Home; eufy ist der Vergleichstest.',[t('Livebild in Apple Home fehlt','camHome'),t('Keine Benachrichtigung','camNotifyScope'),t('Kamera / Türklingel offline','camLed'),t('Alle Kameras offline','camLed')]),
camHome:a('Kamerabild in Home prüfen','Nur tatsächlich eingebundene, kompatible Kameras erscheinen in Apple Home.',['Öffne die Kameraansicht in Home.','Wenn kein Bild erscheint, dieselbe Kamera in eufy Security testen.','Wenn eufy funktioniert und Home nicht, die Home-Steuerzentrale prüfen.'],'camera','homeCameraLive'),
camNotifyScope:q('In welcher App fehlen die Meldungen?','Home und eufy verwenden eigene Mitteilungseinstellungen.',[t('Apple Home','camNotifyHome'),t('eufy Security / unklar','camNotify')]),
camNotifyHome:a('Home-Mitteilungen prüfen','Die Kamera muss in Apple Home eingebunden sein.',['In den Einstellungen des Zuhauses „Kameras und Türklingeln“ prüfen.','Aktivitätsmitteilungen und iPhone-Mitteilungseinstellungen für Home kontrollieren.','Fokusmodus prüfen. Keine Sicherheits- oder Aufnahmebedingungen ungeprüft verändern.'],'camera','homeCameraNotifications'),
camLed:q('Welche LED zeigt die HomeBase 2?','Schau auf die Basisstation, nicht auf die Kamera.',[t('Blau dauerhaft','camOne'),t('Rot dauerhaft','camNet'),t('Rot und blau im Wechsel','camUpdate'),t('Andere Anzeige','camUnknown')]),
camOne:a('Einzelnes Gerät prüfen','Die HomeBase ist laut LED eingerichtet.',['Betroffene Kamera in eufy öffnen.','Akkustand prüfen, sofern das Modell einen Akku hat.','Livebild testen. Keine Geräte löschen oder neu koppeln.'],'camera','',false,'https://service.eufy.com/article-description/Learn-About-the-LED-Indicator-Light-Status-on-eufyCam-2-2C-2-Pro-2C-Pro'),
camNet:a('HomeBase-Netzwerk prüfen','Dauerhaft rot bedeutet fehlgeschlagene Netzwerkverbindung.',['Internet im Heim-WLAN testen.','Netzwerkkabel und Stromversorgung der Basis prüfen.','Wenn kein Update läuft, Basis einmal neu starten.','Bei anhaltend rotem Licht eufy-Support kontaktieren.'],'camera','',false,'https://service.eufy.com/article-description/Learn-About-the-LED-Indicator-Light-Status-on-eufyCam-2-2C-2-Pro-2C-Pro'),
camUpdate:a('Firmware-Update läuft','Abwechselnd rot und blau signalisiert ein Update.',['HomeBase am Strom lassen.','Update abwarten und die App erneut öffnen.'],'camera'),
camUnknown:a('Status prüfen','Bei blinkendem Rot oder Blau kann sich die Basis in einem Einrichtungszustand befinden.',['Prüfe in eufy, ob die Basis erreichbar ist.','Keine Sicherheitsmodi ändern, keine neue Kopplung oder Werksreset.','die Gerätehilfe hier in der App nutzen.'],'camera'),
camNotify:a('Mitteilungen kontrollieren','iPhone und eufy-App haben getrennte Benachrichtigungseinstellungen.',['iPhone: Einstellungen → Apps → eufy → Mitteilungen. Erlaubnis, Banner und Sperrbildschirm prüfen.','In eufy die betroffene Kamera oder Klingel öffnen und Benachrichtigungen kontrollieren.','Prüfe, ob ein Fokus die Meldung stummschaltet.','Mit einer freiwilligen Testklingel prüfen. Sicherheitsmodi nicht unüberlegt ändern.'],'camera'),
safety:q('Welche Situation liegt vor?','Bei einer akuten Gefahr gilt immer: Sicherheit zuerst.',[t('Gasgeruch','gas'),t('Wasser tritt aus','leak'),t('Stromausfall','power'),t('Rauch / Funken / Brandgeruch','fire')]),
gas:a('Gebäude verlassen','Bei Gasgeruch keine elektrischen Schalter betätigen.',['Keine Flammen und nicht im Gebäude telefonieren.','Wenn gefahrlos möglich Fenster öffnen. Andere Personen durch Klopfen warnen.','Von draußen Gasnotdienst bzw. bei akuter Gefahr 112 anrufen.'],'safety','',true),
leak:a('Wasserzufuhr stoppen, wenn sicher','Wasser in der Nähe von Elektrik ist gefährlich.',['Nur einen eindeutig bekannten, gefahrlos erreichbaren Absperrhahn schließen.','Bei Wasser an Steckdosen oder elektrischen Geräten Abstand halten.','Sanitärnotdienst kontaktieren. Bei akuter Gefahr 112.'],'safety','',true),
power:a('Umfang des Stromausfalls prüfen','Ist nur ein Gerät, ein Raum oder das ganze Haus betroffen?',['Wenn gefahrlos möglich, andere Geräte oder Nachbarn prüfen.','Keine Abdeckungen am Sicherungskasten öffnen.','Bei unbekannter Ursache oder wiederholt ausgelöstem Schutzschalter Elektriker kontaktieren.'],'safety'),
fire:a('Abstand halten und Hilfe rufen','Rauch, Funken oder Brandgeruch können eine akute Gefahr anzeigen.',['Gefahrenbereich verlassen, andere warnen.','Bei akuter Gefahr 112 wählen.','Keine elektrischen Geräte anfassen.'],'safety','',true)
};
const guideTargets={
netOne:'internetDevice',netRoom:'internetRepeaterRange',netCable:'internetPower',netWifi:'internetWifi',netConnected:'internetNoInternet',netPower:'internetRouterRestart',
lightOne:'lightSingle',lightSwitch:'lightSingle',huePower:'lightIndicators',hueLan:'lightIndicators',hueInternet:'lightIndicators',hueRestart:'lightOffline',
smartName:'smartSiri',smartPod:'smartRestart',
camOne:'cameraOffline',camNet:'cameraRed',camUpdate:'cameraUpdate',camUnknown:'cameraOffline',camNotify:'cameraNotifications',
gas:'Es riecht nach Gas',leak:'Wasser tritt aus',power:'Strom ist ausgefallen'};
for(const [id,target] of Object.entries(guideTargets))if(trees[id]&&!trees[id].target)trees[id].target=target;
for(const node of Object.values(trees))if(node.areaName==='heat')node.source=sources.heat;
for(const id of ['poolFilter','poolPump','poolStillNoFlow'])trees[id].source=sources.filter;
const nextChecks={netOne:'netLed',netRoom:'netLed',lightOne:'lightApps',lightSwitch:'lightApps',smartName:'smartHome',heatMode:'heatTemp',heatSummer:'heatTemp',heatTemp:'heatError',heatWater:'heatError',poolFilter:'poolStillNoFlow',poolPump:'poolStillNoFlow',poolZodiacReady:'poolZodiacHeat'};
const supportNotes={
internet:['Welche Geräte sind betroffen?','Was zeigen Power/Cable und WLAN?','Seit wann fehlt die Verbindung und hat ein Neustart etwas geändert?'],
light:['Eine Lampe, ein Schalter oder das ganze Haus?','Funktioniert die Hue-App oder nur Apple Home nicht?','Welche Statusleuchten zeigt die Bridge?'],
smart:['Welches Gerät zeigt „Keine Antwort“?','Funktioniert es in seiner Hersteller-App?','Welche Meldung zeigt die Home-App beim HomePod?'],
heat:['Anzeige und vollständigen Fehlercode am RC35 notieren.','Sind einzelne Räume oder das ganze Haus betroffen? Funktioniert Warmwasser?','Gewünschte Temperatur, Uhrzeit und Betriebsart bereithalten.'],
pool:['Gerät und vollständige Anzeige notieren.','Läuft Wasser aus der Rücklaufdüse? Wasserstand und Filterzustand beschreiben.','Aktuelle Wasserwerte sowie Außenfrost nennen.'],
camera:['HomeBase-LED, betroffene Kamera und Akkustand notieren.','Funktioniert das Livebild oder fehlen nur Mitteilungen?','Zeitpunkt des letzten funktionierenden Zugriffs bereithalten.'],
safety:['Gefahrenbereich meiden.','Für die zuständige Hilfe beschreiben, was ausgefallen ist und seit wann.']};
const root=$('assistantBody');if(!root)return;
let stack=['start'],result='',returnCard;
try{const saved=JSON.parse(sessionStorage.getItem('householdAssistantV2'));if(Array.isArray(saved)&&saved.length<=20&&saved[0]==='start'&&saved.every(id=>trees[id]))stack=saved}catch{}
const el=(tag,cls,content)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=content;return x};
const button=(label,fn,cls)=>{let b=el('button',cls,label);b.type='button';b.onclick=fn;return b};
const motion=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
function remember(){try{sessionStorage.setItem('householdAssistantV2',JSON.stringify(stack))}catch{}}
function goTo(id){if(!trees[id])return;stack.push(id);result='';draw(true)}
function returnToHelp(){if(returnCard)returnCard.remove();area('help');draw(true);$('assistantPanel').scrollIntoView({block:'start',behavior:motion()})}
function openGuide(node){
area(node.areaName,node.target);
const container=$(node.areaName+'Area');
if(returnCard)returnCard.remove();
returnCard=el('div','assistant-return');returnCard.append(button('‹ Zur Fehlersuche zurück',returnToHelp,'full-width'));container.prepend(returnCard);
if(node.areaName==='heat'&&node.target){heatSelect(node.target,true);return}
let target=node.target?$(node.target):null;
if(!target&&node.target)target=Array.from(container.querySelectorAll('details')).find(d=>d.querySelector('summary')?.textContent.trim()===node.target);
if(target){if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({block:'start',behavior:motion()});const focus=target.querySelector('summary');if(focus)focus.focus({preventScroll:true})}
}
function draw(focus=false){
remember();
const id=stack.at(-1),node=trees[id];root.replaceChildren();root.classList.toggle('urgent',!!node.urgent);
$('assistantProgress').textContent=result==='solved'?'Abgeschlossen':node.options?(stack.length===1?'Themenauswahl':'Frage '+(stack.length-1)):'Deine nächsten Schritte';
const h=el('h3','assistant-title',result==='solved'?'Das funktioniert wieder':node.title);h.tabIndex=-1;root.append(h);
if(result==='solved'){
root.append(el('p','assistant-description','Die Fehlersuche ist abgeschlossen. Bei einem neuen Problem kannst du hier wieder starten.'));
root.append(button('Anderes Problem prüfen',()=>{stack=['start'];result='';draw(true)},'active full-width'));
}else{
root.append(el('p','assistant-description',node.text));
if(node.options){const options=el('div','assistant-options');for(const opt of node.options)options.append(button(opt.label+' ›',()=>goTo(opt.next)));root.append(options)}
else{
const list=el('ol','assistant-steps');for(const item of node.steps)list.append(el('li','',item));root.append(list);
if(node.areaName)root.append(button('Passende Anleitung öffnen ›',()=>openGuide(node),'active full-width'));

if(!node.urgent){
const follow=el('div','assistant-followup');
if(result==='unresolved'){
follow.append(el('h4','','Für die weitere Hilfe'));
const notes=el('ul','assistant-steps');for(const note of supportNotes[node.areaName]||[])notes.append(el('li','',note));follow.append(notes);
follow.append(el('p','small','Diese Angaben helfen dem zuständigen Service. Die App verschickt keine Nachricht.'));
}else{
follow.append(el('p','','Hat es geholfen?'));
const actions=el('div','assistant-options');actions.append(button('Ja, funktioniert wieder',()=>{result='solved';draw(true)}));
actions.append(button(nextChecks[id]?'Noch nicht, weiter prüfen':'Problem besteht weiter',()=>{if(nextChecks[id])goTo(nextChecks[id]);else{result='unresolved';draw(true)}}));follow.append(actions)
}
root.append(follow)
}
}
}
$('assistantBack').disabled=stack.length===1&&!result;$('assistantReset').hidden=stack.length===1&&!result;if(focus)h.focus({preventScroll:true});
}
$('assistantBack').onclick=()=>{if(result)result='';else if(stack.length>1)stack.pop();draw(true)};
$('assistantReset').onclick=()=>{stack=['start'];result='';draw(true)};
$('startAssistant').onclick=()=>{area('help');draw();$('assistantPanel').scrollIntoView({block:'start',behavior:motion()})};
draw();
})();
