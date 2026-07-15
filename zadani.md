# Zadání: DokuWiki plugin Markdown Import

Vytvoř kompletní, instalovatelný plugin pro DokuWiki, který umožní importovat Markdown do právě otevřeného editačního pole a převede jej do nativní syntaxe DokuWiki.

## 1. Základní informace

* Název pluginu: `markdownimport`
* Typ pluginu: DokuWiki action plugin
* Cílové prostředí: aktuální stabilní DokuWiki
* PHP: PHP 8.0 nebo novější
* JavaScript: moderní JavaScript podporovaný běžnými aktuálními prohlížeči
* Licence: GPL-2.0-or-later, případně licence kompatibilní s DokuWiki
* Plugin nesmí upravovat soubory jádra DokuWiki.
* Dodržuj současná doporučení pro vývoj DokuWiki pluginů.

Dokumentace:

* Syntaxe DokuWiki: https://www.dokuwiki.org/wiki:syntax
* Vývoj pluginů: https://www.dokuwiki.org/devel:plugins
* Action pluginy: https://www.dokuwiki.org/devel:action_plugins
* Editor toolbar: https://www.dokuwiki.org/devel:toolbar
* Událost TOOLBAR_DEFINE: https://www.dokuwiki.org/devel:event:toolbar_define

Před implementací prostuduj uvedenou dokumentaci. Nepoužívej zastaralé API, pokud je v aktuální DokuWiki dostupná doporučená alternativa.

## 2. Funkční požadavky

Plugin přidá do editační lišty DokuWiki dvě samostatná tlačítka:

1. `Import MD`
2. `Paste MD`

Tlačítka se zobrazí pouze na stránce s dostupným standardním editačním polem DokuWiki.

### 2.1 Tlačítko Import MD

Po kliknutí na tlačítko `Import MD`:

1. Otevři systémový dialog pro výběr souboru.
2. Povol soubory:

   * `.md`
   * `.markdown`
   * `.txt`
3. Načti soubor jako text v UTF-8.
4. Odstraň případný UTF-8 BOM.
5. Převeď Markdown na syntaxi DokuWiki.
6. Vlož převedený text do aktuálně otevřeného editačního pole:

   * na aktuální pozici kurzoru;
   * pokud je označen text, označený text nahraď;
   * zachovej obsah před a za místem vložení;
   * po vložení nastav kurzor za vložený text;
   * vrať focus do editoru;
   * vyvolej potřebnou událost `input` nebo `change`, aby DokuWiki a případné další pluginy zaznamenaly změnu.
7. Neodesílej obsah souboru na server.

Při opakovaném výběru stejného souboru musí import opět fungovat. Po dokončení proto správně resetuj hodnotu skrytého file inputu.

### 2.2 Tlačítko Paste MD

Po kliknutí na tlačítko `Paste MD`:

1. Přečti textový obsah systémové schránky.
2. Převeď Markdown na syntaxi DokuWiki.
3. Vlož převedený text na aktuální pozici kurzoru stejným způsobem jako při importu souboru.
4. Neodesílej obsah schránky na server.

Použij Clipboard API pouze jako reakci na přímou uživatelskou akci.

Pokud přístup ke schránce není dostupný nebo je zamítnut:

* zobraz lokalizovanou a srozumitelnou chybovou zprávu;
* nabídni náhradní dialog s textovým polem, do kterého může uživatel Markdown vložit ručně;
* po potvrzení obsah převeď a vlož do editoru.

Prázdný obsah schránky nesmí způsobit chybu. Zobraz pouze informaci, že schránka neobsahuje text.

## 3. Převod Markdownu

Převodník vytvoř jako samostatnou, testovatelnou JavaScriptovou komponentu bez přímé závislosti na DOM.

Doporučené rozhraní:

```javascript
export class MarkdownToDokuWikiConverter {
    /**
     * @param {string} markdown
     * @returns {string}
     */
    convert(markdown) {
        // ...
    }
}
```

Pokud build systém DokuWiki neumožňuje přímé použití ES modulů, přizpůsob implementaci DokuWiki, ale zachovej oddělení převodní logiky od práce s uživatelským rozhraním.

### 3.1 Povinně podporované konstrukce

Implementuj minimálně následující převody.

#### Nadpisy

```markdown
# Nadpis 1
## Nadpis 2
### Nadpis 3
```

Převeď na odpovídající úrovně nadpisů DokuWiki.

Respektuj rozdíl mezi počtem znaků používaných Markdownem a DokuWiki. Výstup musí odpovídat syntaxi popsané v aktuální dokumentaci DokuWiki.

Podporuj také Setext nadpisy:

```markdown
Nadpis
======

Podnadpis
---------
```

#### Formátování textu

Podporuj:

* tučné písmo;
* kurzívu;
* tučnou kurzívu;
* přeškrtnutí;
* inline code;
* escapované Markdown znaky.

Převod nesmí poškodit text při vnořeném nebo kombinovaném formátování.

#### Odstavce a zalomení řádků

* Zachovej oddělení odstavců.
* Správně zpracuj prázdné řádky.
* Rozlišuj běžné zalomení zdrojového textu a explicitní Markdown hard break.
* Nevytvářej nadbytečné DokuWiki zalomení řádků.

#### Seznamy

Podporuj:

* nečíslované seznamy se značkami `-`, `*` a `+`;
* číslované seznamy;
* vnořené seznamy;
* kombinaci číslovaných a nečíslovaných seznamů;
* pokračování položky na dalším řádku.

Odsazení výstupu musí odpovídat DokuWiki syntaxi.

#### Odkazy

Převeď:

```markdown
[Text odkazu](https://example.com)
<https://example.com>
https://example.com
```

Podporuj:

* externí URL;
* e-mailové odkazy;
* relativní odkazy;
* interní odkazy;
* volitelný title atribut.

Title atribut zachovej pouze tehdy, pokud pro něj existuje rozumný a bezpečný ekvivalent v DokuWiki. Jinak jej ignoruj, aniž by byl poškozen text odkazu.

#### Obrázky

Převeď:

```markdown
![Alternativní text](image.png)
![Alternativní text](https://example.com/image.png)
```

na odpovídající DokuWiki media syntaxi.

Požadavky:

* plugin v první verzi obrázky nenahrává;
* externí URL zůstanou externími URL;
* relativní cesty převeď konzistentním a zdokumentovaným způsobem;
* alternativní text zachovej, pokud to syntaxe DokuWiki umožňuje;
* Markdown title zpracuj pouze tehdy, pokud má jednoznačný ekvivalent.

#### Citace

Převeď jednoduché i vnořené blockquote:

```markdown
> Citace
>> Vnořená citace
```

#### Kód

Podporuj:

* inline code;
* odsazené bloky kódu;
* fenced code bloky s trojitými backticky;
* fenced code bloky s trojitými vlnovkami;
* volitelný jazyk za otevírací značkou.

Příklad:

````markdown
```php
echo "Hello";
```
````

Převeď na odpovídající DokuWiki `code` nebo `file` blok. Jazyk zachovej, pokud jej DokuWiki syntaxe podporuje.

Obsah kódových bloků nesmí být dále interpretován jako Markdown.

#### Horizontální čára

Převeď standardní Markdown horizontální čáry na syntaxi DokuWiki.

#### Tabulky

Podporuj GitHub Flavored Markdown tabulky:

```markdown
| Name | Value |
|------|------:|
| A    | 10    |
```

Požadavky:

* první řádek převeď na hlavičku DokuWiki tabulky;
* oddělovací Markdown řádek nevkládej do výsledku;
* zachovej buňky;
* podporuj escapované svislé čáry;
* pokud je možné rozumně zachovat zarovnání, zachovej jej;
* pokud DokuWiki nemá přímý ekvivalent zarovnání, obsah tabulky nesmí být ztracen.

#### Task list

Převeď:

```markdown
- [ ] Nedokončeno
- [x] Dokončeno
```

Výchozí chování:

* zachovej položku seznamu;
* checkbox převeď na bezpečný textový znak, například `☐` a `☑`;
* nepředpokládej přítomnost jiného DokuWiki pluginu.

#### Escape a speciální znaky

Zajisti, aby běžný text omylem nevytvářel nechtěnou DokuWiki syntaxi.

Zvláštní pozornost věnuj:

* `**`;
* `//`;
* `[[` a `]]`;
* `{{` a `}}`;
* znakům používaným v tabulkách;
* blokům `<code>`, `<file>`, `<nowiki>` a `% %`;
* URL obsahujícím dvojité lomítko.

Nepoužívej jednoduchou posloupnost regulárních výrazů, která rozbije vnořené konstrukce, kódové bloky nebo URL. Použij tokenizaci, parser nebo jasně definovaný vícefázový převod.

## 4. HTML v Markdownu

Výchozí bezpečné chování:

* raw HTML nepřeváděj na aktivní HTML;
* nepoužívej `innerHTML` pro zobrazení importovaného obsahu;
* `<script>`, inline event handlery a podobný obsah se nikdy nesmí spustit;
* raw HTML zachovej jako prostý text nebo jej vlož do bezpečného DokuWiki bloku;
* zvolené chování zdokumentuj.

Převod a vložení musí být bezpečné i pro nedůvěryhodný Markdown soubor.

## 5. Vkládání do editoru

Vytvoř samostatnou funkci například:

```javascript
/**
 * @param {HTMLTextAreaElement} textarea
 * @param {string} text
 */
function insertAtSelection(textarea, text) {
    // ...
}
```

Musí:

* použít `selectionStart` a `selectionEnd`;
* nahradit aktuální výběr;
* zachovat scroll pozici, pokud je to prakticky možné;
* nastavit kurzor za vložený text;
* aktivovat editor;
* emitovat událost `input`;
* fungovat s prázdným editorem;
* fungovat na začátku, uprostřed i na konci textu;
* správně pracovat s Unicode textem;
* nezáviset na konkrétním textu tlačítka nebo jazyku uživatelského rozhraní.

Před otevřením dialogu pro výběr souboru nebo před asynchronním čtením schránky ulož aktuální pozici výběru. Po dokončení asynchronní operace vlož text na původně uložené místo, pokud editor stále existuje.

## 6. Uživatelské rozhraní

Přidej dvě ikony do standardního DokuWiki toolbaru:

* `Import MD`;
* `Paste MD`.

Požadavky:

* každé tlačítko musí mít vlastní ikonu;
* ikony musí být součástí pluginu;
* použij SVG nebo formát doporučený aktuální dokumentací DokuWiki;
* ikony musí být čitelné ve světlém i tmavém vzhledu, pokud je to možné;
* tlačítka musí mít lokalizovaný tooltip;
* ovládání musí být dostupné z klávesnice;
* nepoužívej inline JavaScript v HTML;
* nepoužívej globální proměnné, pokud to není nutné kvůli API DokuWiki.

Nezaváděj vlastní framework. Použij standardní API DokuWiki a čistý JavaScript.

## 7. Lokalizace

Připrav minimálně:

* angličtinu;
* češtinu.

Lokalizuj:

* názvy a tooltipy tlačítek;
* chybu při čtení souboru;
* chybu při překročení maximální velikosti;
* chybu při nepodporovaném typu;
* chybu nebo zamítnutí přístupu ke schránce;
* informaci o prázdné schránce;
* nadpis a tlačítka náhradního dialogu;
* obecnou chybu konverze.

Texty nesmí být natvrdo vložené do JavaScriptu, pokud pro ně lze použít standardní lokalizační mechanismus DokuWiki.

## 8. Konfigurace

Přidej administrační konfiguraci:

```text
max_file_size
```

Výchozí hodnota:

```text
2097152
```

To odpovídá 2 MB.

Dále přidej:

```text
enable_file_import = true
enable_clipboard_import = true
enable_gfm_tables = true
task_list_style = unicode
raw_html_mode = text
```

Požadavky:

* konfiguraci validuj;
* při zakázané funkci se příslušné tlačítko nezobrazí;
* `task_list_style` může podporovat alespoň `unicode` a `plain`;
* `raw_html_mode` v první verzi podporuje bezpečnou hodnotu `text`;
* nepřidávej nefunkční nebo pouze formální konfigurační možnosti.

## 9. Struktura pluginu

Vytvoř standardní strukturu instalovatelného DokuWiki pluginu, například:

```text
markdownimport/
├── action.php
├── plugin.info.txt
├── script.js
├── style.css
├── conf/
│   ├── default.php
│   └── metadata.php
├── lang/
│   ├── en/
│   │   ├── lang.php
│   │   └── settings.php
│   └── cs/
│       ├── lang.php
│       └── settings.php
├── images/
│   ├── import-md.svg
│   └── paste-md.svg
├── tests/
│   ├── js/
│   └── php/
├── README.md
├── CHANGELOG.md
└── LICENSE
```

Strukturu uprav podle aktuálních pravidel DokuWiki, pokud dokumentace vyžaduje jiné umístění nebo pojmenování.

PHP soubory musí používat:

```php
<?php

declare(strict_types=1);
```

kde je to kompatibilní se způsobem načítání DokuWiki pluginů.

Používej:

* typové deklarace;
* návratové typy;
* bezpečné výchozí hodnoty;
* výjimky tam, kde dávají smysl;
* žádné potlačování chyb operátorem `@`;
* žádné úpravy globálních dat mimo standardní plugin API.

Respektuj názvy tříd a dědičnost požadovanou DokuWiki plugin API, i když kvůli kompatibilitě nelze všude použít moderní namespaces.

## 10. Závislosti

Preferuj řešení bez runtime závislosti na CDN.

Nesmí se načítat JavaScript nebo CSS z externího serveru.

Pokud použiješ knihovnu třetí strany:

1. ověř kompatibilní licenci;
2. uveď ji v README a LICENSE/NOTICE;
3. zahrň ji přímo do distribučního balíčku;
4. připni konkrétní verzi;
5. nevkládej celý balík nástrojů, pokud je potřeba jen malá část;
6. zdokumentuj postup aktualizace;
7. zajisti, že výsledný plugin funguje bez Node.js na produkčním serveru.

Node.js může být použit pouze pro vývoj, sestavení a testy. Distribuční ZIP musí obsahovat hotové browserové soubory.

## 11. Testy

### 11.1 Jednotkové testy převodníku

Vytvoř automatické testy minimálně pro:

* prázdný vstup;
* běžný odstavec;
* Unicode a české znaky;
* všechny úrovně nadpisů;
* Setext nadpisy;
* bold, italic a kombinace;
* inline code;
* fenced code;
* kód obsahující Markdown značky;
* nečíslované seznamy;
* číslované seznamy;
* vnořené seznamy;
* blockquote;
* odkazy;
* URL s `https://`;
* obrázky;
* horizontální čáru;
* GFM tabulky;
* escapované znaky;
* task list;
* raw HTML;
* CRLF i LF konce řádků;
* UTF-8 BOM;
* konstrukce obsahující syntaxi `[[...]]` a `{{...}}`;
* poškozený nebo neúplný Markdown.

Použij table-driven testy ve formátu:

```javascript
{
    name: 'Converts level 1 heading',
    input: '# Heading',
    expected: '====== Heading ======'
}
```

Očekávané řetězce ověř podle aktuální syntaxe DokuWiki, nikoliv pouze podle tohoto příkladu.

### 11.2 Testy vložení do editoru

Otestuj:

* vložení do prázdného editoru;
* vložení na začátek;
* vložení doprostřed;
* vložení na konec;
* nahrazení označeného textu;
* výslednou pozici kurzoru;
* vyvolání události `input`;
* zachování původně uložené pozice při asynchronním importu;
* Unicode znaky před pozicí kurzoru.

### 11.3 PHP testy

Otestuj minimálně:

* registraci události toolbaru;
* přidání obou tlačítek;
* skrytí tlačítek podle konfigurace;
* načtení lokalizovaných popisků;
* bezpečné zpracování neplatné konfigurace.

### 11.4 Manuální testovací scénář

Do README přidej postup:

1. Otevřít existující stránku v režimu editace.
2. Umístit kurzor doprostřed textu.
3. Kliknout na `Import MD`.
4. Vybrat testovací `.md` soubor.
5. Ověřit vložení na původní pozici.
6. Označit část textu a import zopakovat.
7. Ověřit nahrazení výběru.
8. Zkopírovat Markdown do schránky.
9. Kliknout na `Paste MD`.
10. Ověřit konverzi a vložení.
11. Zamítnout oprávnění schránky a ověřit náhradní dialog.
12. Ověřit chování v češtině a angličtině.
13. Ověřit funkčnost alespoň v aktuálním Firefoxu a Chromiu.

## 12. Chybové stavy

Plugin musí bezpečně zpracovat:

* uživatel zruší dialog výběru;
* soubor nelze přečíst;
* soubor je příliš velký;
* soubor není textový;
* soubor má nepodporovanou příponu;
* schránka není dostupná;
* přístup ke schránce byl zamítnut;
* schránka je prázdná;
* editor nebyl nalezen;
* editor byl během asynchronní operace odstraněn;
* převodník vyhodí chybu;
* vstup obsahuje nulové znaky nebo neplatné řídicí znaky.

Chyby zobraz uživateli pomocí mechanismu vhodného pro DokuWiki. Technické detaily neposílej běžnému uživateli, ale umožni jejich diagnostiku v konzoli bez zveřejnění obsahu importovaného dokumentu.

Nikdy neloguj celý obsah souboru nebo schránky.

## 13. Bezpečnost a soukromí

* Obsah importovaného souboru ani schránky neposílej na server.
* Nepoužívej externí API.
* Nepoužívej `eval`, `new Function` ani dynamické spouštění kódu.
* Importovaný obsah nevkládej přes `innerHTML`.
* Zabraň spuštění HTML a JavaScriptu obsaženého ve vstupu.
* Nezapisuj importovaný obsah do logu.
* Nevytvářej skryté síťové požadavky.
* V README jasně uveď, že konverze probíhá lokálně v prohlížeči.

## 14. Dokumentace

README musí obsahovat:

* popis pluginu;
* podporované verze DokuWiki a PHP;
* instalaci ze ZIP;
* ruční instalaci;
* použití obou tlačítek;
* konfiguraci;
* podporované Markdown konstrukce;
* známá omezení;
* chování relativních odkazů a obrázků;
* chování raw HTML;
* soukromí a bezpečnost;
* vývojové závislosti;
* sestavení;
* spuštění testů;
* vytvoření distribučního ZIP;
* licenci;
* postup odinstalace.

Přidej také `CHANGELOG.md` s první verzí `1.0.0`.

## 15. Akceptační kritéria

Řešení je hotové pouze tehdy, když:

1. Plugin lze nainstalovat z vytvořeného ZIP souboru.
2. Plugin nevyžaduje změnu jádra DokuWiki.
3. V editoru jsou viditelná tlačítka `Import MD` a `Paste MD`.
4. Import souboru vloží převedený text na původní pozici kurzoru.
5. Označený text je importem nahrazen.
6. Vložení ze schránky funguje při uděleném oprávnění.
7. Při nedostupné schránce funguje náhradní ruční dialog.
8. Nadpisy, formátování, seznamy, odkazy, obrázky, citace, kód a tabulky jsou převedeny na platnou syntaxi DokuWiki.
9. Kódové bloky nejsou poškozeny další konverzí.
10. Importovaný HTML nebo JavaScript se nespustí.
11. Žádný importovaný obsah není odeslán na server.
12. Funguje česká a anglická lokalizace.
13. Automatické testy pro převodník a vkládání procházejí.
14. PHP kód je kompatibilní s PHP 8+.
15. V produkční instalaci nejsou potřeba Node.js ani Composer.
16. README obsahuje kompletní instalační a testovací postup.

## 16. Požadovaný výstup Codexu

Nevypisuj pouze ukázky nebo pseudokód. Vytvoř kompletní obsah všech souborů pluginu.

Postupuj v tomto pořadí:

1. Prostuduj dokumentaci DokuWiki.
2. Navrhni stručnou architekturu.
3. Uveď seznam souborů.
4. Implementuj plugin.
5. Implementuj převodník.
6. Přidej lokalizaci a konfiguraci.
7. Přidej automatické testy.
8. Spusť dostupné testy a statické kontroly.
9. Oprav nalezené chyby.
10. Vytvoř instalační ZIP.
11. V závěru vypiš:

    * vytvořené soubory;
    * způsob instalace;
    * způsob spuštění testů;
    * výsledky testů;
    * známá omezení;
    * všechna rozhodnutí, ve kterých ses musel od zadání odchýlit.

Nevydávej řešení za dokončené, pokud testy nebyly spuštěny. Pokud prostředí spuštění testů neumožňuje, výslovně uveď, které testy nebylo možné spustit a proč.
