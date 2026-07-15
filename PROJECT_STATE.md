# Stav projektu

## 1. Identifikace

* **Název:** Markdown Import (`markdownimport`)
* **Typ:** DokuWiki action plugin
* **Účel:** import Markdown souboru nebo textu ze schránky, převod do nativní syntaxe DokuWiki a vložení do standardního editoru
* **Verze:** 1.0.4 podle `package.json` a `CHANGELOG.md`; `plugin.info.txt` samostatné číslo verze neobsahuje
* **Autor:** `Jaroslav Hykel`; e-mail `jaroslav.hykel@email.cz`
* **Licence:** GPL-2.0-or-later

## 2. Shrnutí

Plugin přidává do standardního editoru DokuWiki tlačítka **Import MD** a **Paste MD**. Importovaný obsah se načítá a převádí lokálně v prohlížeči, bez odesílání na server. Výsledek nahrazuje aktuální výběr nebo se vloží na pozici kurzoru.

Implementován je vlastní vícefázový JavaScriptový převodník pro nadpisy, formátování, seznamy, odkazy, obrázky, citace, blokový i inline kód, tabulky, task listy a další základní Markdown konstrukce. K dispozici je anglická, česká a německá lokalizace, administrační konfigurace, SVG ikony, automatické testy a skript pro sestavení ZIPu.

V repozitáři nejsou nalezeny značky `TODO` nebo `FIXME`, prázdné metody ani deklarované rozpracované funkce. Převodník však záměrně není úplnou implementací CommonMark; známá omezení jsou popsána v `README.md`.

Automatické testy aktuálně procházejí. Integrace nebyla v rámci této analýzy spuštěna proti skutečné instalaci aktuální stabilní DokuWiki ani ověřena automatizovaným testem v prohlížeči.

## 3. Architektura

```text
Markdown soubor / systémová schránka / ruční dialog
  -> browserová UI vrstva v script.js
     -> MarkdownToDokuWikiConverter
        -> blokový parser
           -> rekurzivní inline tokenizer
              -> DokuWiki syntaxe
                 -> insertAtSelection()
                    -> standardní textarea DokuWiki + událost input
```

Serverová část `action.php` registruje hook `TOOLBAR_DEFINE`, vytvoří definice povolených tlačítek a předá JavaScriptu validovanou konfiguraci a lokalizované texty. Samotný obsah dokumentu PHP část nezpracovává.

## 4. Důležité soubory

| Soubor | Účel |
| ------ | ---- |
| `plugin.info.txt` | Metadata pluginu pro DokuWiki. |
| `action.php` | Registrace action pluginu a toolbar tlačítek, validace klientské konfigurace. |
| `script.js` | Převodník Markdownu, práce s výběrem editoru, import souboru, schránka a náhradní dialog. |
| `style.css` | Izolované styly náhradního dialogu pro ruční vložení. |
| `conf/default.php` | Výchozí hodnoty konfigurace. |
| `conf/metadata.php` | Typy a povolené hodnoty pro Configuration Manager. |
| `lang/en/`, `lang/cs/`, `lang/de/` | Anglické, české a německé texty tlačítek, chyb a nastavení. |
| `images/import-md.svg`, `images/paste-md.svg` | Ikony toolbaru. |
| `tests/js/converter.test.js` | Table-driven testy převodu Markdownu. |
| `tests/js/editor.test.js` | Testy vložení do textarea a zachování výběru. |
| `tests/php/action_test.php` | Test registrace hooku, tlačítek, lokalizace a neplatné konfigurace se stuby DokuWiki API. |
| `README.md` | Instalace, použití, konfigurace, omezení, bezpečnost a manuální testovací scénář. |
| `scripts/build-zip.sh`, `scripts/build_zip.py` | Sestavení distribučního ZIPu pomocí Python `zipfile`. |
| `CHANGELOG.md` | Historie verzí 1.0.0 až 1.0.4. |

## 5. Funkce

| Funkce | Implementace | Stav |
| ------ | ------------ | ---- |
| Registrace `TOOLBAR_DEFINE` | `action.php` | **HOTOVO** |
| Podmíněné zobrazení Import MD / Paste MD | `action.php`, `conf/` | **HOTOVO** |
| Lokalizace EN/CS/DE | `lang/en/`, `lang/cs/`, `lang/de/` | **HOTOVO** |
| Import `.md`, `.markdown`, `.txt` s limitem velikosti | `script.js` (`chooseFile`, `isSupportedFile`) | **HOTOVO** |
| Čtení systémové schránky | `script.js` (`pasteClipboard`) | **HOTOVO**, závisí na pravidlech prohlížeče |
| Ruční fallback schránky | `script.js` (`showPasteDialog`) | **HOTOVO** |
| Zachování asynchronně uloženého výběru | `script.js` (`captureSelection`, `insertAtSelection`) | **HOTOVO** |
| Blokový převod Markdownu | `script.js` (`MarkdownToDokuWikiConverter.convert`) | **HOTOVO** v dokumentovaném rozsahu |
| Inline převod včetně `''code''` | `script.js` (`renderInline`) | **HOTOVO** v dokumentovaném rozsahu |
| Bezpečné zachování raw HTML jako textu | `script.js` (`escapeDokuText`) | **HOTOVO** |
| GFM tabulky a task listy | `script.js`, `conf/` | **HOTOVO** |
| Automatické JS a PHP testy | `tests/`, `package.json` | **HOTOVO** |
| Distribuční ZIP | `scripts/`, `dist/markdownimport-1.0.4.zip` | **HOTOVO** |

## 6. Rozpracované části

Žádná část není v kódu explicitně označena jako rozpracovaná. Následující oblasti jsou vědomě omezené:

* Převodník nepokrývá celý CommonMark/GFM. Chybí zejména reference-style odkazy a obrázky, footnotes, definition lists, víceřádkové cíle odkazů a úplná pravidla pro nejednoznačné vnořené delimitery.
* Obrázky se nenahrávají; relativní cesta se pouze vloží jako DokuWiki media ID.
* Číslo, od kterého začíná číslovaný Markdown seznam, se nezachovává.
* Sloupcové zarovnání tabulek je pouze aproximováno mezerami podporovanými DokuWiki.

Doporučený další krok je přidávat podporu pouze podle konkrétních selhávajících dokumentů a ke každé opravě připojit regresní test.

## 7. Chyby a problémy

* **Neúplná parserová kompatibilita:** vlastní parser může u složitého nebo nejednoznačného Markdownu vytvořit jiný výsledek než plný CommonMark parser. Místo rozsáhlého přepisování je vhodné nejprve sestavit sadu reálných problematických vstupů.
* **Chybí reálný integrační test DokuWiki:** PHP test používá lokální stuby tříd `ActionPlugin`, `Event` a `EventHandler`; neověřuje změny API skutečné verze DokuWiki. Doporučení: testovat proti čisté aktuální stabilní instalaci DokuWiki.
* **Chybí automatizovaný browser test:** File API, Clipboard API, Firefox potvrzovací nabídka, dialog a focus jsou ověřitelné pouze v prohlížeči. Doporučení: doplnit Playwright test alespoň pro vložení a fallback; systémová schránka může vyžadovat browser-specific scénář.
* **Verze není v DokuWiki metadatech:** 1.0.4 je uvedena v `package.json` a changelogu, ale `plugin.info.txt` používá pouze datum. To odpovídá běžnému formátu DokuWiki, ale verzi je nutné odvozovat z ostatních souborů.
* **Repozitář nemá commit:** větev `master` nemá žádný commit a všechny projektové soubory jsou podle `git status` nesledované. Další vývoj nemá bezpečný výchozí bod ani historii změn. Commit nebyl vytvořen, protože zadání jej zakazuje.
* **Starší ZIPy v `dist/`:** vedle aktuální verze 1.0.4 zůstávají starší balíčky. Nejde o funkční chybu, ale při distribuci je nutné jednoznačně použít 1.0.4.

V aktuálním automatickém ověření nebyla reprodukována žádná selhávající kontrola.

## 8. Kompatibilita

* **PHP:** zdroj používá `declare(strict_types=1)`, typ `mixed`, typované vlastnosti ve testech a návratové typy; minimem je PHP 8.0. Syntaxe byla ověřena lokálním `php -l`.
* **DokuWiki:** action plugin dědí z `dokuwiki\Extension\ActionPlugin` a registruje `TOOLBAR_DEFINE` přes `dokuwiki\Extension\EventHandler`, což odpovídá modernímu API. Přímá integrace s aktuální stabilní DokuWiki nebyla v této analýze spuštěna.
* **JavaScript:** používá moderní browserová API (`File.text`, Clipboard API, `<dialog>`, `Event`, `selectionStart`/`selectionEnd`). README deklaruje aktuální Firefox a Chromium.
* **Schránka:** přímé čtení vyžaduje HTTPS/localhost a souhlas prohlížeče; Firefox může po kliknutí zobrazit dočasnou volbu Vložit. Při odmítnutí se otevře ruční dialog.
* **Runtime závislosti:** na produkční DokuWiki nejsou potřeba Node.js, Python, Composer ani síťové CDN. Node.js slouží testům a Python 3 sestavení ZIPu.

## 9. Testování

Automatické testy existují a dne 2026-07-15 byly spuštěny s těmito výsledky:

* `npm test`: **57/57 JS testů prošlo** (49 převodník, 8 editor).
* `npm run test:php`: **PHP action test prošel**.
* `npm run lint`: **JavaScript syntaxe a kontrolované PHP soubory bez syntaktických chyb**.
* `unzip -t dist/markdownimport-1.0.4.zip`: **ZIP bez chyb**.

Ruční ověření je popsáno v `README.md`. Minimálně je potřeba v reálné DokuWiki ověřit obě tlačítka, vložení a nahrazení výběru, opakovaný import stejného souboru, přístup ke schránce i fallback, české, anglické a německé UI, chyby souboru, bezpečnost raw HTML a Firefox/Chromium.

## 10. Vytvoření instalačního ZIP balíčku

Repozitář obsahuje všechny základní distribuční soubory: `plugin.info.txt`, `action.php`, `script.js`, `style.css`, `conf/`, `lang/`, ikony, README, changelog a licenci.

Aktuální ZIP se vytvoří z kořene repozitáře:

```sh
./scripts/build-zip.sh
```

Shell skript spustí `python3 scripts/build_zip.py`. Výstup je `dist/markdownimport-1.0.4.zip` s kořenovým adresářem `markdownimport/`. Vývojové soubory `tests/`, `scripts/` a `package.json` se do instalačního balíčku nezahrnují. CI konfigurace v repozitáři není.

Před distribucí spustit:

```sh
npm test
npm run test:php
npm run lint
./scripts/build-zip.sh
unzip -t dist/markdownimport-1.0.4.zip
```

## 11. Další kroky

1. Ověřit verzi 1.0.4 v čisté aktuální stabilní DokuWiki na PHP 8.x.
2. Přidat automatizovaný browser test importu, vložení do výběru a ručního clipboard fallbacku.
3. Sbírat reálné Markdown dokumenty, doplňovat regresní testy a rozšiřovat parser pouze podle potvrzených chyb.
4. Pro distribuci ponechat nebo publikovat jednoznačně aktuální ZIP 1.0.4.

## 12. Kontext pro pokračování

### PROMPT PRO POKRAČOVÁNÍ

Pracuješ na DokuWiki action pluginu `markdownimport` verze 1.0.4. Plugin přidává do standardního editoru tlačítka Import MD a Paste MD, zpracovává obsah lokálně v prohlížeči, převádí Markdown vlastní JavaScriptovou třídou `MarkdownToDokuWikiConverter` a vkládá DokuWiki syntaxi na uloženou pozici výběru.

Aktuální automatické testy procházejí: 49 testů převodníku, 8 testů editoru a PHP test registrace toolbaru a lokalizačních klíčů. Aktuální instalační balíček je `dist/markdownimport-1.0.4.zip`. Parser je záměrně omezený a není plnou implementací CommonMark. Největší technická mezera je absence testu proti skutečné DokuWiki a automatizovaného browser testu.

Nejbližší úkol: nejprve ověř plugin 1.0.4 v čisté aktuální stabilní DokuWiki, zaznamenej přesnou verzi DokuWiki/PHP/prohlížeče a pro každý nalezený problém přidej minimální regresní test před opravou.

Jako první projdi `README.md`, `action.php`, hlavní třídu a UI funkce v `script.js`, testy v `tests/` a historii oprav v `CHANGELOG.md`. Neměň vlastní parser bez konkrétního vstupu a očekávaného DokuWiki výstupu.
